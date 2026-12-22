from django.db.models import ProtectedError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """Return consistent JSON error responses across all API endpoints."""
    if isinstance(exc, ProtectedError):
        return Response(
            {
                'detail': (
                    'Cannot delete this item because it is referenced by existing '
                    'vessel performance records. Delete those records first.'
                )
            },
            status=status.HTTP_409_CONFLICT,
        )

    response = exception_handler(exc, context)

    if response is not None and isinstance(response.data, dict):
        if 'detail' not in response.data:
            # Keep field validation errors while adding a readable summary
            first_key = next(iter(response.data), None)
            if first_key:
                first_val = response.data[first_key]
                message = first_val[0] if isinstance(first_val, list) and first_val else str(first_val)
                response.data['detail'] = f'{first_key}: {message}'

    return response
