from django.urls import path, include
from rest_framework.routers import DefaultRouter
from core.views import (
    LoginView,
    CurrentUserView,
    LogoutView,
    WarehouseLocationListView,
    WarehouseLocationDetailView,
    LoadPalletView,
    UnloadPalletView,
    TransferPalletView,
    ShuttleStatusView,
    AuditorDashboardView,
    UserManagementViewSet,
    ResetUserPasswordView
)

router = DefaultRouter()
router.register(r'users', UserManagementViewSet, basename='user')

urlpatterns = [
    # Authentication
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/me/', CurrentUserView.as_view(), name='auth-me'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),

    # Warehouse Operations
    path('warehouse/locations/', WarehouseLocationListView.as_view(), name='warehouse-locations'),
    path('warehouse/locations/<str:code>/', WarehouseLocationDetailView.as_view(), name='warehouse-location-detail'),
    path('warehouse/load/', LoadPalletView.as_view(), name='warehouse-load'),
    path('warehouse/unload/', UnloadPalletView.as_view(), name='warehouse-unload'),
    path('warehouse/transfer/', TransferPalletView.as_view(), name='warehouse-transfer'),
    path('warehouse/shuttle/', ShuttleStatusView.as_view(), name='warehouse-shuttle'),
    path('warehouse/dashboard/', AuditorDashboardView.as_view(), name='warehouse-dashboard'),

    # Admin User Actions
    path('users/<int:user_id>/reset-password/', ResetUserPasswordView.as_view(), name='user-reset-password'),
    path('', include(router.urls)),
]
