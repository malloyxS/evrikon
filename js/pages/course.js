document.addEventListener('DOMContentLoaded', async () => {
    const user = await Layout.initLk('course');
    if (!user) return;

    const courseId = Utils.getQueryParam('id');
    const course = await Api.getCourseForStudent(courseId);
    if (!course) {
        document.querySelector('.lk-main').innerHTML =
            '<p class="empty-state">Курс не найден или нет доступа</p>';
        return;
    }

    document.getElementById('courseTitle').textContent = course.title;
    document.getElementById('courseProgress').textContent = `${course.progress}%`;
    document.querySelector('.progress-bar__fill').style.width = `${course.progress}%`;

    const container = document.getElementById('modulesContainer');
    container.innerHTML = course.modules
        .map((mod, mi) => renderModule(mod, course.id, mi === 0))
        .join('');

    container.querySelectorAll('.hw-submit-form').forEach((form) => {
        const lessonBlock = form.closest('.lesson-block');
        const lessonId = lessonBlock?.id?.replace('lesson-', '');
        const lesson = course.modules.flatMap((m) => m.lessons).find((l) => String(l.id) === lessonId);
        const text = lesson?.homework?.submission?.answerText;
        if (text) form.querySelector('[name="answerText"]').value = text;
    });

    container.querySelectorAll('.module__header').forEach((btn) => {
        btn.addEventListener('click', () => btn.closest('.module').classList.toggle('open'));
    });

    const hash = window.location.hash;
    if (hash?.startsWith('#lesson-')) {
        const lessonId = hash.replace('#lesson-', '');
        const block = document.getElementById(`lesson-${lessonId}`);
        block?.closest('.module')?.classList.add('open');
        block?.scrollIntoView({ behavior: 'smooth' });
    }
});

function renderModule(mod, courseId, openDefault) {
    return `
        <div class="module ${openDefault ? 'open' : ''}">
            <button type="button" class="module__header">
                ${Utils.escapeHtml(mod.title)}
                <i class="fas fa-chevron-down"></i>
            </button>
            <div class="module__body">
                ${mod.lessons.map((l) => renderLesson(l, courseId)).join('')}
            </div>
        </div>`;
}

function renderLesson(lesson, courseId) {
    const viewed = lesson.viewed
        ? '<span class="lesson-viewed"><i class="fas fa-check-circle"></i> Просмотрено</span>'
        : '<span class="lesson-unviewed">Не просмотрено</span>';

    return `
        <article class="lesson-block" id="lesson-${lesson.id}">
            <div class="lesson-block__title">
                <h3>${Utils.escapeHtml(lesson.title)}</h3>
                ${viewed}
            </div>
            ${renderMaterials(lesson)}
            ${renderRecording(lesson)}
            ${renderWebinar(lesson)}
            ${renderHomework(lesson, courseId)}
            ${renderTestLink(lesson)}
            <button type="button" class="btn btn--outline btn--sm mark-viewed" data-course="${courseId}" data-lesson="${lesson.id}">
                Отметить как просмотренное
            </button>
        </article>`;
}

function renderMaterials(lesson) {
    if (!lesson.materials?.length) return '';
    return `
        <div class="lesson-section">
            <h4>Конспект / материалы</h4>
            <ul>
                ${lesson.materials
                    .map(
                        (m) => `
                    <li><a href="${m.url}" target="_blank" rel="noopener">
                        <i class="fas fa-${m.type === 'pdf' ? 'file-pdf' : 'link'}"></i>
                        ${Utils.escapeHtml(m.title)}
                    </a></li>`
                    )
                    .join('')}
            </ul>
        </div>`;
}

function renderRecording(lesson) {
    if (!lesson.recording) return '';
    const url = lesson.recording.url;
    const embed =
        url.includes('youtube') || url.includes('youtu.be')
            ? url.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')
            : url;
    return `
        <div class="lesson-section">
            <h4>Запись занятия</h4>
            <div class="video-embed"><iframe src="${embed}" allowfullscreen loading="lazy"></iframe></div>
        </div>`;
}

