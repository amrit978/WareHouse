from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework.authtoken.models import Token

from core.models import User, Location, Pallet, Shuttle, UserRole, PalletStatus, DailyOccupancyHistory


class WarehouseAPITestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create 5x5 grid
        for col in ['A', 'B', 'C', 'D', 'E']:
            for row in range(1, 6):
                code = f"{col}{row}"
                Location.objects.create(
                    code=code,
                    col=col,
                    row=row,
                    is_transfer_point=(code == 'A1')
                )

        # Shuttle
        Shuttle.objects.create(shuttle_id='SH-001', status='IDLE', battery_percentage=90)

        # Create users
        self.admin_user = User.objects.create_user(
            username='admin_test',
            password='test_password_123',
            role=UserRole.ADMIN
        )
        self.admin_token = Token.objects.create(user=self.admin_user).key

        self.auditor_user = User.objects.create_user(
            username='auditor_test',
            password='test_password_123',
            role=UserRole.AUDITOR
        )
        self.auditor_token = Token.objects.create(user=self.auditor_user).key

        self.technician_user = User.objects.create_user(
            username='technician_test',
            password='test_password_123',
            role=UserRole.TECHNICIAN
        )
        self.technician_token = Token.objects.create(user=self.technician_user).key

    def test_health_check(self):
        response = self.client.get('/api/health/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'healthy')

    def test_login_success(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'technician_test',
            'password': 'test_password_123'
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('token', response.data)
        self.assertEqual(response.data['user']['role'], 'Technician')

    def test_login_invalid_credentials(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'technician_test',
            'password': 'wrong_password'
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_locations_list(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        response = self.client.get('/api/warehouse/locations/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 25)

    def test_load_pallet_success(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        payload = {
            'pallet_number': 'PAL-TEST-001',
            'barcode': 'BC-TEST-001',
            'product_name': 'Test Laptops',
            'quantity': 25,
            'destination': 'B2'
        }
        response = self.client.post('/api/warehouse/load/', payload)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Location.objects.get(code='B2').is_occupied)

    def test_load_pallet_to_transfer_point_a1_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        payload = {
            'pallet_number': 'PAL-A1-FAIL',
            'barcode': 'BC-A1',
            'product_name': 'Rejected Goods',
            'quantity': 10,
            'destination': 'A1'
        }
        response = self.client.post('/api/warehouse/load/', payload)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_auditor_cannot_load_pallet(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.auditor_token}')
        payload = {
            'pallet_number': 'PAL-AUDITOR',
            'barcode': 'BC-AUDITOR',
            'product_name': 'Audit Goods',
            'quantity': 10,
            'destination': 'B3'
        }
        response = self.client.post('/api/warehouse/load/', payload)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unload_pallet_success(self):
        # First load
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        self.client.post('/api/warehouse/load/', {
            'pallet_number': 'PAL-UNLOAD-01',
            'barcode': 'BC-UNLOAD-01',
            'product_name': 'Unload Product',
            'quantity': 5,
            'destination': 'C3'
        })
        self.assertTrue(Location.objects.get(code='C3').is_occupied)

        # Then unload
        response = self.client.post('/api/warehouse/unload/', {'location_code': 'C3'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Location.objects.get(code='C3').is_occupied)

    def test_auditor_cannot_unload(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.auditor_token}')
        response = self.client.post('/api/warehouse/unload/', {'location_code': 'C3'})
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_auditor_can_view_dashboard(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.auditor_token}')
        response = self.client.get('/api/warehouse/dashboard/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('current_statistics', response.data)

    def test_technician_cannot_view_dashboard(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        response = self.client.get('/api/warehouse/dashboard/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_manage_users(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.admin_token}')
        # List
        res_list = self.client.get('/api/users/')
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)

        # Create
        res_create = self.client.post('/api/users/', {
            'username': 'new_tech_user',
            'password': 'SecurePassword@123',
            'email': 'newtech@test.internal',
            'role': 'Technician'
        })
        self.assertEqual(res_create.status_code, status.HTTP_201_CREATED)

    def test_technician_cannot_manage_users(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        response = self.client.get('/api/users/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_transfer_pallet_to_empty_location(self):
        # Technician loads pallet into B2
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        self.client.post('/api/warehouse/load/', {
            'pallet_number': 'PAL-MOVE-1',
            'barcode': 'BC-MOVE-1',
            'product_name': 'Relocatable Inventory',
            'quantity': 25,
            'destination': 'B2'
        })
        self.assertTrue(Location.objects.get(code='B2').is_occupied)
        self.assertFalse(Location.objects.get(code='D4').is_occupied)

        # Admin transfers pallet from B2 to D4
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.admin_token}')
        response = self.client.post('/api/warehouse/transfer/', {
            'pallet_number': 'PAL-MOVE-1',
            'target_location': 'D4'
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Location.objects.get(code='B2').is_occupied)
        self.assertTrue(Location.objects.get(code='D4').is_occupied)

    def test_technician_cannot_transfer_pallet(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.technician_token}')
        response = self.client.post('/api/warehouse/transfer/', {
            'pallet_number': 'PAL-MOVE-1',
            'target_location': 'D4'
        })
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_transfer_to_transfer_point_a1_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.admin_token}')
        response = self.client.post('/api/warehouse/transfer/', {
            'pallet_number': 'PAL-MOVE-1',
            'target_location': 'A1'
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
