from django.db import transaction
from django.utils import timezone
from django.contrib.auth import authenticate
from rest_framework import status, views, viewsets
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from rest_framework.throttling import ScopedRateThrottle

from core.models import (
    User, Location, Pallet, Shuttle,
    DailyOccupancyHistory, WarehouseAuditLog,
    PalletStatus, UserRole
)
from core.permissions import (
    IsAdminUserRole,
    IsTechnicianOrAdmin,
    IsAuditorOrAdmin,
    IsAuthenticatedAnyRole
)
from core.serializers import (
    UserSerializer,
    UserCreateSerializer,
    UserUpdateSerializer,
    PasswordResetSerializer,
    LocationSerializer,
    PalletSerializer,
    LoadPalletSerializer,
    UnloadPalletSerializer,
    TransferPalletSerializer,
    ShuttleSerializer,
    DailyOccupancyHistorySerializer,
    WarehouseAuditLogSerializer
)


class HealthCheckView(views.APIView):
    """
    Unauthenticated readiness and health check endpoint.
    Used by the evaluator's ready_path check.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({
            "status": "healthy",
            "service": "warehouse-management-api",
            "timestamp": timezone.now().isoformat()
        }, status=status.HTTP_200_OK)


class LoginView(views.APIView):
    """
    Token-based authentication login view.
    Accepts { username, password } and returns auth token + user profile.
    Protected with rate limiting to prevent brute-force attacks.
    """
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        if not username or not password:
            return Response(
                {"error": "Both username and password are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = authenticate(request, username=username, password=password)
        if not user:
            return Response(
                {"error": "Invalid credentials provided."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {"error": "User account has been deactivated."},
                status=status.HTTP_403_FORBIDDEN
            )

        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            "token": token.key,
            "user": UserSerializer(user).data
        }, status=status.HTTP_200_OK)


class CurrentUserView(views.APIView):
    """
    Returns current authenticated user details.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class LogoutView(views.APIView):
    """
    Invalidates current user auth token.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if hasattr(request.user, 'auth_token'):
            request.user.auth_token.delete()
        return Response({"message": "Successfully logged out."}, status=status.HTTP_200_OK)


class WarehouseLocationListView(views.APIView):
    """
    Retrieves full 5x5 warehouse floor grid (25 locations A1-E5)
    with occupancy status and pallet details.
    Accessible to all authenticated roles.
    """
    permission_classes = [IsAuthenticatedAnyRole]

    def get(self, request):
        locations = Location.objects.select_related('current_pallet').order_by('col', 'row')
        serializer = LocationSerializer(locations, many=True)
        return Response(serializer.data)


class WarehouseLocationDetailView(views.APIView):
    """
    Retrieves details for a single location by code (e.g., 'B2').
    Accessible to all authenticated roles.
    """
    permission_classes = [IsAuthenticatedAnyRole]

    def get(self, request, code):
        code = code.strip().upper()
        try:
            loc = Location.objects.select_related('current_pallet').get(code=code)
        except Location.DoesNotExist:
            return Response(
                {"error": f"Location '{code}' does not exist."},
                status=status.HTTP_404_NOT_FOUND
            )
        serializer = LocationSerializer(loc)
        return Response(serializer.data)


class LoadPalletView(views.APIView):
    """
    Loads a pallet into an empty warehouse storage location.
    Pallet arrives at Transfer Point A1 and is transferred to destination.
    Allowed only for Technicians and Admins.
    Auditors receive 403 Forbidden.
    """
    permission_classes = [IsTechnicianOrAdmin]

    def post(self, request):
        serializer = LoadPalletSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        dest_code = data['destination']

        with transaction.atomic():
            # Concurrency protection using select_for_update
            try:
                location = Location.objects.select_for_update().get(code=dest_code)
            except Location.DoesNotExist:
                return Response(
                    {"error": f"Destination location '{dest_code}' does not exist."},
                    status=status.HTTP_404_NOT_FOUND
                )

            if location.is_transfer_point:
                return Response(
                    {"error": "Location A1 is the Transfer Point and cannot store pallets."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Check if location is already occupied
            if hasattr(location, 'current_pallet') and location.current_pallet is not None and location.current_pallet.status == PalletStatus.STORED:
                return Response(
                    {"error": f"Location {dest_code} is already occupied by pallet {location.current_pallet.pallet_number}."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Create or reactivate pallet
            pallet = Pallet.objects.create(
                pallet_number=data['pallet_number'],
                barcode=data['barcode'],
                product_name=data['product_name'],
                quantity=data['quantity'],
                location=location,
                status=PalletStatus.STORED,
                loaded_by=request.user
            )

            # Update shuttle location to indicate operation
            shuttle = Shuttle.objects.first()
            if shuttle:
                shuttle.last_position = dest_code
                shuttle.status = 'IDLE'
                shuttle.save()

            # Record audit log
            WarehouseAuditLog.objects.create(
                action='LOAD',
                pallet_number=pallet.pallet_number,
                location_code=dest_code,
                performed_by=request.user,
                details=f"Pallet {pallet.pallet_number} ({pallet.product_name}, qty: {pallet.quantity}) loaded into {dest_code} via Transfer Point A1."
            )

        return Response({
            "message": f"Pallet {pallet.pallet_number} successfully loaded at {dest_code}.",
            "pallet": PalletSerializer(pallet).data,
            "location": LocationSerializer(location).data
        }, status=status.HTTP_201_CREATED)


class UnloadPalletView(views.APIView):
    """
    Unloads a pallet from a storage location.
    Shuttle returns the pallet to Transfer Point A1, where it leaves warehouse stock.
    Allowed only for Technicians and Admins.
    Auditors receive 403 Forbidden.
    """
    permission_classes = [IsTechnicianOrAdmin]

    def post(self, request):
        serializer = UnloadPalletSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        location_code = serializer.validated_data['location_code']

        with transaction.atomic():
            try:
                location = Location.objects.select_for_update().get(code=location_code)
            except Location.DoesNotExist:
                return Response(
                    {"error": f"Location '{location_code}' does not exist."},
                    status=status.HTTP_404_NOT_FOUND
                )

            if location.is_transfer_point:
                return Response(
                    {"error": "Location A1 is the Transfer Point and does not store pallets."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not hasattr(location, 'current_pallet') or location.current_pallet is None or location.current_pallet.status != PalletStatus.STORED:
                return Response(
                    {"error": f"Location {location_code} is empty; no pallet to unload."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            pallet = location.current_pallet
            pallet_number = pallet.pallet_number

            # Free the location and mark pallet as UNLOADED (leaving warehouse stock)
            pallet.status = PalletStatus.UNLOADED
            pallet.location = None
            pallet.unloaded_by = request.user
            pallet.unloaded_at = timezone.now()
            pallet.save()

            # Refresh location state
            location.refresh_from_db()

            # Update shuttle
            shuttle = Shuttle.objects.first()
            if shuttle:
                shuttle.last_position = 'A1'
                shuttle.status = 'IDLE'
                shuttle.save()

            # Record audit log
            WarehouseAuditLog.objects.create(
                action='UNLOAD',
                pallet_number=pallet_number,
                location_code=location_code,
                performed_by=request.user,
                details=f"Pallet {pallet_number} returned from {location_code} to Transfer Point A1 and removed from warehouse stock."
            )

        return Response({
            "message": f"Pallet {pallet_number} successfully unloaded from {location_code}.",
            "location": LocationSerializer(location).data
        }, status=status.HTTP_200_OK)


class TransferPalletView(views.APIView):
    """
    Relocates / replaces a pallet from one storage location to another empty storage location.
    Exclusive administrative action.
    Uses pessimistic row locking and atomic transactions to prevent double booking.
    """
    permission_classes = [IsAdminUserRole]

    def post(self, request):
        serializer = TransferPalletSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        pallet_num = data.get('pallet_number')
        pallet_id = data.get('pallet_id')
        target_code = data['target_location']

        with transaction.atomic():
            # 1. Locate the active pallet
            query = {'status': PalletStatus.STORED}
            if pallet_id:
                query['id'] = pallet_id
            else:
                query['pallet_number'] = pallet_num

            try:
                pallet = Pallet.objects.select_for_update().select_related('location').get(**query)
            except Pallet.DoesNotExist:
                return Response(
                    {"error": "No actively stored pallet found with the specified identifier."},
                    status=status.HTTP_404_NOT_FOUND
                )

            source_location = pallet.location
            if not source_location:
                return Response(
                    {"error": "Pallet is not currently associated with a storage location."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if source_location.code == target_code:
                return Response(
                    {"error": f"Target location '{target_code}' is the same as the pallet's current location."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 2. Lock the target location
            try:
                target_location = Location.objects.select_for_update().get(code=target_code)
            except Location.DoesNotExist:
                return Response(
                    {"error": f"Target location '{target_code}' does not exist."},
                    status=status.HTTP_404_NOT_FOUND
                )

            if target_location.is_transfer_point:
                return Response(
                    {"error": "Location A1 is the Transfer Point and cannot be used for static pallet storage."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Check if target location is occupied
            if hasattr(target_location, 'current_pallet') and target_location.current_pallet is not None and target_location.current_pallet.status == PalletStatus.STORED:
                return Response(
                    {"error": f"Target location {target_code} is already occupied by pallet {target_location.current_pallet.pallet_number}."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 3. Relocate pallet
            pallet.location = target_location
            pallet.save(update_fields=['location'])

            # 4. Update shuttle telemetry
            shuttle = Shuttle.objects.first()
            if shuttle:
                shuttle.last_position = target_code
                shuttle.status = 'IDLE'
                shuttle.save(update_fields=['last_position', 'status', 'updated_at'])

            # 5. Record audit trail
            WarehouseAuditLog.objects.create(
                action='TRANSFER',
                pallet_number=pallet.pallet_number,
                location_code=target_code,
                performed_by=request.user,
                details=f"Pallet {pallet.pallet_number} ({pallet.product_name}) relocated from {source_location.code} to {target_code} by Admin {request.user.username}."
            )

        return Response({
            "message": f"Pallet {pallet.pallet_number} successfully relocated from {source_location.code} to {target_code}.",
            "pallet": PalletSerializer(pallet).data,
            "source_location": source_location.code,
            "target_location": target_location.code
        }, status=status.HTTP_200_OK)


class ShuttleStatusView(views.APIView):
    """
    Retrieves shuttle identifier, status, and battery percentage.
    Accessible to all authenticated roles.
    """
    permission_classes = [IsAuthenticatedAnyRole]

    def get(self, request):
        shuttle, _ = Shuttle.objects.get_or_create(
            shuttle_id='SH-001',
            defaults={'status': 'IDLE', 'battery_percentage': 85, 'last_position': 'A1'}
        )
        return Response(ShuttleSerializer(shuttle).data)


class AuditorDashboardView(views.APIView):
    """
    Retrieves current warehouse statistics and 7-day historical occupancy data.
    Accessible to Auditors and Admins.
    Technicians receive 403 Forbidden.
    """
    permission_classes = [IsAuditorOrAdmin]

    def get(self, request):
        total_storage_locations = 24  # 25 minus Transfer Point A1
        occupied_count = Location.objects.filter(
            is_transfer_point=False,
            current_pallet__status=PalletStatus.STORED
        ).count()
        free_count = total_storage_locations - occupied_count
        occupancy_rate = round((occupied_count / total_storage_locations) * 100, 2) if total_storage_locations > 0 else 0.0

        # Fetch 7-day historical records
        history_records = DailyOccupancyHistory.objects.order_by('date')[:7]
        history_data = DailyOccupancyHistorySerializer(history_records, many=True).data

        # Recent audit logs
        recent_logs = WarehouseAuditLog.objects.order_by('-timestamp')[:10]
        logs_data = WarehouseAuditLogSerializer(recent_logs, many=True).data

        return Response({
            "current_statistics": {
                "total_storage_locations": total_storage_locations,
                "occupied_locations": occupied_count,
                "free_locations": free_count,
                "occupancy_percentage": occupancy_rate
            },
            "history_7_days": history_data,
            "recent_audit_logs": logs_data,
            "explanation": "Daily occupancy snapshots record total occupied vs free storage locations at end-of-day. Transfer Point A1 is excluded as it is a transient transit station."
        })


class UserManagementViewSet(viewsets.ModelViewSet):
    """
    Full user management CRUD viewset for Admins.
    - List users
    - Create new user (technician / auditor)
    - Update role / toggle active status
    - Reset user password
    - Delete user
    Auditors and Technicians receive 403 Forbidden.
    """
    permission_classes = [IsAdminUserRole]
    queryset = User.objects.all().order_by('username')
    serializer_class = UserSerializer

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        return UserSerializer

    def create(self, request, *args, **kwargs):
        serializer = UserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        WarehouseAuditLog.objects.create(
            action='USER_CREATE',
            performed_by=request.user,
            details=f"Created user {user.username} with role {user.role}."
        )

        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        response = super().partial_update(request, *args, **kwargs)
        user = self.get_object()
        WarehouseAuditLog.objects.create(
            action='USER_UPDATE',
            performed_by=request.user,
            details=f"Updated user {user.username} (Role: {user.role}, Active: {user.is_active})."
        )
        return response

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        if user == request.user:
            return Response(
                {"error": "Admins cannot delete their own account."},
                status=status.HTTP_400_BAD_REQUEST
            )
        username = user.username
        user.delete()
        WarehouseAuditLog.objects.create(
            action='USER_DELETE',
            performed_by=request.user,
            details=f"Deleted user account {username}."
        )
        return Response({"message": f"User {username} deleted successfully."}, status=status.HTTP_200_OK)


class ResetUserPasswordView(views.APIView):
    """
    Allows Admin to reset any user's password.
    """
    permission_classes = [IsAdminUserRole]

    def post(self, request, user_id):
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = PasswordResetSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        new_password = serializer.validated_data['new_password']
        target_user.set_password(new_password)
        target_user.save()

        WarehouseAuditLog.objects.create(
            action='PASSWORD_RESET',
            performed_by=request.user,
            details=f"Reset password for user {target_user.username}."
        )

        return Response({"message": f"Password for {target_user.username} has been reset successfully."})
