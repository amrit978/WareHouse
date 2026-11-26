import os
from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from core.models import (
    User, Location, Pallet, Shuttle,
    DailyOccupancyHistory, WarehouseAuditLog,
    UserRole, PalletStatus
)

class Command(BaseCommand):
    help = 'Seeds initial warehouse grid, demo users, shuttle status, and 7-day occupancy history.'

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("Initiating reproducible warehouse seeding..."))

        # 1. Demo User Credentials (from environment or reproducible defaults)
        admin_username = os.environ.get('EVAL_ADMIN_USERNAME') or 'demo_admin'
        admin_password = os.environ.get('EVAL_ADMIN_PASSWORD') or 'AdminDemo@Pass2026!'

        auditor_username = os.environ.get('EVAL_AUDITOR_USERNAME') or 'demo_auditor'
        auditor_password = os.environ.get('EVAL_AUDITOR_PASSWORD') or 'AuditorDemo@Pass2026!'

        technician_username = os.environ.get('EVAL_TECHNICIAN_USERNAME') or 'demo_technician'
        technician_password = os.environ.get('EVAL_TECHNICIAN_PASSWORD') or 'TechnicianDemo@Pass2026!'

        with transaction.atomic():
            # Setup Admin User
            admin_user, _ = User.objects.update_or_create(
                username=admin_username,
                defaults={
                    'email': 'admin@warehouse.internal',
                    'role': UserRole.ADMIN,
                    'is_staff': True,
                    'is_superuser': True,
                    'is_active': True,
                }
            )
            admin_user.set_password(admin_password)
            admin_user.save()

            # Setup Auditor User
            auditor_user, _ = User.objects.update_or_create(
                username=auditor_username,
                defaults={
                    'email': 'auditor@warehouse.internal',
                    'role': UserRole.AUDITOR,
                    'is_staff': False,
                    'is_superuser': False,
                    'is_active': True,
                }
            )
            auditor_user.set_password(auditor_password)
            auditor_user.save()

            # Setup Technician User
            technician_user, _ = User.objects.update_or_create(
                username=technician_username,
                defaults={
                    'email': 'technician@warehouse.internal',
                    'role': UserRole.TECHNICIAN,
                    'is_staff': False,
                    'is_superuser': False,
                    'is_active': True,
                }
            )
            technician_user.set_password(technician_password)
            technician_user.save()

            self.stdout.write(self.style.SUCCESS(
                f"✓ Demo accounts configured: {admin_username} (Admin), {auditor_username} (Auditor), {technician_username} (Technician)"
            ))

            # 2. Build 5x5 Warehouse Floor Grid (25 locations)
            cols = ['A', 'B', 'C', 'D', 'E']
            rows = [1, 2, 3, 4, 5]

            for col in cols:
                for row in rows:
                    code = f"{col}{row}"
                    is_transfer = (code == 'A1')
                    Location.objects.update_or_create(
                        code=code,
                        defaults={
                            'row': row,
                            'col': col,
                            'is_transfer_point': is_transfer
                        }
                    )
            self.stdout.write(self.style.SUCCESS("✓ 5x5 Warehouse grid initialized (A1 as Transfer Point, 24 storage locations)."))

            # 3. Setup Automated Guided Shuttle
            shuttle, _ = Shuttle.objects.update_or_create(
                shuttle_id='SH-001',
                defaults={
                    'status': 'IDLE',
                    'battery_percentage': 88,
                    'last_position': 'A1'
                }
            )
            self.stdout.write(self.style.SUCCESS(f"✓ Shuttle initialized: {shuttle.shuttle_id} (Status: {shuttle.status}, Battery: {shuttle.battery_percentage}%)"))

            # 4. Seed initial sample stored pallets
            sample_pallets = [
                {
                    'pallet_number': 'PAL-1001',
                    'barcode': 'BC-99001',
                    'product_name': 'MacBook Pro 16" Laptops',
                    'quantity': 50,
                    'location_code': 'B2'
                },
                {
                    'pallet_number': 'PAL-1002',
                    'barcode': 'BC-99002',
                    'product_name': 'Samsung Galaxy S24 Ultra',
                    'quantity': 100,
                    'location_code': 'C3'
                },
                {
                    'pallet_number': 'PAL-1003',
                    'barcode': 'BC-99003',
                    'product_name': 'Sony WH-1000XM5 Headphones',
                    'quantity': 150,
                    'location_code': 'D4'
                },
                {
                    'pallet_number': 'PAL-1004',
                    'barcode': 'BC-99004',
                    'product_name': 'Dell UltraSharp 4K Monitors',
                    'quantity': 40,
                    'location_code': 'E5'
                },
                {
                    'pallet_number': 'PAL-1005',
                    'barcode': 'BC-99005',
                    'product_name': 'Apple iPad Air 11" M2',
                    'quantity': 80,
                    'location_code': 'A3'
                }
            ]

            for item in sample_pallets:
                loc = Location.objects.get(code=item['location_code'])
                pallet, created = Pallet.objects.update_or_create(
                    pallet_number=item['pallet_number'],
                    defaults={
                        'barcode': item['barcode'],
                        'product_name': item['product_name'],
                        'quantity': item['quantity'],
                        'location': loc,
                        'status': PalletStatus.STORED,
                        'loaded_by': technician_user
                    }
                )
                if created:
                    WarehouseAuditLog.objects.create(
                        action='LOAD',
                        pallet_number=pallet.pallet_number,
                        location_code=loc.code,
                        performed_by=technician_user,
                        details=f"Initial seeded pallet {pallet.pallet_number} stored at {loc.code}."
                    )
            self.stdout.write(self.style.SUCCESS(f"✓ Seeded {len(sample_pallets)} initial active pallets (Occupancy: {len(sample_pallets)}/24 = {round(len(sample_pallets)/24*100, 1)}%)."))

            # 5. Seed 7-day Historical Occupancy (Past 7 days)
            # Explaining definition: Daily snapshot at 23:59 represents the end-of-day occupancy count.
            # Day -6 up to Day 0 (today)
            base_date = date.today()
            history_samples = [
                (-6, 3, "Baseline stock intake"),
                (-5, 5, "Electronics bulk arrival"),
                (-4, 6, "Batch inbound transfer"),
                (-3, 8, "Peak stock prior to distribution"),
                (-2, 7, "Outbound dispatch of components"),
                (-1, 6, "Regular stock replenishment"),
                (0, len(sample_pallets), "Current verified warehouse snapshot")
            ]

            for days_offset, occupied, note in history_samples:
                record_date = base_date + timedelta(days=days_offset)
                free_slots = 24 - occupied
                pct = round((occupied / 24.0) * 100, 2)
                DailyOccupancyHistory.objects.update_or_create(
                    date=record_date,
                    defaults={
                        'occupied_count': occupied,
                        'free_count': free_slots,
                        'total_locations': 24,
                        'occupancy_percentage': pct,
                        'notes': note
                    }
                )
            self.stdout.write(self.style.SUCCESS("✓ 7-Day reproducible historical occupancy records populated."))

        self.stdout.write(self.style.SUCCESS("=== SEEDING COMPLETED SUCCESSFULLY ==="))