function renderWebinar(lesson) {
    const state = Utils.getWebinarState(lesson.webinar);
    if (state.status === 'none') return '';
    if (state.status === 'upcoming') {
        return `
            <div class="lesson-section">
                <h4>Онлайн-занятие</h4>
                <p class="lesson-item__meta">Начало: ${Utils.formatDateTime(state.startsAt)}</p>
                <p class="lesson-item__meta">Ссылка появится за 15 минут до начала</p>
            </div>`;
    }
    if (state.status === 'live') {
        return `
            <div class="lesson-section">
                <h4>Подключиться к занятию</h4>
                <a href="${state.joinUrl}" target="_blank" rel="noopener" class="btn btn--primary">
                    <i class="fas fa-video"></i> ${state.platform || 'Вебинар'}
                </a>
            </div>`;
    }
    return `
        <div class="lesson-section">
            <h4>Занятие завершено</h4>
            <p class="lesson-item__meta">Смотрите запись выше</p>
        </div>`;
}

function renderHomework(lesson, courseId) {
    if (!lesson.homework) return '';
    const hw = lesson.homework;
    const sub = hw.submission;
    const statusLabels = {
        pending: 'Ожидает проверки',
        accepted: 'Принято',
        revision: 'Нужна доработка'
    };

    let statusBlock = '';
    if (sub) {
        const label = statusLabels[sub.status] || sub.status;
        const comment = sub.teacherComment
            ? `<p class="lesson-item__meta"><strong>Комментарий:</strong> ${Utils.escapeHtml(sub.teacherComment)}</p>`
            : '';
        const file = sub.answerFileUrl
            ? `<p><a href="${sub.answerFileUrl}" target="_blank" rel="noopener">Скачать файл ответа</a></p>`
            : '';
        statusBlock = `
            <div class="hw-status hw-status--${sub.status}">
                <p><strong>Статус:</strong> ${label}</p>
                ${sub.answerText ? `<p>${Utils.escapeHtml(sub.answerText)}</p>` : ''}
                ${file}
                ${comment}
            </div>`;
    }

    const canSubmit = !sub || sub.status === 'revision';
    const formBlock = canSubmit
        ? `
            <form class="hw-submit-form" data-hw="${hw.id}">
                <div class="form-group">
                    <label>Ответ (текст)</label>
                    <textarea class="form-control" name="answerText" rows="3"></textarea>
                </div>
                <div class="form-group">
                    <label>Файл (.pdf, .jpg, .docx)</label>
                    <input type="file" class="form-control" name="answerFile" accept=".pdf,.jpg,.jpeg,.docx">
                </div>
                <button type="submit" class="btn btn--primary btn--sm">${sub ? 'Отправить повторно' : 'Сдать работу'}</button>
            </form>`
        : '';

    return `
        <div class="lesson-section">
            <h4>Домашнее задание</h4>
            <p>${Utils.escapeHtml(hw.text)}</p>
            <p class="lesson-item__meta">Срок: ${Utils.formatDate(hw.deadline)}</p>
            ${statusBlock}
            ${formBlock}
        </div>`;
}

function renderTestLink(lesson) {
    if (!lesson.testId) return '';
    return `
        <div class="lesson-section">
            <h4>Тест</h4>
            <a href="test.html?id=${lesson.testId}" class="btn btn--outline btn--sm">Пройти тест</a>
        </div>`;
}

document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.mark-viewed');
    if (!btn) return;
    try {
        await Api.markLessonViewed(btn.dataset.course, btn.dataset.lesson);
        Layout.showToast('Занятие отмечено', 'success');
        setTimeout(() => location.reload(), 500);
    } catch (err) {
        Layout.showToast(err.message, 'error');
    }
});

document.addEventListener('submit', async (e) => {
    const form = e.target.closest('.hw-submit-form');
    if (!form) return;
    e.preventDefault();
    const fileInput = form.querySelector('[name="answerFile"]');
    const file = fileInput?.files?.[0] || null;
    try {
        await Api.submitHomework(form.dataset.hw, {
            answerText: form.querySelector('[name="answerText"]').value,
            answerFile: file
        });
        Layout.showToast('Работа отправлена на проверку', 'success');
        setTimeout(() => location.reload(), 600);
    } catch (err) {
        Layout.showToast(err.message, 'error');
    }
});
