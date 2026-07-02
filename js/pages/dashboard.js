document.addEventListener('DOMContentLoaded', async () => {
    const user = await Layout.initLk('dashboard');
    if (!user) return;

    document.getElementById('greeting').textContent = `${getGreeting()}, ${user.firstName || 'ученик'}!`;

    const subBlock = document.getElementById('subscriptionBlock');
    if (user.subscription) {
        const exp = new Date(user.subscription.expiresAt);
        const active = exp >= new Date(new Date().toDateString());
        subBlock.innerHTML = `
            <div class="subscription-card card ${active ? '' : 'subscription-card--expired'}">
                <div>
                    <div class="subscription-card__plan">${Utils.escapeHtml(user.subscription.plan)}</div>
                    <p style="color: var(--text-secondary); font-size: 0.9rem; margin-top: 4px;">
                        ${active ? 'Доступ до' : 'Истекла'}: <strong>${Utils.formatDate(user.subscription.expiresAt)}</strong>
                    </p>
                </div>
                <a href="https://t.me/meneger_evrikon" class="btn btn--outline btn--sm" target="_blank" rel="noopener">Продлить</a>
            </div>`;
    } else {
        subBlock.innerHTML = `
            <div class="subscription-card card subscription-card--expired">
                <p>Подписка не активна. <a href="https://t.me/meneger_evrikon" target="_blank">Напишите менеджеру</a></p>
            </div>`;
    }

    try {
        const [courses, catalog] = await Promise.all([Api.getStudentCourses(), Api.getCatalog()]);
        renderCourses(courses);
        renderCatalog(catalog);
        const upcoming = await Api.getUpcomingLessons(5);
        renderUpcoming(upcoming);
    } catch (err) {
        Layout.showToast(err.message, 'error');
    }
});

function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Доброе утро';
    if (h < 18) return 'Добрый день';
    return 'Добрый вечер';
}

function renderCourses(courses) {
    const grid = document.getElementById('coursesGrid');
    if (!courses.length) {
        grid.innerHTML = '<p class="empty-state">У вас пока нет активных курсов — выберите курс ниже</p>';
        return;
    }
    grid.innerHTML = courses
        .map(
            (c) => `
        <article class="course-card">
            <img class="course-card__cover" src="${c.cover || '../img/комплекснаяподготовкаэврикон.jpg'}" alt="">
            <div class="course-card__body">
                <h3 class="course-card__title">${Utils.escapeHtml(c.title)}</h3>
                <div class="progress-label"><span>Прогресс</span><span>${c.progress}%</span></div>
                <div class="progress-bar"><div class="progress-bar__fill" style="width:${c.progress}%"></div></div>
                <a href="course.html?id=${c.id}" class="btn btn--primary btn--block" style="margin-top:12px">Перейти к курсу</a>
            </div>
        </article>`
        )
        .join('');
}

function renderCatalog(catalog) {
    const grid = document.getElementById('catalogGrid');
    const available = catalog.filter((c) => !c.enrolled);
    if (!available.length) {
        grid.innerHTML = '<p class="empty-state">Вы записаны на все доступные курсы</p>';
        return;
    }
    grid.innerHTML = available
        .map(
            (c) => `
        <article class="course-card course-card--catalog">
            <img class="course-card__cover" src="${c.cover || '../img/комплекснаяподготовкаэврикон.jpg'}" alt="">
            <div class="course-card__body">
                <h3 class="course-card__title">${Utils.escapeHtml(c.title)}</h3>
                <p class="lesson-item__meta">${Utils.escapeHtml(c.description || '').substring(0, 120)}</p>
                <button type="button" class="btn btn--primary btn--block enroll-btn" data-course="${c.id}">Записаться на курс</button>
            </div>
        </article>`
        )
        .join('');

    grid.querySelectorAll('.enroll-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
                await Api.enrollCourse(btn.dataset.course);
                Layout.showToast('Вы записаны на курс', 'success');
                location.reload();
            } catch (err) {
                Layout.showToast(err.message, 'error');
                btn.disabled = false;
            }
        });
    });
}

function renderUpcoming(upcoming) {
    const list = document.getElementById('upcomingLessons');
    if (!upcoming.length) {
        list.innerHTML = '<li class="empty-state">Ближайших занятий нет</li>';
        return;
    }
    list.innerHTML = upcoming.map(renderUpcomingLesson).join('');
}

function renderUpcomingLesson(e) {
    const state = Utils.getScheduleLinkState(e);
    let action = '';
    if (state.type === 'join') {
        action = `<a href="${state.url}" target="_blank" rel="noopener" class="btn btn--primary btn--sm">${state.label}</a>`;
    } else if (state.type === 'recording') {
        action = `<a href="course.html?id=${e.courseId}#lesson-${e.lessonId}" class="btn btn--outline btn--sm">${state.label}</a>`;
    } else if (state.type === 'waiting') {
        action = `<span class="badge badge--soon">${state.label}</span>`;
    } else {
        action = `<span class="badge badge--muted">${state.label}</span>`;
    }
    const live = state.type === 'join' ? '<span class="badge badge--live">Сейчас</span>' : '';
    return `
        <li class="lesson-item">
            <div>
                <strong>${Utils.escapeHtml(e.title)}</strong>
                <div class="lesson-item__meta">${Utils.escapeHtml(e.courseTitle)} · ${Utils.formatDateTime(e.startsAt)} ${live}</div>
            </div>
            ${action}
        </li>`;
}
