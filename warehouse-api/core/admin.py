from django.contrib import admin
from core.models import User, Location, Pallet, Shuttle, DailyOccupancyHistory, WarehouseAuditLog

@admin.register(User)
class CustomUserAdmin(admin.ModelAdmin):
    list_display = ['username', 'email', 'role', 'is_active', 'is_staff']
    list_filter = ['role', 'is_active', 'is_staff']
    search_fields = ['username', 'email']

@admin.register(Location)
class LocationAdmin(admin.ModelAdmin):
    list_display = ['code', 'col', 'row', 'is_transfer_point', 'is_occupied']
    list_filter = ['is_transfer_point', 'col', 'row']
    search_fields = ['code']

@admin.register(Pallet)
class PalletAdmin(admin.ModelAdmin):
    list_display = ['pallet_number', 'barcode', 'product_name', 'quantity', 'location', 'status', 'created_at']
    list_filter = ['status']
    search_fields = ['pallet_number', 'barcode', 'product_name']

@admin.register(Shuttle)
class ShuttleAdmin(admin.ModelAdmin):
    list_display = ['shuttle_id', 'status', 'battery_percentage', 'last_position', 'updated_at']

@admin.register(DailyOccupancyHistory)
class DailyOccupancyHistoryAdmin(admin.ModelAdmin):
    list_display = ['date', 'occupied_count', 'free_count', 'occupancy_percentage']

@admin.register(WarehouseAuditLog)
class WarehouseAuditLogAdmin(admin.ModelAdmin):
    list_display = ['timestamp', 'action', 'pallet_number', 'location_code', 'performed_by']
    list_filter = ['action']
