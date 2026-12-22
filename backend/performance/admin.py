from django.contrib import admin

from .models import Region, UserProfile, Vessel, VesselPerformance


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'created_at')
    list_filter = ('role',)
    search_fields = ('user__username', 'user__email')


@admin.register(Region)
class RegionAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'created_at')
    search_fields = ('name', 'code')


@admin.register(Vessel)
class VesselAdmin(admin.ModelAdmin):
    list_display = ('name', 'imo_number', 'vessel_type', 'created_at')
    list_filter = ('vessel_type',)
    search_fields = ('name', 'imo_number')


@admin.register(VesselPerformance)
class VesselPerformanceAdmin(admin.ModelAdmin):
    list_display = ('date', 'vessel', 'region', 'hire_rate', 'market_rate', 'hs_code')
    list_filter = ('region', 'vessel', 'date')
    search_fields = ('vessel__name', 'region__name', 'hs_code')
    date_hierarchy = 'date'
