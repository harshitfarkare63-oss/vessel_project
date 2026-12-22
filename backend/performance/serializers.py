from decimal import Decimal
import re

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import serializers

from .models import Region, UserProfile, Vessel, VesselPerformance
from .permissions import get_user_role


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    role_display = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'role_display']

    def get_role(self, obj):
        return get_user_role(obj)

    def get_role_display(self, obj):
        role = get_user_role(obj)
        return 'Office Admin' if role == UserProfile.ROLE_ADMIN else 'Office User'


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(min_length=3, max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(min_length=6, write_only=True)
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)

    def validate_username(self, value):
        cleaned = value.strip()
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError('A user with this username already exists.')
        return cleaned

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
        )
        # Self-registered accounts always receive read-only Office User role
        UserProfile.objects.create(user=user, role=UserProfile.ROLE_USER)
        return user


class RegionSerializer(serializers.ModelSerializer):
    record_count = serializers.IntegerField(source='performance_records.count', read_only=True)

    class Meta:
        model = Region
        fields = ['id', 'name', 'code', 'description', 'record_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'record_count', 'created_at', 'updated_at']

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Region name must be at least 2 characters long.')
        return cleaned

    def validate_code(self, value):
        cleaned = value.strip().upper()
        if not re.fullmatch(r'[A-Z0-9_-]{2,20}', cleaned):
            raise serializers.ValidationError(
                'Region code must be 2-20 characters (letters, numbers, dash, or underscore).'
            )
        return cleaned


class VesselSerializer(serializers.ModelSerializer):
    record_count = serializers.IntegerField(source='performance_records.count', read_only=True)

    class Meta:
        model = Vessel
        fields = [
            'id',
            'name',
            'imo_number',
            'vessel_type',
            'record_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'record_count', 'created_at', 'updated_at']

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Vessel name must be at least 2 characters long.')
        return cleaned

    def validate_imo_number(self, value):
        if value is None:
            return None
        cleaned = value.strip().upper()
        if not cleaned:
            return None
        if not re.fullmatch(r'(IMO)?\d{7}', cleaned):
            raise serializers.ValidationError('IMO number must be 7 digits (e.g. IMO9412345).')
        return cleaned if cleaned.startswith('IMO') else f'IMO{cleaned}'


class VesselPerformanceSerializer(serializers.ModelSerializer):
    vessel_name = serializers.CharField(source='vessel.name', read_only=True)
    region_name = serializers.CharField(source='region.name', read_only=True)
    region_code = serializers.CharField(source='region.code', read_only=True)
    spread = serializers.SerializerMethodField()

    class Meta:
        model = VesselPerformance
        fields = [
            'id',
            'date',
            'vessel',
            'vessel_name',
            'region',
            'region_name',
            'region_code',
            'hire_rate',
            'market_rate',
            'spread',
            'hs_code',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'vessel_name', 'region_name', 'region_code', 'spread', 'created_at', 'updated_at']

    def get_spread(self, obj):
        return round(float(obj.hire_rate - obj.market_rate), 2)

    def validate_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError('Performance date cannot be in the future.')
        return value

    def validate_hire_rate(self, value):
        if value <= Decimal('0'):
            raise serializers.ValidationError('Hire rate must be greater than zero.')
        return value

    def validate_market_rate(self, value):
        if value <= Decimal('0'):
            raise serializers.ValidationError('Market rate must be greater than zero.')
        return value

    def validate_hs_code(self, value):
        cleaned = value.strip()
        if not re.fullmatch(r'\d{4}(\.\d{2}){0,2}|\d{6,10}', cleaned):
            raise serializers.ValidationError(
                'HS Code must be 4-10 digits (for example: 2709, 2709.00, or 2709.00.10).'
            )
        return cleaned

    def validate(self, attrs):
        date = attrs.get('date', getattr(self.instance, 'date', None))
        vessel = attrs.get('vessel', getattr(self.instance, 'vessel', None))
        region = attrs.get('region', getattr(self.instance, 'region', None))

        if date and vessel and region:
            existing = VesselPerformance.objects.filter(date=date, vessel=vessel, region=region)
            if self.instance:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.exists():
                raise serializers.ValidationError(
                    'A performance record for this vessel, region, and date already exists.'
                )
        return attrs
