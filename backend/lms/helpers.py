from django.utils import timezone

from accounts.models import Subscription, User


def has_active_subscription(user):
    try:
        sub = user.subscription
    except Subscription.DoesNotExist:
        return False
    return sub.expires_at >= timezone.now().date()


def can_grade_homework(user):
    return user.role in (User.Role.ADMIN, User.Role.TEACHER)


def is_site_admin(user):
    return user.role == User.Role.ADMIN
