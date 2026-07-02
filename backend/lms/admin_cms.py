from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User

from .models import (
    Course,
    Homework,
    Lesson,
    LessonMaterial,
    LessonRecording,
    Module,
    Question,
    Test,
    Webinar,
)


def require_admin(user):
    return user.is_authenticated and user.role == User.Role.ADMIN


def _lesson_payload(lesson, request):
    rec = getattr(lesson, 'recording', None)
    webinar = getattr(lesson, 'webinar', None)
    hw = getattr(lesson, 'homework', None)
    materials = [
        {
            'id': m.id,
            'materialType': m.material_type,
            'title': m.title,
            'url': m.get_url(request),
            'order': m.order,
        }
        for m in lesson.materials.all()
    ]
    tests = [
        {
            'id': t.id,
            'title': t.title,
            'questions': [
                {
                    'id': q.id,
                    'questionType': q.question_type,
                    'text': q.text,
                    'options': q.options,
                    'correct': q.correct,
                    'explanation': q.explanation,
                    'order': q.order,
                }
                for q in t.questions.all()
            ],
        }
        for t in lesson.tests.all()
    ]
    return {
        'id': lesson.id,
        'title': lesson.title,
        'order': lesson.order,
        'materials': materials,
        'recording': {
            'recordingType': rec.recording_type,
            'url': rec.url,
        }
        if rec
        else None,
        'webinar': {
            'startsAt': webinar.starts_at.isoformat(),
            'durationMinutes': webinar.duration_minutes,
            'joinUrl': webinar.join_url,
            'platform': webinar.platform,
        }
        if webinar
        else None,
        'homework': {
            'text': hw.text,
            'deadline': hw.deadline.isoformat(),
        }
        if hw
        else None,
        'tests': tests,
    }


def _course_detail(course, request):
    modules = []
    for m in course.modules.all():
        modules.append({
            'id': m.id,
            'title': m.title,
            'order': m.order,
            'lessons': [_lesson_payload(l, request) for l in m.lessons.all()],
        })
    return {
        'id': course.id,
        'title': course.title,
        'description': course.description,
        'coverUrl': course.get_cover(request),
        'isPublished': course.is_published,
        'modules': modules,
    }


class AdminCourseCreateView(APIView):
    def post(self, request):
        if not require_admin(request.user):
            return Response(status=403)
        course = Course.objects.create(
            title=request.data.get('title', 'Новый курс'),
            description=request.data.get('description', ''),
            cover_url=request.data.get('coverUrl', ''),
            is_published=request.data.get('isPublished', True),
        )
        return Response({'ok': True, 'course': _course_detail(course, request)}, status=201)


