from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Subscription, User


def user_to_dict(user, request=None):
    sub = None
    if hasattr(user, 'subscription'):
        try:
            s = user.subscription
            sub = {'plan': s.plan, 'expiresAt': s.expires_at.isoformat()}
        except Subscription.DoesNotExist:
            pass
    return {
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'role': user.role,
        'firstName': user.first_name,
        'lastName': user.last_name,
        'patronymic': user.patronymic,
        'phone': user.phone,
        'grade': user.grade,
        'subscription': sub,
    }


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    firstName = serializers.CharField(max_length=150)
    lastName = serializers.CharField(max_length=150)
    grade = serializers.CharField(max_length=50, required=False, allow_blank=True)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Пользователь с таким email уже существует')
        return value.lower()

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        from datetime import timedelta

        from django.utils import timezone

        user = User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['firstName'],
            last_name=validated_data['lastName'],
            grade=validated_data.get('grade', ''),
            role=User.Role.STUDENT,
        )
        Subscription.objects.create(
            user=user,
            plan='Пробный',
            expires_at=timezone.now().date() + timedelta(days=14),
        )
        from lms.models import Course, Enrollment

        first_course = Course.objects.filter(is_published=True).order_by('id').first()
        if first_course:
            Enrollment.objects.get_or_create(user=user, course=first_course)
        return user


class ProfileUpdateSerializer(serializers.Serializer):
    firstName = serializers.CharField(max_length=150, required=False)
    lastName = serializers.CharField(max_length=150, required=False)
    patronymic = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True)
    grade = serializers.CharField(max_length=50, required=False, allow_blank=True)

    def update(self, instance, validated_data):
        instance.first_name = validated_data.get('firstName', instance.first_name)
        instance.last_name = validated_data.get('lastName', instance.last_name)
        instance.patronymic = validated_data.get('patronymic', instance.patronymic)
        instance.phone = validated_data.get('phone', instance.phone)
        instance.grade = validated_data.get('grade', instance.grade)
        instance.save()
        return instance


class LoginSerializer(serializers.Serializer):
    login = serializers.CharField()
    password = serializers.CharField(write_only=True)
    # совместимость со старым полем
    email = serializers.CharField(required=False, allow_blank=True)

    def validate(self, data):
        login = (data.get('login') or data.get('email') or '').strip()
        if not login:
            raise serializers.ValidationError('Введите логин или email')
        user_obj = None
        if '@' in login:
            user_obj = User.objects.filter(email__iexact=login).first()
        else:
            user_obj = User.objects.filter(username__iexact=login).first()
            if not user_obj:
                user_obj = User.objects.filter(email__iexact=login).first()
        user = None
        if user_obj:
            user = authenticate(username=user_obj.username, password=data['password'])
        if not user:
            raise serializers.ValidationError('Неверный логин или пароль')
        if not user.is_active:
            raise serializers.ValidationError('Аккаунт деактивирован')
        data['user'] = user
        return data
