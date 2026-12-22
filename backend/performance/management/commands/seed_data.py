from datetime import timedelta
from decimal import Decimal
import random

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from performance.models import Region, UserProfile, Vessel, VesselPerformance


class Command(BaseCommand):
    help = 'Seed sample users, regions, vessels, and daily vessel performance records.'

    def handle(self, *args, **options):
        admin_user = self._create_user(
            username='admin',
            email='admin@vesselmarket.local',
            password='Admin@1234',
            first_name='Aarav',
            last_name='Mehta',
            role=UserProfile.ROLE_ADMIN,
            is_staff=True,
        )
        self._create_user(
            username='user',
            email='user@vesselmarket.local',
            password='User@1234',
            first_name='Priya',
            last_name='Sharma',
            role=UserProfile.ROLE_USER,
            is_staff=False,
        )

        regions_data = [
            ('Asia-Pacific', 'APAC', 'Major Pacific and Southeast Asian shipping routes.'),
            ('Europe', 'EUR', 'North Sea, Baltic, and Mediterranean trade lanes.'),
            ('Middle East', 'MENA', 'Arabian Gulf and Red Sea energy & cargo corridors.'),
            ('Americas', 'AMER', 'North and South American coastal and transatlantic routes.'),
        ]
        regions = []
        for name, code, description in regions_data:
            region, _ = Region.objects.get_or_create(
                code=code,
                defaults={'name': name, 'description': description},
            )
            regions.append(region)

        vessels_data = [
            ('MV Pacific Horizon', 'IMO9412345', 'Bulk Carrier', '2601.11', 21500, 20800),
            ('MV Atlantic Star', 'IMO9523456', 'Tanker', '2709.00', 28400, 29200),
            ('MV Indian Voyager', 'IMO9634567', 'Container Ship', '8471.30', 24800, 24100),
            ('MV Nordic Breeze', 'IMO9745678', 'LNG Carrier', '2711.11', 42500, 41800),
            ('MV Baltic Pioneer', 'IMO9856789', 'General Cargo', '7208.51', 16200, 16900),
        ]
        vessels = []
        for name, imo, vessel_type, hs_code, base_hire, base_market in vessels_data:
            vessel, _ = Vessel.objects.get_or_create(
                name=name,
                defaults={'imo_number': imo, 'vessel_type': vessel_type},
            )
            vessels.append((vessel, hs_code, base_hire, base_market))

        # Deterministic random seed so sample charts look realistic and repeatable
        rng = random.Random(42)
        today = timezone.localdate()
        start_date = today - timedelta(days=29)

        hs_pool_by_vessel = {
            'MV Pacific Horizon': ['2601.11', '2701.12', '1001.99'],
            'MV Atlantic Star': ['2709.00', '2710.12', '2710.19'],
            'MV Indian Voyager': ['8471.30', '8517.13', '6204.62'],
            'MV Nordic Breeze': ['2711.11', '2711.12', '2711.19'],
            'MV Baltic Pioneer': ['7208.51', '7308.90', '4407.11'],
        }

        created_count = 0
        for day_offset in range(30):
            current_date = start_date + timedelta(days=day_offset)
            # Gentle wave so hire rate and market rate lines visibly cross over time
            market_wave = (day_offset % 10 - 5) * 280
            hire_wave = ((day_offset + 3) % 12 - 6) * 220

            for idx, (vessel, default_hs, base_hire, base_market) in enumerate(vessels):
                region = regions[(idx + (day_offset // 10)) % len(regions)]
                hs_choices = hs_pool_by_vessel.get(vessel.name, [default_hs])
                hs_code = hs_choices[day_offset % len(hs_choices)]

                hire_rate = Decimal(
                    str(round(base_hire + hire_wave + rng.randint(-900, 950), 2))
                )
                market_rate = Decimal(
                    str(round(base_market + market_wave + rng.randint(-1000, 1100), 2))
                )

                _, created = VesselPerformance.objects.get_or_create(
                    date=current_date,
                    vessel=vessel,
                    region=region,
                    defaults={
                        'hire_rate': max(hire_rate, Decimal('1000.00')),
                        'market_rate': max(market_rate, Decimal('1000.00')),
                        'hs_code': hs_code,
                        'created_by': admin_user,
                    },
                )
                if created:
                    created_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Seed complete! Regions: {Region.objects.count()}, '
                f'Vessels: {Vessel.objects.count()}, '
                f'Performance records created: {created_count} '
                f'(total: {VesselPerformance.objects.count()}).'
            )
        )
        self.stdout.write('Demo credentials:')
        self.stdout.write('  Office Admin -> username: admin | password: Admin@1234')
        self.stdout.write('  Office User  -> username: user  | password: User@1234')

    def _create_user(self, username, email, password, first_name, last_name, role, is_staff):
        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                'email': email,
                'first_name': first_name,
                'last_name': last_name,
                'is_staff': is_staff,
            },
        )
        if created:
            user.set_password(password)
            user.save()
        UserProfile.objects.update_or_create(user=user, defaults={'role': role})
        return user
