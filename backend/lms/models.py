from django.conf import settings
from django.db import models


class Course(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    cover_url = models.URLField(max_length=500, blank=True)
    cover = models.ImageField(upload_to='covers/', blank=True, null=True)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['title']

    def __str__(self):
        return self.title

    def get_cover(self, request=None):
        if self.cover:
            if request:
                return request.build_absolute_uri(self.cover.url)
            return self.cover.url
        if self.cover_url and request and self.cover_url.startswith('/'):
            return request.build_absolute_uri(self.cover_url)
        return self.cover_url or ''


class Enrollment(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='enrollments')
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='enrollments')
    enrolled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'course')


class Module(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='modules')
    title = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']


class Lesson(models.Model):
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name='lessons')
    title = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']


class LessonProgress(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE)
    viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'lesson')


class LessonMaterial(models.Model):
    class MaterialType(models.TextChoices):
        PDF = 'pdf', 'PDF'
        LINK = 'link', 'Ссылка'

    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE, related_name='materials')
    material_type = models.CharField(max_length=10, choices=MaterialType.choices)
    title = models.CharField(max_length=255)
    url = models.URLField(max_length=500, blank=True)
    file = models.FileField(upload_to='materials/', blank=True, null=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def get_url(self, request=None):
        if self.file:
            if request:
                return request.build_absolute_uri(self.file.url)
            return self.file.url
        return self.url


class LessonRecording(models.Model):
    class RecordingType(models.TextChoices):
        YOUTUBE = 'youtube', 'YouTube'
        VIMEO = 'vimeo', 'Vimeo'
        FILE = 'file', 'Файл'

    lesson = models.OneToOneField(Lesson, on_delete=models.CASCADE, related_name='recording')
    recording_type = models.CharField(max_length=20, choices=RecordingType.choices, default=RecordingType.YOUTUBE)
    url = models.URLField(max_length=500)


class Webinar(models.Model):
    lesson = models.OneToOneField(Lesson, on_delete=models.CASCADE, related_name='webinar')
    starts_at = models.DateTimeField()
    duration_minutes = models.PositiveIntegerField(default=60)
    join_url = models.URLField(max_length=500)
    platform = models.CharField(max_length=50, default='Zoom')


class Homework(models.Model):
    lesson = models.OneToOneField(Lesson, on_delete=models.CASCADE, related_name='homework')
    text = models.TextField()
    deadline = models.DateTimeField()


class HomeworkSubmission(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Ожидает проверки'
        ACCEPTED = 'accepted', 'Принято'
        REVISION = 'revision', 'Доработка'

    homework = models.ForeignKey(Homework, on_delete=models.CASCADE, related_name='submissions')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    answer_text = models.TextField(blank=True)
    answer_file = models.FileField(upload_to='homework/', blank=True, null=True)
    teacher_comment = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('homework', 'user')


class Test(models.Model):
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE, related_name='tests', null=True, blank=True)
    title = models.CharField(max_length=255)


class Question(models.Model):
    class QuestionType(models.TextChoices):
        SINGLE = 'single', 'Один ответ'
        MULTIPLE = 'multiple', 'Несколько ответов'
        NUMBER = 'number', 'Число'
        TEXT = 'text', 'Текст'

    test = models.ForeignKey(Test, on_delete=models.CASCADE, related_name='questions')
    question_type = models.CharField(max_length=20, choices=QuestionType.choices)
    text = models.TextField()
    options = models.JSONField(default=list, blank=True)
    correct = models.JSONField(default=list)
    explanation = models.TextField(blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']


class TestResult(models.Model):
    test = models.ForeignKey(Test, on_delete=models.CASCADE, related_name='results')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    score = models.PositiveIntegerField()
    max_score = models.PositiveIntegerField()
    percent = models.PositiveIntegerField()
    details = models.JSONField()
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-completed_at']
