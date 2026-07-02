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
    Question,
    Test,
    TestResult,
    Webinar,
)


def lesson_viewed(lesson, user):
    return LessonProgress.objects.filter(lesson=lesson, user=user).exists()


def serialize_material(m, request):
    return {
        'id': m.id,
        'type': m.material_type,
        'title': m.title,
        'url': m.get_url(request),
    }


def serialize_recording(rec, request=None):
    if not rec:
        return None
    return {'type': rec.recording_type, 'url': rec.url}


def serialize_webinar(w):
    if not w:
        return None
    return {
        'startsAt': w.starts_at.isoformat(),
        'durationMinutes': w.duration_minutes,
        'joinUrl': w.join_url,
        'platform': w.platform,
    }


def serialize_homework(hw, user=None, request=None):
    if not hw:
        return None
    data = {
        'id': hw.id,
        'text': hw.text,
        'deadline': hw.deadline.isoformat(),
    }
    if user:
        sub = HomeworkSubmission.objects.filter(homework=hw, user=user).first()
        if sub:
            data['submission'] = serialize_submission(sub, request)
    return data


def serialize_submission(sub, request=None):
    file_name = None
    file_url = None
    if sub.answer_file:
        file_name = sub.answer_file.name.split('/')[-1]
        if request:
            file_url = request.build_absolute_uri(sub.answer_file.url)
    return {
        'id': sub.id,
        'status': sub.status,
        'answerText': sub.answer_text,
        'answerFile': file_name,
        'answerFileUrl': file_url,
        'teacherComment': sub.teacher_comment,
        'submittedAt': sub.submitted_at.isoformat(),
        'userId': sub.user_id,
    }


def serialize_lesson(lesson, user, request):
    test = lesson.tests.first()
    return {
        'id': lesson.id,
        'title': lesson.title,
        'order': lesson.order,
        'viewed': lesson_viewed(lesson, user),
        'materials': [serialize_material(m, request) for m in lesson.materials.all()],
        'recording': serialize_recording(getattr(lesson, 'recording', None)),
        'webinar': serialize_webinar(getattr(lesson, 'webinar', None)),
        'homework': serialize_homework(getattr(lesson, 'homework', None), user, request),
        'testId': test.id if test else None,
    }


def serialize_module(module, user, request):
    return {
        'id': module.id,
        'title': module.title,
        'lessons': [serialize_lesson(l, user, request) for l in module.lessons.all()],
    }


def calc_progress(course, user):
    lessons = Lesson.objects.filter(module__course=course)
    total = lessons.count()
    if not total:
        return 0
    viewed = LessonProgress.objects.filter(user=user, lesson__in=lessons).count()
    return round(viewed / total * 100)


def serialize_course_list(course, user, request):
    return {
        'id': course.id,
        'title': course.title,
        'description': course.description,
        'cover': course.get_cover(request),
        'progress': calc_progress(course, user),
    }


def serialize_course_detail(course, user, request):
    data = serialize_course_list(course, user, request)
    data['modules'] = [
        serialize_module(m, user, request) for m in course.modules.prefetch_related(
            'lessons__materials',
            'lessons__recording',
            'lessons__webinar',
            'lessons__homework',
            'lessons__tests',
        )
    ]
    return data


def serialize_test(test, hide_answers=True):
    questions = []
    for q in test.questions.all():
        item = {
            'id': q.id,
            'type': q.question_type,
            'text': q.text,
            'options': q.options,
            'explanation': q.explanation if not hide_answers else '',
        }
        if not hide_answers:
            item['correct'] = q.correct
        questions.append(item)
    return {'id': test.id, 'title': test.title, 'lessonId': test.lesson_id, 'questions': questions}


def serialize_test_result(result):
    return {
        'id': result.id,
        'testId': result.test_id,
        'userId': result.user_id,
        'score': result.score,
        'maxScore': result.max_score,
        'percent': result.percent,
        'details': result.details,
        'completedAt': result.completed_at.isoformat(),
    }


def recalculate_test_result(result):
    score = 0
    max_score = 0
    for d in result.details:
        if d.get('needsReview'):
            continue
        max_score += 1
        if d.get('correct') is True:
            score += 1
    result.score = score
    result.max_score = max_score or 1
    result.percent = round(score / result.max_score * 100) if result.max_score else 0


def grade_answers(test, answers):
    auto_score = 0
    auto_max = 0
    details = []

    for q in test.questions.all():
        user_answer = answers.get(str(q.id), answers.get(q.id))
        if q.question_type == Question.QuestionType.TEXT:
            details.append({
                'questionId': q.id,
                'questionText': q.text,
                'userAnswer': user_answer if user_answer is not None else '',
                'correct': None,
                'explanation': q.explanation,
                'needsReview': True,
            })
            continue
        auto_max += 1
        correct = False
        if q.question_type in (Question.QuestionType.SINGLE, Question.QuestionType.MULTIPLE):
            ua = user_answer if isinstance(user_answer, list) else [user_answer]
            ua = sorted([int(x) for x in ua if x is not None])
            ca = sorted([int(x) for x in q.correct])
            correct = ua == ca
        elif q.question_type == Question.QuestionType.NUMBER:
            try:
                correct = float(user_answer) == float(q.correct[0])
            except (TypeError, ValueError, IndexError):
                correct = False
        if correct:
            auto_score += 1
        details.append({
            'questionId': q.id,
            'correct': correct,
            'explanation': q.explanation,
            'correctAnswer': q.correct,
            'options': q.options,
        })

    percent = round(auto_score / auto_max * 100) if auto_max else 0
    recalc_max = auto_max or 1
    return auto_score, recalc_max, percent, details
