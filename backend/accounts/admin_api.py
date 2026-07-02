from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsSiteAdmin
from accounts.serializers import user_to_dict


class TeacherCreateSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    firstName = serializers.CharField(max_length=150)
    lastName = serializers.CharField(max_length=150)
    patronymic = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True)

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('Логин уже занят')
        return value.lower()

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Email уже используется')
        return value.lower()

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['firstName'],
            last_name=validated_data['lastName'],
            patronymic=validated_data.get('patronymic', ''),
            phone=validated_data.get('phone', ''),
            role=User.Role.TEACHER,
        )


def teacher_to_dict(user):
    return {
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'firstName': user.first_name,
        'lastName': user.last_name,
        'patronymic': user.patronymic,
        'phone': user.phone,
        'isActive': user.is_active,
        'dateJoined': user.date_joined.isoformat() if user.date_joined else None,
    }


class AdminTeacherListCreateView(APIView):
    permission_classes = [IsSiteAdmin]

    def get(self, request):
        teachers = User.objects.filter(role=User.Role.TEACHER).order_by('-date_joined')
        return Response([teacher_to_dict(t) for t in teachers])

    def post(self, request):
        ser = TeacherCreateSerializer(data=request.data)
        if not ser.is_valid():
            errors = ser.errors
            first_key = next(iter(errors))
            msg = errors[first_key][0] if isinstance(errors[first_key], list) else str(errors[first_key])
            return Response({'ok': False, 'error': str(msg)}, status=400)
        teacher = ser.save()
        return Response({'ok': True, 'teacher': teacher_to_dict(teacher)}, status=201)


class AdminTeacherToggleView(APIView):
    permission_classes = [IsSiteAdmin]

    def post(self, request, pk):
        try:
            teacher = User.objects.get(pk=pk, role=User.Role.TEACHER)
        except User.DoesNotExist:
            return Response({'ok': False, 'error': 'Преподаватель не найден'}, status=404)
        teacher.is_active = not teacher.is_active
        teacher.save(update_fields=['is_active'])
        return Response({'ok': True, 'teacher': teacher_to_dict(teacher)})
