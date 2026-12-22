from decimal import Decimal
import re

from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models


def validate_hs_code(value):
    """Validate HS code format (4 to 10 digits, dots allowed e.g. 2709.00)."""
    cleaned = value.strip()
    if not re.fullmatch(r'\d{4}(\.\d{2}){0,2}|\d{6,10}', cleaned):
        raise ValidationError(
            'HS Code must be 4-10 digits (for example: 2709, 2709.00, or 2709.00.10).'
        )


class UserProfile(models.Model):
    """Stores the application role for each Django user."""

    ROLE_ADMIN = 'OFFICE_ADMIN'
    ROLE_USER = 'OFFICE_USER'
    ROLE_CHOICES = [
        (ROLE_ADMIN, 'Office Admin'),
        (ROLE_USER, 'Office User'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile',
    )
    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default=ROLE_USER,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.user.username} ({self.get_role_display()})'


class Region(models.Model):
    """Geographic shipping region (for example: Asia-Pacific, Europe)."""

    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=20, unique=True)
    description = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f'{self.name} ({self.code})'


class Vessel(models.Model):
    """Shipping vessel tracked in the market performance system."""

    VESSEL_TYPES = [
        ('Bulk Carrier', 'Bulk Carrier'),
        ('Tanker', 'Tanker'),
        ('Container Ship', 'Container Ship'),
        ('LNG Carrier', 'LNG Carrier'),
        ('General Cargo', 'General Cargo'),
    ]

    name = models.CharField(max_length=120, unique=True)
    imo_number = models.CharField(
        max_length=20,
        unique=True,
        blank=True,
        null=True,
        help_text='Optional IMO identification number (e.g. IMO9412345).',
    )
    vessel_type = models.CharField(
        max_length=40,
        choices=VESSEL_TYPES,
        default='Bulk Carrier',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class VesselPerformance(models.Model):
    """Daily hire rate vs market rate performance record for a vessel."""

    date = models.DateField(db_index=True)
    vessel = models.ForeignKey(
        Vessel,
        on_delete=models.PROTECT,
        related_name='performance_records',
    )
    region = models.ForeignKey(
        Region,
        on_delete=models.PROTECT,
        related_name='performance_records',
    )
    hire_rate = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text='Daily vessel hire rate (USD/day).',
    )
    market_rate = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text='Daily benchmark market rate (USD/day).',
    )
    hs_code = models.CharField(
        max_length=20,
        validators=[validate_hs_code],
        help_text='Harmonized System cargo code (e.g. 2709.00).',
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_performance_records',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', 'vessel__name']
        constraints = [
            models.UniqueConstraint(
                fields=['date', 'vessel', 'region'],
                name='unique_daily_vessel_region_record',
            )
        ]

    def __str__(self):
        return f'{self.date} | {self.vessel.name} | {self.region.name}'
