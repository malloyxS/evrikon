from django.contrib import admin

from .models import (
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

admin.site.register(Course)
admin.site.register(Enrollment)
admin.site.register(Module)
admin.site.register(Lesson)
admin.site.register(LessonMaterial)
admin.site.register(LessonRecording)
admin.site.register(Webinar)
admin.site.register(Homework)
admin.site.register(HomeworkSubmission)
admin.site.register(Test)
admin.site.register(Question)
admin.site.register(TestResult)
admin.site.register(LessonProgress)
