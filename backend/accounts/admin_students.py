from datetime import datetime

from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Subscription, User
from accounts.permissions import IsSiteAdmin
from accounts.serializers import user_to_dict
from lms.models import Course, Enrollment


def student_admin_dict(user):
    data = user_to_dict(user)
    data['isActive'] = user.is_active
    data['dateJoined'] = user.date_joined.isoformat() if user.date_joined else None
    data['enrolledCourseIds'] = list(
        Enrollment.objects.filter(user=user).values_list('course_id', flat=True)
    )
    return data


class AdminStudentListView(APIView):
    permission_classes = [IsSiteAdmin]

    def get(self, request):
        students = User.objects.filter(role=User.Role.STUDENT).order_by('-date_joined')
        return Response([student_admin_dict(s) for s in students])


class AdminStudentEnrollView(APIView):
    permission_classes = [IsSiteAdmin]

    def post(self, request, pk):
        try:
            student = User.objects.get(pk=pk, role=User.Role.STUDENT)
        except User.DoesNotExist:
            return Response({'ok': False, 'error': 'Ученик не найден'}, status=404)
        course_id = request.data.get('courseId')
        if not course_id:
            return Response({'ok': False, 'error': 'Укажите courseId'}, status=400)
        try:
            course = Course.objects.get(pk=course_id)
        except Course.DoesNotExist:
            return Response({'ok': False, 'error': 'Курс не найден'}, status=404)
        Enrollment.objects.get_or_create(user=student, course=course)
        return Response({'ok': True, 'student': student_admin_dict(student)})


class AdminStudentUnenrollView(APIView):
    permission_classes = [IsSiteAdmin]

    def post(self, request, pk):
        try:
            student = User.objects.get(pk=pk, role=User.Role.STUDENT)
        except User.DoesNotExist:
            return Response({'ok': False, 'error': 'Ученик не найден'}, status=404)
        course_id = request.data.get('courseId')
        if not course_id:
            return Response({'ok': False, 'error': 'Укажите courseId'}, status=400)
        Enrollment.objects.filter(user=student, course_id=course_id).delete()
        return Response({'ok': True, 'student': student_admin_dict(student)})


class AdminStudentSubscriptionView(APIView):
    permission_classes = [IsSiteAdmin]

    def patch(self, request, pk):
        try:
            student = User.objects.get(pk=pk, role=User.Role.STUDENT)
        except User.DoesNotExist:
            return Response({'ok': False, 'error': 'Ученик не найден'}, status=404)

        plan = request.data.get('plan')
        expires_at = request.data.get('expiresAt')
        if not plan and not expires_at:
            return Response({'ok': False, 'error': 'Нет данных для обновления'}, status=400)

        sub, _ = Subscription.objects.get_or_create(
            user=student,
            defaults={
                'plan': plan or 'Полный доступ',
                'expires_at': timezone.now().date(),
            },
        )
        if plan:
            sub.plan = plan
        if expires_at:
            try:
                sub.expires_at = datetime.strptime(expires_at[:10], '%Y-%m-%d').date()
            except ValueError:
                return Response({'ok': False, 'error': 'Некорректная дата'}, status=400)
        sub.save()
        return Response({'ok': True, 'student': student_admin_dict(student)})
