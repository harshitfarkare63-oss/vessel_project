from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import UserProfile


def get_user_role(user):
    """Return the role string for a Django user."""
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return UserProfile.ROLE_ADMIN
    profile = getattr(user, 'profile', None)
    if profile:
        return profile.role
    if user.is_staff:
        return UserProfile.ROLE_ADMIN
    return UserProfile.ROLE_USER


class IsOfficeAdminOrReadOnly(BasePermission):
    """
    Office Admin: full read/write access (GET, POST, PUT, PATCH, DELETE).
    Office User: read-only access (GET, HEAD, OPTIONS).
    """

    message = 'You do not have permission to modify data. Office Admin access is required.'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return True
        return get_user_role(request.user) == UserProfile.ROLE_ADMIN