class AdminCourseDetailView(APIView):
    def get(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        course = get_object_or_404(
            Course.objects.prefetch_related(
                Prefetch('modules__lessons__materials'),
                Prefetch('modules__lessons__tests__questions'),
                Prefetch(
                    'modules__lessons',
                    queryset=Lesson.objects.select_related('recording', 'webinar', 'homework'),
                ),
            ),
            pk=pk,
        )
        return Response(_course_detail(course, request))

    def patch(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        course = get_object_or_404(Course, pk=pk)
        for field, attr in (
            ('title', 'title'),
            ('description', 'description'),
            ('coverUrl', 'cover_url'),
            ('isPublished', 'is_published'),
        ):
            if field in request.data:
                setattr(course, attr, request.data[field])
        course.save()
        return Response({'ok': True, 'course': _course_detail(course, request)})

    def delete(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        get_object_or_404(Course, pk=pk).delete()
        return Response({'ok': True})


class AdminModuleCreateView(APIView):
    def post(self, request, course_id):
        if not require_admin(request.user):
            return Response(status=403)
        course = get_object_or_404(Course, pk=course_id)
        mod = Module.objects.create(
            course=course,
            title=request.data.get('title', 'Новый модуль'),
            order=request.data.get('order', course.modules.count() + 1),
        )
        return Response({'ok': True, 'module': {'id': mod.id, 'title': mod.title, 'order': mod.order}})


class AdminModuleDetailView(APIView):
    def patch(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        mod = get_object_or_404(Module, pk=pk)
        if 'title' in request.data:
            mod.title = request.data['title']
        if 'order' in request.data:
            mod.order = request.data['order']
        mod.save()
        return Response({'ok': True})

    def delete(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        get_object_or_404(Module, pk=pk).delete()
        return Response({'ok': True})


class AdminLessonCreateView(APIView):
    def post(self, request, module_id):
        if not require_admin(request.user):
            return Response(status=403)
        mod = get_object_or_404(Module, pk=module_id)
        lesson = Lesson.objects.create(
            module=mod,
            title=request.data.get('title', 'Новое занятие'),
            order=request.data.get('order', mod.lessons.count() + 1),
        )
        return Response({'ok': True, 'lesson': {'id': lesson.id, 'title': lesson.title}})


class AdminLessonDetailView(APIView):
    def patch(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        lesson = get_object_or_404(Lesson, pk=pk)
        if 'title' in request.data:
            lesson.title = request.data['title']
        if 'order' in request.data:
            lesson.order = request.data['order']
        lesson.save()
        return Response({'ok': True})

    def delete(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        get_object_or_404(Lesson, pk=pk).delete()
        return Response({'ok': True})


class AdminMaterialCreateView(APIView):
    def post(self, request, lesson_id):
        if not require_admin(request.user):
            return Response(status=403)
        lesson = get_object_or_404(Lesson, pk=lesson_id)
        mat = LessonMaterial.objects.create(
            lesson=lesson,
            material_type=request.data.get('materialType', 'link'),
            title=request.data.get('title', 'Материал'),
            url=request.data.get('url', ''),
            order=request.data.get('order', lesson.materials.count() + 1),
        )
        return Response({'ok': True, 'material': {'id': mat.id}})


class AdminMaterialDeleteView(APIView):
    def delete(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        get_object_or_404(LessonMaterial, pk=pk).delete()
        return Response({'ok': True})


class AdminLessonRecordingView(APIView):
    def put(self, request, lesson_id):
        if not require_admin(request.user):
            return Response(status=403)
        lesson = get_object_or_404(Lesson, pk=lesson_id)
        LessonRecording.objects.update_or_create(
            lesson=lesson,
            defaults={
                'recording_type': request.data.get('recordingType', 'youtube'),
                'url': request.data.get('url', ''),
            },
        )
        return Response({'ok': True})

    def delete(self, request, lesson_id):
        if not require_admin(request.user):
            return Response(status=403)
        LessonRecording.objects.filter(lesson_id=lesson_id).delete()
        return Response({'ok': True})


class AdminLessonWebinarView(APIView):
    def put(self, request, lesson_id):
        if not require_admin(request.user):
            return Response(status=403)
        lesson = get_object_or_404(Lesson, pk=lesson_id)
        starts = request.data.get('startsAt')
        starts_at = parse_datetime(starts) if starts else timezone.now()
        if starts_at and timezone.is_naive(starts_at):
            starts_at = timezone.make_aware(starts_at)
        Webinar.objects.update_or_create(
            lesson=lesson,
            defaults={
                'starts_at': starts_at,
                'duration_minutes': int(request.data.get('durationMinutes', 60)),
                'join_url': request.data.get('joinUrl', ''),
                'platform': request.data.get('platform', 'Zoom'),
            },
        )
        return Response({'ok': True})


class AdminLessonHomeworkView(APIView):
    def put(self, request, lesson_id):
        if not require_admin(request.user):
            return Response(status=403)
        lesson = get_object_or_404(Lesson, pk=lesson_id)
        deadline = request.data.get('deadline')
        deadline_dt = parse_datetime(deadline) if deadline else timezone.now() + timezone.timedelta(days=7)
        if deadline_dt and timezone.is_naive(deadline_dt):
            deadline_dt = timezone.make_aware(deadline_dt)
        Homework.objects.update_or_create(
            lesson=lesson,
            defaults={'text': request.data.get('text', ''), 'deadline': deadline_dt},
        )
        return Response({'ok': True})


class AdminTestCreateView(APIView):
    def post(self, request, lesson_id):
        if not require_admin(request.user):
            return Response(status=403)
        lesson = get_object_or_404(Lesson, pk=lesson_id)
        test = Test.objects.create(
            lesson=lesson,
            title=request.data.get('title', 'Тест'),
        )
        return Response({'ok': True, 'test': {'id': test.id, 'title': test.title}})


class AdminQuestionCreateView(APIView):
    def post(self, request, test_id):
        if not require_admin(request.user):
            return Response(status=403)
        test = get_object_or_404(Test, pk=test_id)
        q = Question.objects.create(
            test=test,
            question_type=request.data.get('questionType', 'single'),
            text=request.data.get('text', ''),
            options=request.data.get('options', []),
            correct=request.data.get('correct', []),
            explanation=request.data.get('explanation', ''),
            order=request.data.get('order', test.questions.count() + 1),
        )
        return Response({'ok': True, 'question': {'id': q.id}})


class AdminQuestionDetailView(APIView):
    def patch(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        q = get_object_or_404(Question, pk=pk)
        mapping = {
            'questionType': 'question_type',
            'text': 'text',
            'options': 'options',
            'correct': 'correct',
            'explanation': 'explanation',
            'order': 'order',
        }
        for key, attr in mapping.items():
            if key in request.data:
                setattr(q, attr, request.data[key])
        q.save()
        return Response({'ok': True})

    def delete(self, request, pk):
        if not require_admin(request.user):
            return Response(status=403)
        get_object_or_404(Question, pk=pk).delete()
        return Response({'ok': True})
