from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AggregatedPerformanceView,
    CurrentUserView,
    DashboardSummaryView,
    LoginView,
    LogoutView,
    RegionViewSet,
    RegisterView,
    VesselPerformanceViewSet,
    VesselViewSet,
)

router = DefaultRouter()
router.register('regions', RegionViewSet, basename='region')
router.register('vessels', VesselViewSet, basename='vessel')
router.register('performance', VesselPerformanceViewSet, basename='performance')

urlpatterns = [
    # Authentication endpoints
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('auth/me/', CurrentUserView.as_view(), name='auth-me'),
    # Analytics endpoints
    path('performance/aggregated/', AggregatedPerformanceView.as_view(), name='performance-aggregated'),
    path('dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    # Router CRUD endpoints
    path('', include(router.urls)),
]
