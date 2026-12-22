from datetime import datetime

from django.contrib.auth import authenticate
from django.db.models import Avg, Count, Max, Min, Sum
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Region, Vessel, VesselPerformance
from .permissions import IsOfficeAdminOrReadOnly
from .serializers import (
    RegionSerializer,
    RegisterSerializer,
    UserSerializer,
    VesselPerformanceSerializer,
    VesselSerializer,
)


def apply_performance_filters(queryset, params):
    """Apply optional vessel, region, and date range query filters."""
    vessel_id = params.get('vessel')
    region_id = params.get('region')
    start_date = params.get('start_date')
    end_date = params.get('end_date')

    if vessel_id:
        queryset = queryset.filter(vessel_id=vessel_id)
    if region_id:
        queryset = queryset.filter(region_id=region_id)

    if start_date:
        parsed_start = _parse_date(start_date, 'start_date')
        queryset = queryset.filter(date__gte=parsed_start)
    if end_date:
        parsed_end = _parse_date(end_date, 'end_date')
        queryset = queryset.filter(date__lte=parsed_end)

    return queryset


def _parse_date(value, param_name):
    try:
        return datetime.strptime(value, '%Y-%m-%d').date()
    except ValueError:
        raise ValueError(f'Invalid {param_name} format. Use YYYY-MM-DD.')


class LoginView(APIView):
    """Authenticate user and return a DRF auth token with user profile."""

    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        if not username or not password:
            return Response(
                {'detail': 'Both username and password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response(
                {'detail': 'Invalid username or password.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                'token': token.key,
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class RegisterView(APIView):
    """Register a new read-only Office User account."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                'token': token.key,
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LogoutView(APIView):
    """Invalidate the current user's auth token."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    """Return details for the currently authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class RegionViewSet(viewsets.ModelViewSet):
    """CRUD API for shipping regions (read-only for Office User)."""

    queryset = Region.objects.all()
    serializer_class = RegionSerializer
    permission_classes = [IsOfficeAdminOrReadOnly]


class VesselViewSet(viewsets.ModelViewSet):
    """CRUD API for vessels (read-only for Office User)."""

    queryset = Vessel.objects.all()
    serializer_class = VesselSerializer
    permission_classes = [IsOfficeAdminOrReadOnly]


class VesselPerformanceViewSet(viewsets.ModelViewSet):
    """CRUD API for daily vessel performance records (read-only for Office User)."""

    serializer_class = VesselPerformanceSerializer
    permission_classes = [IsOfficeAdminOrReadOnly]

    def get_queryset(self):
        queryset = VesselPerformance.objects.select_related('vessel', 'region').all()
        try:
            queryset = apply_performance_filters(queryset, self.request.query_params)
        except ValueError:
            return queryset.none()
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = VesselPerformance.objects.select_related('vessel', 'region').all()
        try:
            queryset = apply_performance_filters(queryset, request.query_params)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class AggregatedPerformanceView(APIView):
    """
    Return daily sums of hire rate and market rate across filtered records.
    HS codes are intentionally excluded from aggregated results.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = VesselPerformance.objects.all()
        try:
            queryset = apply_performance_filters(queryset, request.query_params)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        aggregated_rows = (
            queryset.values('date')
            .annotate(
                total_hire_rate=Sum('hire_rate'),
                total_market_rate=Sum('market_rate'),
                record_count=Count('id'),
            )
            .order_by('date')
        )

        series = [
            {
                'date': row['date'].isoformat(),
                'total_hire_rate': round(float(row['total_hire_rate'] or 0), 2),
                'total_market_rate': round(float(row['total_market_rate'] or 0), 2),
                'spread': round(
                    float((row['total_hire_rate'] or 0) - (row['total_market_rate'] or 0)),
                    2,
                ),
                'record_count': row['record_count'],
            }
            for row in aggregated_rows
        ]

        return Response(series)


class DashboardSummaryView(APIView):
    """Return KPI summary statistics and available date bounds for filters."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        all_records = VesselPerformance.objects.all()
        date_bounds = all_records.aggregate(
            min_date=Min('date'),
            max_date=Max('date'),
        )

        try:
            filtered = apply_performance_filters(all_records, request.query_params)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        stats = filtered.aggregate(
            record_count=Count('id'),
            avg_hire_rate=Avg('hire_rate'),
            avg_market_rate=Avg('market_rate'),
            total_hire_rate=Sum('hire_rate'),
            total_market_rate=Sum('market_rate'),
        )

        avg_hire = round(float(stats['avg_hire_rate'] or 0), 2)
        avg_market = round(float(stats['avg_market_rate'] or 0), 2)
        total_hire = round(float(stats['total_hire_rate'] or 0), 2)
        total_market = round(float(stats['total_market_rate'] or 0), 2)

        return Response(
            {
                'record_count': stats['record_count'],
                'vessel_count': Vessel.objects.count(),
                'region_count': Region.objects.count(),
                'avg_hire_rate': avg_hire,
                'avg_market_rate': avg_market,
                'avg_spread': round(avg_hire - avg_market, 2),
                'total_hire_rate': total_hire,
                'total_market_rate': total_market,
                'total_spread': round(total_hire - total_market, 2),
                'min_date': date_bounds['min_date'].isoformat() if date_bounds['min_date'] else None,
                'max_date': date_bounds['max_date'].isoformat() if date_bounds['max_date'] else None,
            }
        )
