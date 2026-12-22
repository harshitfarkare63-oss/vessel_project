from datetime import timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Region, UserProfile, Vessel, VesselPerformance


class VesselMarketAPITests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username='admin_test', password='Password@123'
        )
        UserProfile.objects.create(user=self.admin_user, role=UserProfile.ROLE_ADMIN)

        self.office_user = User.objects.create_user(
            username='user_test', password='Password@123'
        )
        UserProfile.objects.create(user=self.office_user, role=UserProfile.ROLE_USER)

        self.region = Region.objects.create(name='Asia-Pacific', code='APAC')
        self.vessel = Vessel.objects.create(
            name='MV Test Star', imo_number='IMO9123456', vessel_type='Bulk Carrier'
        )
        self.vessel_two = Vessel.objects.create(
            name='MV Test Wave', imo_number='IMO9654321', vessel_type='Tanker'
        )
        self.today = timezone.localdate()

        VesselPerformance.objects.create(
            date=self.today,
            vessel=self.vessel,
            region=self.region,
            hire_rate=Decimal('20000.00'),
            market_rate=Decimal('21500.00'),
            hs_code='2709.00',
            created_by=self.admin_user,
        )
        VesselPerformance.objects.create(
            date=self.today,
            vessel=self.vessel_two,
            region=self.region,
            hire_rate=Decimal('15000.00'),
            market_rate=Decimal('14000.00'),
            hs_code='2601.11',
            created_by=self.admin_user,
        )

    def _authenticate(self, username, password='Password@123'):
        response = self.client.post(
            '/api/auth/login/',
            {'username': username, 'password': password},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {response.data['token']}")
        return response.data

    def test_unauthenticated_access_blocked(self):
        response = self.client.get('/api/performance/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_office_user_has_read_only_access(self):
        self._authenticate('user_test')
        get_res = self.client.get('/api/performance/')
        self.assertEqual(get_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(get_res.data), 2)

        post_res = self.client.post(
            '/api/performance/',
            {
                'date': (self.today - timedelta(days=1)).isoformat(),
                'vessel': self.vessel.id,
                'region': self.region.id,
                'hire_rate': '18000.00',
                'market_rate': '19000.00',
                'hs_code': '1001.99',
            },
            format='json',
        )
        self.assertEqual(post_res.status_code, status.HTTP_403_FORBIDDEN)

        vessel_post = self.client.post(
            '/api/vessels/',
            {'name': 'Blocked Ship', 'vessel_type': 'Tanker'},
            format='json',
        )
        self.assertEqual(vessel_post.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_create_update_delete_record(self):
        self._authenticate('admin_test')
        target_date = (self.today - timedelta(days=1)).isoformat()

        create_res = self.client.post(
            '/api/performance/',
            {
                'date': target_date,
                'vessel': self.vessel.id,
                'region': self.region.id,
                'hire_rate': '22000.00',
                'market_rate': '21000.00',
                'hs_code': '7208.51',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        record_id = create_res.data['id']

        patch_res = self.client.patch(
            f'/api/performance/{record_id}/',
            {'hire_rate': '23000.00'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['hire_rate'], '23000.00')

        delete_res = self.client.delete(f'/api/performance/{record_id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)

    def test_aggregated_endpoint_sums_rates_without_hs_code(self):
        self._authenticate('user_test')
        response = self.client.get('/api/performance/aggregated/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        row = response.data[0]
        self.assertEqual(row['total_hire_rate'], 35000.0)
        self.assertEqual(row['total_market_rate'], 35500.0)
        self.assertNotIn('hs_code', row)

    def test_validation_rejects_bad_hs_code_and_negative_rate(self):
        self._authenticate('admin_test')
        response = self.client.post(
            '/api/performance/',
            {
                'date': (self.today - timedelta(days=2)).isoformat(),
                'vessel': self.vessel.id,
                'region': self.region.id,
                'hire_rate': '-500.00',
                'market_rate': '15000.00',
                'hs_code': 'INVALID',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('hire_rate', response.data)
        self.assertIn('hs_code', response.data)
