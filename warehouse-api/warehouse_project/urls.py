"""
Root URL Configuration for warehouse_project.
"""
from django.contrib import admin
from django.urls import path, include
from core.views import HealthCheckView

urlpatterns = [
    path('admin/', admin.site.urls),
    # Unauthenticated health check endpoint for evaluator readiness checks
    path('api/health/', HealthCheckView.as_view(), name='health-check'),
    path('health/', HealthCheckView.as_view(), name='health-check-root'),
    # Core API endpoints (auth, warehouse, users)
    path('api/', include('core.urls')),
]
