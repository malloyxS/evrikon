from django.db.models import Prefetch
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from lms.helpers import can_grade_homework
from lms.models import (
    Course,
    Enrollment,
    Homework,
    HomeworkSubmission,
    Lesson,
    LessonMaterial,
    LessonProgress,
    LessonRecording,
    Module,
    Test,
    TestResult,
    Webinar,
)
from lms.serializers import (
    calc_progress,
    grade_answers,
    serialize_course_detail,
    serialize_course_list,
    serialize_submission,
    serialize_test,
    serialize_test_result,
)


def student_courses(user):
    return Course.objects.filter(
        enrollments__user=user,
        is_published=True,
    ).distinct()


class CourseListView(APIView):
    def get(self, request):
        courses = student_courses(request.user)
        return Response([serialize_course_list(c, request.user, request) for c in courses])


class CourseDetailView(APIView):
    def get(self, request, pk):
        try:
            lesson_qs = Lesson.objects.select_related(
                'recording', 'webinar', 'homework'
            ).prefetch_related('materials', 'tests')
            module_qs = Module.objects.prefetch_related(
                Prefetch('lessons', queryset=lesson_qs)
            ).order_by('order')
            course = student_courses(request.user).prefetch_related(
                Prefetch('modules', queryset=module_qs)
            ).get(pk=pk)
        except Course.DoesNotExist:
            return Response({'detail': 'not found'}, status=404)
        return Response(serialize_course_detail(course, request.user, request))


class LessonViewedView(APIView):
    def post(self, request, pk):
        try:
            lesson = Lesson.objects.get(pk=pk, module__course__enrollments__user=request.user)
        except Lesson.DoesNotExist:
            return Response({'ok': False}, status=404)
        LessonProgress.objects.get_or_create(lesson=lesson, user=request.user)
        return Response({'ok': True})


class UpcomingLessonsView(APIView):
    def get(self, request):
        limit = int(request.query_params.get('limit', 5))
        now = timezone.now()
        webinars = (
            Webinar.objects.filter(
                lesson__module__course__enrollments__user=request.user,
                starts_at__gte=now - timezone.timedelta(hours=2),
            )
            .select_related('lesson__module__course')
            .order_by('starts_at')[:limit]
        )
        events = []
        for w in webinars:
            lesson = w.lesson
            course = lesson.module.course
            rec = getattr(lesson, 'recording', None)
            events.append({
                'courseId': course.id,
                'courseTitle': course.title,
                'lessonId': lesson.id,
                'title': lesson.title,
                'startsAt': w.starts_at.isoformat(),
                'durationMinutes': w.duration_minutes,
                'joinUrl': w.join_url,
                'platform': w.platform,
                'recordingUrl': rec.url if rec else None,
            })
        return Response(events)


class MaterialsListView(APIView):
    def get(self, request):
        filter_type = request.query_params.get('filter', 'all')
        courses = student_courses(request.user)
        items = []
        for course in courses:
            for mod in course.modules.all():
                for lesson in mod.lessons.all():
                    for m in lesson.materials.all():
                        items.append({
                            'id': m.id,
                            'type': m.material_type,
                            'title': m.title,
                            'url': m.get_url(request),
                            'courseId': course.id,
                            'courseTitle': course.title,
                            'lessonId': lesson.id,
                            'lessonTitle': lesson.title,
                            'category': 'notes',
                        })
                    rec = getattr(lesson, 'recording', None)
                    if rec:
                        items.append({
                            'id': f'rec-{lesson.id}',
                            'type': 'recording',
                            'title': f'Запись: {lesson.title}',
                            'url': rec.url,
                            'courseId': course.id,
                            'courseTitle': course.title,
                            'lessonId': lesson.id,
                            'lessonTitle': lesson.title,
                            'category': 'recordings',
                        })
        if filter_type == 'notes':
            items = [i for i in items if i['category'] == 'notes' and i['type'] == 'pdf']
        elif filter_type == 'extra':
            items = [i for i in items if i['type'] == 'link']
        elif filter_type == 'recordings':
            items = [i for i in items if i['category'] == 'recordings']
        return Response(items)


class HomeworkListView(APIView):
    def get(self, request):
        homeworks = Homework.objects.filter(
            lesson__module__course__enrollments__user=request.user,
        ).select_related('lesson__module__course')
        result = []
        for hw in homeworks:
            lesson = hw.lesson
            course = lesson.module.course
            sub = HomeworkSubmission.objects.filter(homework=hw, user=request.user).first()
            result.append({
                'homeworkId': hw.id,
                'courseId': course.id,
                'courseTitle': course.title,
                'lessonId': lesson.id,
                'lessonTitle': lesson.title,
                'text': hw.text,
                'deadline': hw.deadline.isoformat(),
                'status': sub.status if sub else 'not_submitted',
                'teacherComment': sub.teacher_comment if sub else '',
                'submission': serialize_submission(sub, request) if sub else None,
            })
        return Response(result)


