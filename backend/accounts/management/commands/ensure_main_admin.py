from django.core.management.base import BaseCommand

from accounts.models import User


class Command(BaseCommand):
    help = 'Создать или обновить главного администратора (логин: admin)'

    def handle(self, *args, **options):
        admin, created = User.objects.update_or_create(
            username='admin',
            defaults={
                'email': 'admin@evrikon.ru',
                'first_name': 'Главный',
                'last_name': 'Администратор',
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_active': True,
            },
        )
        admin.set_password('32218244')
        admin.save()
        action = 'Создан' if created else 'Обновлён'
        self.stdout.write(self.style.SUCCESS(f'{action}: логин admin, пароль 32218244'))
