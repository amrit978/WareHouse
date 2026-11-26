from rest_framework import permissions
from core.models import UserRole

class IsAdminUserRole(permissions.BasePermission):
    """
    Allows access only to authenticated users with the Admin role.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == UserRole.ADMIN
        )


class IsTechnicianOrAdmin(permissions.BasePermission):
    """
    Allows access to users with Technician or Admin role (for loading/unloading).
    Auditor access is strictly rejected (403 Forbidden).
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role in [UserRole.TECHNICIAN, UserRole.ADMIN]
        )


class IsAuditorOrAdmin(permissions.BasePermission):
    """
    Allows access to users with Auditor or Admin role (for auditor dashboard & reports).
    Technicians are rejected.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role in [UserRole.AUDITOR, UserRole.ADMIN]
        )


class IsAuthenticatedAnyRole(permissions.BasePermission):
    """
    Allows access to any authenticated user with a valid role.
    Used for warehouse map, pallet inspection, and shuttle status.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)
