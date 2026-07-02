from django.conf import settings
from django.core.mail import send_mail
from rest_framework import permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PasswordResetToken, User
from .serializers import LoginSerializer, ProfileUpdateSerializer, RegisterSerializer, user_to_dict


class AllowAny(permissions.AllowAny):
    pass


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        if not ser.is_valid():
            err = next(iter(ser.errors.values()))[0]
            return Response({'ok': False, 'error': str(err)}, status=400)
        user = ser.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'ok': True, 'token': token.key, 'user': user_to_dict(user, request)})


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = LoginSerializer(data=request.data)
        if not ser.is_valid():
            return Response({'ok': False, 'error': 'Неверный логин или пароль'}, status=400)
        user = ser.validated_data['user']
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'ok': True, 'token': token.key, 'user': user_to_dict(user, request)})


class LogoutView(APIView):
    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'ok': True})


class MeView(APIView):
    def get(self, request):
        return Response(user_to_dict(request.user, request))


class ProfileView(APIView):
    def patch(self, request):
        ser = ProfileUpdateSerializer(data=request.data, partial=True)
        if not ser.is_valid():
            return Response({'ok': False, 'error': 'Некорректные данные'}, status=400)
        user = ser.update(request.user, ser.validated_data)
        return Response({'ok': True, 'user': user_to_dict(user, request)})


class ChangePasswordView(APIView):
    def post(self, request):
        current = request.data.get('currentPassword', '')
        new_password = request.data.get('newPassword', '')
        if not request.user.check_password(current):
            return Response({'ok': False, 'error': 'Неверный текущий пароль'}, status=400)
        if len(new_password) < 6:
            return Response({'ok': False, 'error': 'Новый пароль не менее 6 символов'}, status=400)
        from django.contrib.auth.password_validation import validate_password

        try:
            validate_password(new_password, request.user)
        except Exception as e:
            return Response({'ok': False, 'error': '; '.join(e.messages)}, status=400)
        request.user.set_password(new_password)
        request.user.save(update_fields=['password'])
        Token.objects.filter(user=request.user).delete()
        token, _ = Token.objects.get_or_create(user=request.user)
        return Response({'ok': True, 'token': token.key})


def _reset_link(request, token):
    base = getattr(settings, 'SITE_URL', '').rstrip('/')
    if not base:
        base = request.build_absolute_uri('/').rstrip('/')
    return f'{base}/auth/reset-password.html?token={token}'


class PasswordResetView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response({'ok': False, 'error': 'Email не найден'}, status=400)

        PasswordResetToken.objects.filter(user=user, used=False).update(used=True)
        reset = PasswordResetToken.create_for_user(user)
        link = _reset_link(request, reset.token)

        send_mail(
            subject='Восстановление пароля — Эврикон',
            message=(
                f'Здравствуйте, {user.first_name or user.username}!\n\n'
                f'Перейдите по ссылке для смены пароля (действует 24 часа):\n{link}\n\n'
                'Если вы не запрашивали сброс, проигнорируйте это письмо.'
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        payload = {
            'ok': True,
            'message': 'Ссылка для сброса пароля отправлена на ваш email.',
        }
        if settings.DEBUG:
            payload['resetUrl'] = link
        return Response(payload)


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        token_str = request.data.get('token', '').strip()
        new_password = request.data.get('newPassword', '')
        if len(new_password) < 6:
            return Response({'ok': False, 'error': 'Пароль не менее 6 символов'}, status=400)

        try:
            reset = PasswordResetToken.objects.select_related('user').get(token=token_str)
        except PasswordResetToken.DoesNotExist:
            return Response({'ok': False, 'error': 'Недействительная ссылка'}, status=400)

        if not reset.is_valid():
            return Response({'ok': False, 'error': 'Ссылка устарела или уже использована'}, status=400)

        user = reset.user
        user.set_password(new_password)
        user.save(update_fields=['password'])
        reset.used = True
        reset.save(update_fields=['used'])
        Token.objects.filter(user=user).delete()

        return Response({'ok': True, 'message': 'Пароль обновлён. Войдите с новым паролем.'})
