from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from core.models import User, Location, Pallet, Shuttle, DailyOccupancyHistory, WarehouseAuditLog, PalletStatus, UserRole

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'is_active', 'date_joined']
        read_only_fields = ['id', 'date_joined']


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, min_length=8)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'password']
        read_only_fields = ['id']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        validate_password(password, user)
        user.set_password(password)
        user.save()
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['role', 'is_active', 'email']


class PasswordResetSerializer(serializers.Serializer):
    new_password = serializers.CharField(required=True, min_length=8, write_only=True)

    def validate_new_password(self, value):
        validate_password(value)
        return value


class PalletSerializer(serializers.ModelSerializer):
    location_code = serializers.CharField(source='location.code', read_only=True, default=None)
    loaded_by_username = serializers.CharField(source='loaded_by.username', read_only=True, default=None)
    unloaded_by_username = serializers.CharField(source='unloaded_by.username', read_only=True, default=None)

    class Meta:
        model = Pallet
        fields = [
            'id',
            'pallet_number',
            'barcode',
            'product_name',
            'quantity',
            'status',
            'location_code',
            'loaded_by_username',
            'unloaded_by_username',
            'created_at',
            'updated_at',
            'unloaded_at'
        ]


class LocationSerializer(serializers.ModelSerializer):
    is_occupied = serializers.BooleanField(read_only=True)
    pallet = PalletSerializer(source='current_pallet', read_only=True)

    class Meta:
        model = Location
        fields = ['id', 'code', 'row', 'col', 'is_transfer_point', 'is_occupied', 'pallet']


class LoadPalletSerializer(serializers.Serializer):
    pallet_number = serializers.CharField(max_length=50, required=True)
    barcode = serializers.CharField(max_length=100, required=True)
    product_name = serializers.CharField(max_length=200, required=True)
    quantity = serializers.IntegerField(min_value=1, required=True)
    destination = serializers.CharField(max_length=4, required=True)

    def validate_destination(self, value):
        code = value.strip().upper()
        if code == 'A1':
            raise serializers.ValidationError("Location A1 is the Transfer Point and cannot be used for storage.")
        
        # Verify it is one of the valid 5x5 warehouse coordinates
        valid_cols = {'A', 'B', 'C', 'D', 'E'}
        if len(code) != 2 or code[0] not in valid_cols or code[1] not in {'1', '2', '3', '4', '5'}:
            raise serializers.ValidationError(f"'{code}' is not a valid warehouse location. Must be between A1 and E5.")
        return code

    def validate_pallet_number(self, value):
        num = value.strip()
        if not num:
            raise serializers.ValidationError("Pallet number cannot be blank.")
        if Pallet.objects.filter(pallet_number=num, status=PalletStatus.STORED).exists():
            raise serializers.ValidationError(f"Pallet '{num}' is already actively stored in the warehouse.")
        return num


class UnloadPalletSerializer(serializers.Serializer):
    location_code = serializers.CharField(max_length=4, required=True)

    def validate_location_code(self, value):
        code = value.strip().upper()
        if code == 'A1':
            raise serializers.ValidationError("Location A1 is the Transfer Point, not a storage location.")
        return code


class TransferPalletSerializer(serializers.Serializer):
    """
    Serializer for relocating an actively stored pallet to an empty destination slot.
    Exclusive administrative action.
    """
    pallet_number = serializers.CharField(max_length=50, required=False)
    pallet_id = serializers.IntegerField(required=False)
    target_location = serializers.CharField(max_length=4, required=True)

    def validate_target_location(self, value):
        code = value.strip().upper()
        if code == 'A1':
            raise serializers.ValidationError("Location A1 is the Transfer Point and cannot be used for storage.")
        valid_cols = {'A', 'B', 'C', 'D', 'E'}
        if len(code) != 2 or code[0] not in valid_cols or code[1] not in {'1', '2', '3', '4', '5'}:
            raise serializers.ValidationError(f"'{code}' is not a valid warehouse location. Must be between A1 and E5.")
        return code

    def validate(self, attrs):
        if not attrs.get('pallet_number') and not attrs.get('pallet_id'):
            raise serializers.ValidationError("Either pallet_number or pallet_id must be provided.")
        return attrs


class ShuttleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shuttle
        fields = ['id', 'shuttle_id', 'status', 'battery_percentage', 'last_position', 'updated_at']


class DailyOccupancyHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyOccupancyHistory
        fields = ['id', 'date', 'occupied_count', 'free_count', 'total_locations', 'occupancy_percentage', 'notes']


class WarehouseAuditLogSerializer(serializers.ModelSerializer):
    performed_by_username = serializers.CharField(source='performed_by.username', read_only=True, default='System')

    class Meta:
        model = WarehouseAuditLog
        fields = ['id', 'action', 'pallet_number', 'location_code', 'performed_by_username', 'timestamp', 'details']
