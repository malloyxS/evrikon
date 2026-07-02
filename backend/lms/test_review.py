from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from lms.models import Question, TestResult
from lms.serializers import recalculate_test_result, serialize_test_result
from lms.views import can_grade_homework


def _pending_test_results():
    results = TestResult.objects.select_related(
        'user', 'test__lesson__module__course'
    ).order_by('-completed_at')
    pending = []
    for r in results:
        text_items = [
            d
            for d in r.details
            if d.get('needsReview') and d.get('questionId')
        ]
        if not text_items:
            continue
        lesson = r.test.lesson
        course = lesson.module.course if lesson else None
        pending.append({
            'id': r.id,
            'studentName': f'{r.user.last_name} {r.user.first_name}'.strip() or r.user.username,
            'studentEmail': r.user.email,
            'testTitle': r.test.title,
            'lessonTitle': lesson.title if lesson else '',
            'courseTitle': course.title if course else '',
            'textAnswers': [
                {
                    'questionId': d['questionId'],
                    'questionText': d.get('questionText', ''),
                    'userAnswer': d.get('userAnswer', ''),
                }
                for d in text_items
            ],
        })
    return pending


class PendingTestReviewsView(APIView):
    def get(self, request):
        if not can_grade_homework(request.user):
            return Response(status=403)
        return Response(_pending_test_results())


class ReviewTestResultView(APIView):
    def post(self, request, pk):
        if not can_grade_homework(request.user):
            return Response(status=403)
        result = get_object_or_404(TestResult.objects.select_related('test'), pk=pk)
        grades = {int(g['questionId']): g for g in request.data.get('grades', []) if g.get('questionId')}
        questions = {q.id: q for q in result.test.questions.all()}
        new_details = []
        for d in result.details:
            qid = d.get('questionId')
            if qid in grades and d.get('needsReview'):
                q = questions.get(qid)
                if q and q.question_type == Question.QuestionType.TEXT:
                    g = grades[qid]
                    d = dict(d)
                    d['correct'] = bool(g.get('correct'))
                    d['needsReview'] = False
                    if g.get('comment'):
                        d['reviewComment'] = g['comment']
            new_details.append(d)
        result.details = new_details
        recalculate_test_result(result)
        result.save()
        return Response({'ok': True, 'result': serialize_test_result(result)})


class TeacherOverviewView(APIView):
    def get(self, request):
        if request.user.role not in (User.Role.TEACHER, User.Role.ADMIN):
            return Response(status=403)
        from lms.models import Course, Enrollment, HomeworkSubmission

        courses = Course.objects.filter(is_published=True).prefetch_related('modules__lessons')
        course_stats = []
        for c in courses:
            lesson_ids = [
                l.id for m in c.modules.all() for l in m.lessons.all()
            ]
            course_stats.append({
                'id': c.id,
                'title': c.title,
                'coverUrl': c.get_cover(request),
                'studentsCount': Enrollment.objects.filter(course=c).count(),
                'lessonsCount': len(lesson_ids),
            })

        pending_hw = HomeworkSubmission.objects.filter(
            status=HomeworkSubmission.Status.PENDING,
        ).count()
        pending_tests = len(_pending_test_results())

        return Response({
            'pendingHomework': pending_hw,
            'pendingTests': pending_tests,
            'courses': course_stats,
        })
