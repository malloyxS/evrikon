from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from accounts.models import Subscription, User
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
    Webinar,
)


class Command(BaseCommand):
    help = 'Заполнить БД демонстрационными данными'

    def handle(self, *args, **options):
        self.stdout.write('Seeding database...')

        student, created = User.objects.get_or_create(
            email='student@evrikon.ru',
            defaults={
                'username': 'student@evrikon.ru',
                'first_name': 'Иван',
                'last_name': 'Иванов',
                'patronymic': 'Петрович',
                'phone': '+7 (999) 123-45-67',
                'grade': '11 класс',
                'role': User.Role.STUDENT,
            },
        )
        student.set_password('demo123')
        student.save(update_fields=['password'])

        from django.core.management import call_command

        call_command('ensure_main_admin')

        Subscription.objects.update_or_create(
            user=student,
            defaults={'plan': 'Полный доступ', 'expires_at': timezone.now().date() + timedelta(days=365)},
        )

        Course.objects.all().delete()

        course1 = Course.objects.create(
            title='ОГЭ по математике',
            description='Полный курс подготовки к ОГЭ по математике: алгебра, геометрия, практика.',
            cover_url='/img/комплекснаяподготовкаэврикон.jpg',
        )
        course2 = Course.objects.create(
            title='Олимпиады по экономике',
            description='Подготовка к Всероссийской олимпиаде и перечневым олимпиадам по экономике.',
            cover_url='/img/интерактивнаяпрограммаэврикон.jpg',
        )

        Enrollment.objects.get_or_create(user=student, course=course1)
        Enrollment.objects.get_or_create(user=student, course=course2)

        now = timezone.now()
        pdf_demo = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'

        # --- ОГЭ математика ---
        mod1 = Module.objects.create(course=course1, title='Модуль 1. Алгебра', order=1)
        lesson1 = Lesson.objects.create(module=mod1, title='Линейные уравнения', order=1)
        LessonMaterial.objects.create(
            lesson=lesson1, material_type='pdf', title='Конспект: линейные уравнения',
            url=pdf_demo, order=1,
        )
        LessonMaterial.objects.create(
            lesson=lesson1, material_type='link', title='Тренажёр на Решу ОГЭ',
            url='https://oge.sdamgia.ru/test?theme=1', order=2,
        )
        LessonRecording.objects.create(
            lesson=lesson1, recording_type='youtube',
            url='https://www.youtube.com/embed/4fPLkWB4h4A',
        )
        Webinar.objects.create(
            lesson=lesson1,
            starts_at=now.replace(hour=14, minute=30, second=0, microsecond=0),
            duration_minutes=90,
            join_url='https://meet.jit.si/evrikon-math-oge',
            platform='Jitsi',
        )
        hw1 = Homework.objects.create(
            lesson=lesson1,
            text='Решите 5 линейных уравнений из рабочей тетради (стр. 12).',
            deadline=now + timedelta(days=7),
        )
        HomeworkSubmission.objects.get_or_create(
            homework=hw1, user=student,
            defaults={
                'status': 'accepted',
                'answer_text': 'Все 5 уравнений решены, ответы в тетради.',
                'teacher_comment': 'Отлично, всё верно!',
            },
        )
        LessonProgress.objects.get_or_create(lesson=lesson1, user=student)

        test1 = Test.objects.create(lesson=lesson1, title='Тест: Линейные уравнения')
        Question.objects.create(
            test=test1, question_type='single', order=1,
            text='Чему равен корень уравнения 2x + 6 = 0?',
            options=['−3', '3', '6', '−6'],
            correct=[0],
            explanation='2x = −6, x = −3.',
        )
        Question.objects.create(
            test=test1, question_type='number', order=2,
            text='Сколько корней у уравнения x² = 4?',
            options=[], correct=[2],
            explanation='x = 2 или x = −2.',
        )
        Question.objects.create(
            test=test1, question_type='text', order=3,
            text='Как называется график линейной функции?',
            options=[], correct=['прямая'],
            explanation='График y = kx + b — прямая линия.',
        )

        lesson2 = Lesson.objects.create(module=mod1, title='Квадратные уравнения', order=2)
        LessonMaterial.objects.create(
            lesson=lesson2, material_type='pdf', title='Конспект: квадратные уравнения',
            url=pdf_demo, order=1,
        )
        Webinar.objects.create(
            lesson=lesson2,
            starts_at=now + timedelta(days=3),
            duration_minutes=60,
            join_url='https://meet.jit.si/evrikon-math-1002',
            platform='Jitsi',
        )
        Homework.objects.create(
            lesson=lesson2,
            text='Решите 3 квадратных уравнения через дискриминант.',
            deadline=now + timedelta(days=10),
        )

        mod2 = Module.objects.create(course=course1, title='Модуль 2. Геометрия', order=2)
        lesson3 = Lesson.objects.create(module=mod2, title='Треугольники и теорема Пифагора', order=1)
        LessonRecording.objects.create(
            lesson=lesson3, recording_type='vimeo',
            url='https://player.vimeo.com/video/76979871',
        )
        LessonMaterial.objects.create(
            lesson=lesson3, material_type='link', title='Интерактивная геометрия',
            url='https://www.geogebra.org/geometry', order=1,
        )
        test2 = Test.objects.create(lesson=lesson3, title='Тест: Геометрия')
        Question.objects.create(
            test=test2, question_type='single', order=1,
            text='Сумма углов треугольника равна:',
            options=['90°', '180°', '360°', '270°'],
            correct=[1],
            explanation='В евклидовой геометрии сумма углов треугольника — 180°.',
        )

        # --- Олимпиады по экономике ---
        mod3 = Module.objects.create(course=course2, title='Модуль 1. Рынок и спрос', order=1)
        lesson4 = Lesson.objects.create(module=mod3, title='Введение в экономику', order=1)
        LessonMaterial.objects.create(
            lesson=lesson4, material_type='pdf', title='Конспект занятия',
            url=pdf_demo, order=1,
        )
        LessonMaterial.objects.create(
            lesson=lesson4, material_type='link', title='Доп. материал Вики',
            url='https://ru.wikipedia.org/wiki/Экономика', order=2,
        )
        LessonRecording.objects.create(
            lesson=lesson4, recording_type='youtube',
            url='https://www.youtube.com/embed/dQw4w9WgXcQ',
        )
        Webinar.objects.create(
            lesson=lesson4,
            starts_at=now + timedelta(days=1),
            duration_minutes=120,
            join_url='https://t.me/evrikon_webinar',
            platform='Telegram',
        )
        Homework.objects.create(
            lesson=lesson4,
            text='Разберите кейс о монополии (до 500 слов).',
            deadline=now + timedelta(days=5),
        )
        LessonProgress.objects.get_or_create(lesson=lesson4, user=student)

        test3 = Test.objects.create(lesson=lesson4, title='Тест: Введение в экономику')
        Question.objects.create(
            test=test3, question_type='single', order=1,
            text='Что изучает микроэкономика?',
            options=['Поведение отдельных агентов', 'ВВП страны', 'Инфляцию', 'Безработицу'],
            correct=[0],
            explanation='Микроэкономика анализирует решения домохозяйств и фирм.',
        )
        Question.objects.create(
            test=test3, question_type='text', order=2,
            text='Как называется график спроса?',
            options=[], correct=['кривая спроса'],
            explanation='График зависимости объёма спроса от цены.',
        )

        mod4 = Module.objects.create(course=course2, title='Модуль 2. Государство и налоги', order=2)
        lesson5 = Lesson.objects.create(module=mod4, title='Налоговая система РФ', order=1)
        LessonMaterial.objects.create(
            lesson=lesson5, material_type='link', title='Справочник по налогам',
            url='https://www.nalog.gov.ru/', order=1,
        )
        test4 = Test.objects.create(lesson=lesson5, title='Тест: Налоги')
        Question.objects.create(
            test=test4, question_type='single', order=1,
            text='НДС в РФ — это налог:',
            options=['Прямой', 'Косвенный', 'Региональный', 'Местный'],
            correct=[1],
            explanation='НДС включён в цену товара — косвенный налог.',
        )

        self.stdout.write(self.style.SUCCESS('Done! student@evrikon.ru / demo123, admin / 32218244'))
