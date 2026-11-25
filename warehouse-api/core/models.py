from django.db import models
from django.contrib.auth.models import AbstractUser

class UserRole(models.TextChoices):
    ADMIN = 'Admin', 'Admin'
    AUDITOR = 'Auditor', 'Auditor'
    TECHNICIAN = 'Technician', 'Technician'


class User(AbstractUser):
    """
    Custom user model with explicit role-based access:
    - Admin: full access, user management, loading, unloading, dashboard
    - Auditor: read-only access to map, pallets, dashboard statistics
    - Technician: loading and unloading operations, map, pallets, shuttle status
    """
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.TECHNICIAN,
        help_text='Designates the role for warehouse permissions and UI view capabilities.'
    )

    class Meta:
        ordering = ['username']

    def __str__(self):
        return f"{self.username} ({self.role})"

    @property
    def is_admin(self):
        return self.role == UserRole.ADMIN

    @property
    def is_auditor(self):
        return self.role == UserRole.AUDITOR

    @property
    def is_technician(self):
        return self.role == UserRole.TECHNICIAN


class Location(models.Model):
    """
    Represents a slot on the 5x5 warehouse grid.
    Columns: A, B, C, D, E. Rows: 1, 2, 3, 4, 5. Total = 25 locations.
    Special location A1 is the Transfer Point (entrance/exit).
    The remaining 24 locations are storage locations holding at most 1 pallet.
    """
    code = models.CharField(max_length=4, unique=True, db_index=True)
    row = models.PositiveSmallIntegerField()
    col = models.CharField(max_length=1)
    is_transfer_point = models.BooleanField(default=False)

    class Meta:
        ordering = ['col', 'row']

    def __str__(self):
        return f"{self.code}{' [Transfer Point]' if self.is_transfer_point else ''}"

    @property
    def is_occupied(self):
        if self.is_transfer_point:
            return False
        return hasattr(self, 'current_pallet') and self.current_pallet is not None and self.current_pallet.status == PalletStatus.STORED


class PalletStatus(models.TextChoices):
    STORED = 'STORED', 'Stored in Warehouse'
    UNLOADED = 'UNLOADED', 'Unloaded from Warehouse'


class Pallet(models.Model):
    """
    Represents a stored or historically unloaded pallet in the warehouse.
    """
    pallet_number = models.CharField(max_length=50, unique=True, db_index=True)
    barcode = models.CharField(max_length=100, db_index=True)
    product_name = models.CharField(max_length=200)
    quantity = models.PositiveIntegerField()
    location = models.OneToOneField(
        Location,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='current_pallet'
    )
    status = models.CharField(
        max_length=20,
        choices=PalletStatus.choices,
        default=PalletStatus.STORED
    )
    loaded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='loaded_pallets'
    )
    unloaded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='unloaded_pallets'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    unloaded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        loc_str = self.location.code if self.location else "Departed"
        return f"{self.pallet_number} - {self.product_name} ({self.quantity}) @ {loc_str}"


class Shuttle(models.Model):
    """
    Warehouse automated guided shuttle transferring pallets between A1 and storage slots.
    """
    shuttle_id = models.CharField(max_length=30, unique=True, default='SH-001')
    status = models.CharField(max_length=50, default='IDLE') # 'IDLE', 'STANDBY', 'READY'
    battery_percentage = models.PositiveSmallIntegerField(default=85)
    last_position = models.CharField(max_length=10, default='A1')
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.shuttle_id} ({self.status}, {self.battery_percentage}%)"


class DailyOccupancyHistory(models.Model):
    """
    Historical warehouse occupancy snapshot for the past 7 days.
    Total capacity = 24 storage locations (excluding Transfer Point A1).
    """
    date = models.DateField(unique=True, db_index=True)
    occupied_count = models.PositiveSmallIntegerField()
    free_count = models.PositiveSmallIntegerField()
    total_locations = models.PositiveSmallIntegerField(default=24)
    occupancy_percentage = models.FloatField()
    notes = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        ordering = ['date']

    def __str__(self):
        return f"{self.date}: {self.occupied_count}/{self.total_locations} occupied ({self.occupancy_percentage:.1f}%)"


class WarehouseAuditLog(models.Model):
    """
    Detailed audit log tracking all warehouse events (Load, Unload, User Actions).
    """
    action = models.CharField(max_length=50) # 'LOAD', 'UNLOAD', 'USER_CREATE', etc.
    pallet_number = models.CharField(max_length=50, blank=True, default='')
    location_code = models.CharField(max_length=10, blank=True, default='')
    performed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs'
    )
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    details = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        actor = self.performed_by.username if self.performed_by else "System"
        return f"[{self.timestamp:%Y-%m-%d %H:%M}] {self.action} by {actor}: {self.details}"
