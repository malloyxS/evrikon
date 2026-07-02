from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from lms.helpers import has_active_subscription
from lms.models import Course, Enrollment
from lms.serializers import serialize_course_list


class CatalogListView(APIView):
    """Опубликованные курсы с флагом записи."""

    def get(self, request):
        if request.user.role != User.Role.STUDENT:
            return Response({'detail': 'Доступно только ученикам'}, status=403)
        enrolled_ids = set(
            Enrollment.objects.filter(user=request.user).values_list('course_id', flat=True)
        )
        courses = Course.objects.filter(is_published=True).order_by('title')
        items = []
        for c in courses:
            item = serialize_course_list(c, request.user, request)
            item['enrolled'] = c.id in enrolled_ids
            items.append(item)
        return Response(items)


class CourseEnrollView(APIView):
    def post(self, request, pk):
        if request.user.role != User.Role.STUDENT:
            return Response({'ok': False, 'error': 'Доступно только ученикам'}, status=403)
        if not has_active_subscription(request.user):
            return Response(
                {'ok': False, 'error': 'Подписка не активна. Обратитесь к менеджеру.'},
                status=403,
            )
        try:
            course = Course.objects.get(pk=pk, is_published=True)
        except Course.DoesNotExist:
            return Response({'ok': False, 'error': 'Курс не найден'}, status=404)
        Enrollment.objects.get_or_create(user=request.user, course=course)
        return Response({'ok': True, 'courseId': course.id})