class HomeworkSubmitView(APIView):
    def post(self, request, pk):
        try:
            hw = Homework.objects.get(
                pk=pk,
                lesson__module__course__enrollments__user=request.user,
            )
        except Homework.DoesNotExist:
            return Response({'ok': False}, status=404)

        sub, _ = HomeworkSubmission.objects.get_or_create(homework=hw, user=request.user)
        answer_text = request.data.get('answerText') or request.POST.get('answerText')
        if answer_text is not None:
            sub.answer_text = answer_text
        if request.FILES.get('answerFile'):
            sub.answer_file = request.FILES['answerFile']
        sub.status = HomeworkSubmission.Status.PENDING
        sub.save()
        return Response({'ok': True, 'submission': serialize_submission(sub, request)})


class TestDetailView(APIView):
    def get(self, request, pk):
        try:
            test = Test.objects.prefetch_related('questions').get(
                pk=pk,
                lesson__module__course__enrollments__user=request.user,
            )
        except Test.DoesNotExist:
            return Response({'detail': 'not found'}, status=404)
        return Response(serialize_test(test, hide_answers=True))


class TestSubmitView(APIView):
    def post(self, request, pk):
        try:
            test = Test.objects.prefetch_related('questions').get(
                pk=pk,
                lesson__module__course__enrollments__user=request.user,
            )
        except Test.DoesNotExist:
            return Response({'ok': False, 'error': 'Тест не найден'}, status=404)

        if TestResult.objects.filter(test=test, user=request.user).exists():
            return Response({'ok': False, 'error': 'Тест уже пройден'}, status=400)

        answers = request.data.get('answers', {})
        score, max_score, percent, details = grade_answers(test, answers)
        result = TestResult.objects.create(
            test=test,
            user=request.user,
            score=score,
            max_score=max_score,
            percent=percent,
            details=details,
        )
        return Response({'ok': True, 'result': serialize_test_result(result)})


class TestResultView(APIView):
    def get(self, request, pk):
        result = (
            TestResult.objects.filter(test_id=pk, user=request.user)
            .order_by('-completed_at')
            .first()
        )
        if not result:
            return Response(None)
        return Response(serialize_test_result(result))


class ScheduleListView(APIView):
    def get(self, request):
        view = request.query_params.get('view', 'week')
        now = timezone.now()
        qs = Webinar.objects.filter(
            lesson__module__course__enrollments__user=request.user,
        ).select_related('lesson__module__course', 'lesson__recording')

        if view == 'week':
            end = now + timezone.timedelta(days=7)
            qs = qs.filter(starts_at__gte=now, starts_at__lte=end)
        else:
            qs = qs.filter(
                starts_at__year=now.year,
                starts_at__month=now.month,
            )

        events = []
        for w in qs.order_by('starts_at'):
            lesson = w.lesson
            course = lesson.module.course
            rec = getattr(lesson, 'recording', None)
            events.append({
                'courseId': course.id,
                'courseTitle': course.title,
                'lessonId': lesson.id,
                'title': lesson.title,
                'startsAt': w.starts_at.isoformat(),
                'durationMinutes': w.duration_minutes,
                'joinUrl': w.join_url,
                'recordingUrl': rec.url if rec else f'/lk/course.html?id={course.id}#lesson-{lesson.id}',
            })
        return Response(events)


# --- Admin ---
class AdminCourseListView(APIView):
    def get(self, request):
        if request.user.role != User.Role.ADMIN:
            return Response(status=403)
        courses = Course.objects.prefetch_related('modules__lessons')
        data = []
        for c in courses:
            modules = []
            for m in c.modules.all():
                modules.append({
                    'id': m.id,
                    'title': m.title,
                    'lessons': [{'id': l.id, 'title': l.title} for l in m.lessons.all()],
                })
            data.append({
                'id': c.id,
                'title': c.title,
                'description': c.description,
                'coverUrl': c.get_cover(request),
                'isPublished': c.is_published,
                'modules': modules,
            })
        return Response(data)


def _pending_homework_payload(request):
    subs = HomeworkSubmission.objects.filter(
        status=HomeworkSubmission.Status.PENDING,
    ).select_related('user', 'homework__lesson__module__course')
    return [
        {
            **serialize_submission(s, request),
            'studentName': f'{s.user.last_name} {s.user.first_name}'.strip() or s.user.username,
            'courseTitle': s.homework.lesson.module.course.title,
            'lessonTitle': s.homework.lesson.title,
        }
        for s in subs
    ]


class AdminPendingHomeworkView(APIView):
    def get(self, request):
        if not can_grade_homework(request.user):
            return Response(status=403)
        return Response(_pending_homework_payload(request))


class TeacherPendingHomeworkView(APIView):
    def get(self, request):
        if not can_grade_homework(request.user):
            return Response(status=403)
        return Response(_pending_homework_payload(request))


class AdminReviewHomeworkView(APIView):
    def post(self, request, pk):
        if not can_grade_homework(request.user):
            return Response(status=403)
        try:
            sub = HomeworkSubmission.objects.get(pk=pk)
        except HomeworkSubmission.DoesNotExist:
            return Response({'ok': False}, status=404)
        sub.status = request.data.get('status', 'accepted')
        sub.teacher_comment = request.data.get('comment', '')
        sub.save()
        return Response({'ok': True, 'submission': serialize_submission(sub, request)})


class TeacherReviewHomeworkView(AdminReviewHomeworkView):
    """Тот же обработчик, отдельный URL для кабинета преподавателя."""
    pass
