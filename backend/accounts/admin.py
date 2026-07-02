from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import Subscription, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('email', 'username', 'role', 'first_name', 'last_name', 'is_active')
    list_filter = ('role', 'is_active', 'is_staff')
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Эврикон', {'fields': ('role', 'patronymic', 'phone', 'grade')}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Эврикон', {'fields': ('role', 'patronymic', 'phone', 'grade')}),
    )


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ('user', 'plan', 'expires_at')
