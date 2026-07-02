let editingCourseId = null;

document.addEventListener('DOMContentLoaded', async () => {
    const user = await Auth.requireRole('admin', '../auth/login.html');
    if (!user) return;

    document.getElementById('adminName').textContent = Utils.fullName(user) || user.username;

    initSections();
    initTeacherForm();
    document.getElementById('btnNewCourse')?.addEventListener('click', createNewCourse);

    await renderTeachers();
    await renderStudents();
    await renderPendingHw();
    await renderPendingTests();
    await renderCourses();

    document.getElementById('logoutAdmin')?.addEventListener('click', async () => {
        await Api.logout();
        window.location.href = '../auth/login.html';
    });
});

function initSections() {
    const buttons = document.querySelectorAll('.admin-nav__btn');
    const sections = document.querySelectorAll('.admin-section');

    buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.section;
            buttons.forEach((b) => b.classList.toggle('active', b === btn));
            sections.forEach((s) => s.classList.toggle('active', s.id === `section-${id}`));
        });
    });
}

function initTeacherForm() {
    const form = document.getElementById('teacherForm');
    const errorEl = document.getElementById('teacherFormError');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.textContent = '';
        const fd = new FormData(form);
        try {
            const result = await Api.createTeacher({
                username: fd.get('username').trim(),
                email: fd.get('email').trim(),
                password: fd.get('password'),
                firstName: fd.get('firstName').trim(),
                lastName: fd.get('lastName').trim(),
                patronymic: fd.get('patronymic').trim(),
                phone: fd.get('phone').trim()
            });
            if (result.ok) {
                Layout.showToast('Преподаватель зарегистрирован', 'success');
                form.reset();
                await renderTeachers();
            }
        } catch (err) {
            errorEl.textContent = err.message;
        }
    });
}

async function renderTeachers() {
    const container = document.getElementById('teachersList');
    try {
        const teachers = await Api.getTeachers();
        if (!teachers.length) {
            container.innerHTML = '<p class="empty-state">Преподавателей пока нет</p>';
            return;
        }
        container.innerHTML = `
            <table class="teachers-table">
                <thead>
                    <tr>
                        <th>ФИО</th>
                        <th>Логин</th>
                        <th>Email</th>
                        <th>Телефон</th>
                        <th>Статус</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    ${teachers
                        .map(
                            (t) => `
                        <tr>
                            <td>${Utils.escapeHtml(Utils.fullName(t))}</td>
                            <td>${Utils.escapeHtml(t.username)}</td>
                            <td>${Utils.escapeHtml(t.email)}</td>
                            <td>${Utils.escapeHtml(t.phone || '—')}</td>
                            <td class="${t.isActive ? 'status-active' : 'status-inactive'}">
                                ${t.isActive ? 'Активен' : 'Отключён'}
                            </td>
                            <td>
                                <button type="button" class="btn btn--outline btn--sm" data-toggle="${t.id}">
                                    ${t.isActive ? 'Отключить' : 'Включить'}
                                </button>
                            </td>
                        </tr>`
                        )
                        .join('')}
                </tbody>
            </table>`;

        container.querySelectorAll('[data-toggle]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await Api.toggleTeacher(btn.dataset.toggle);
                    Layout.showToast('Статус обновлён', 'success');
                    await renderTeachers();
                } catch (err) {
                    Layout.showToast(err.message, 'error');
                }
            });
        });
    } catch (err) {
        container.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}

async function createNewCourse() {
    try {
        const res = await Api.adminCreateCourse({
            title: 'Новый курс',
            description: '',
            coverUrl: '/img/комплекснаяподготовкаэврикон.jpg',
            isPublished: true
        });
        Layout.showToast('Курс создан', 'success');
        await renderCourses();
        if (res.course?.id) openCourseEditor(res.course.id);
    } catch (err) {
        Layout.showToast(err.message, 'error');
    }
}

async function renderCourses() {
    const grid = document.getElementById('coursesAdmin');
    try {
        const courses = await Api.getAllCourses();
        if (!courses.length) {
            grid.innerHTML = '<p class="empty-state">Курсов нет — создайте первый</p>';
            return;
        }
        grid.innerHTML = courses
            .map((c) => {
                const lessons = c.modules.reduce((s, m) => s + m.lessons.length, 0);
                return `
            <div class="card">
                <h3>${Utils.escapeHtml(c.title)}</h3>
                <p class="lesson-item__meta">${c.modules.length} модулей · ${lessons} занятий</p>
                <p style="font-size:0.85rem;color:var(--text-secondary);margin-top:8px">
                    ${Utils.escapeHtml(c.description || '').slice(0, 120)}
                </p>
                <button type="button" class="btn btn--primary btn--sm" style="margin-top:12px" data-edit="${c.id}">
                    Редактировать
                </button>
            </div>`;
            })
            .join('');

        grid.querySelectorAll('[data-edit]').forEach((btn) => {
            btn.addEventListener('click', () => openCourseEditor(parseInt(btn.dataset.edit, 10)));
        });
    } catch (err) {
        grid.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}

async function openCourseEditor(courseId) {
    editingCourseId = courseId;
    const panel = document.getElementById('courseEditor');
    panel.style.display = 'block';
    panel.innerHTML = '<p class="empty-state">Загрузка…</p>';
    try {
        const course = await Api.getAdminCourseDetail(courseId);
        panel.innerHTML = buildCourseEditorHtml(course);
        bindCourseEditorEvents(course);
        panel.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
        panel.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}

function buildCourseEditorHtml(course) {
    const modulesHtml = course.modules
        .map(
            (m) => `
        <div class="course-mod" data-module-id="${m.id}" style="margin-top:16px;padding:12px;border:1px solid var(--border-color);border-radius:8px">
            <strong>Модуль:</strong> ${Utils.escapeHtml(m.title)}
            <ul style="margin-top:8px;padding-left:20px">
                ${m.lessons
                    .map(
                        (l) => `
                    <li>${Utils.escapeHtml(l.title)}
                        <span class="lesson-item__meta"> — ${l.materials.length} мат., ${l.tests.length} тест(ов)</span>
                    </li>`
                    )
                    .join('')}
            </ul>
        </div>`
        )
        .join('');

    return `
        <h2 class="section-title">Редактор: ${Utils.escapeHtml(course.title)}</h2>
        <div class="admin-form-grid">
            <div class="form-group">
                <label>Название</label>
                <input type="text" class="form-control" id="edTitle" value="${Utils.escapeHtml(course.title)}">
            </div>
            <div class="form-group">
                <label>Обложка (URL)</label>
                <input type="text" class="form-control" id="edCover" value="${Utils.escapeHtml(course.coverUrl || '')}">
            </div>
            <div class="form-group" style="grid-column:1/-1">
                <label>Описание</label>
                <textarea class="form-control" id="edDesc" rows="2">${Utils.escapeHtml(course.description || '')}</textarea>
            </div>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button type="button" class="btn btn--primary btn--sm" id="edSaveCourse">Сохранить курс</button>
            <button type="button" class="btn btn--outline btn--sm" id="edAddModule">+ Модуль</button>
            <button type="button" class="btn btn--outline btn--sm" id="edAddLesson">+ Занятие в 1-й модуль</button>
            <button type="button" class="btn btn--outline btn--sm" id="edCloseEditor">Закрыть</button>
        </div>
        ${modulesHtml || '<p class="lesson-item__meta">Модулей пока нет</p>'}
    `;
}

function bindCourseEditorEvents(course) {
    document.getElementById('edCloseEditor')?.addEventListener('click', () => {
        document.getElementById('courseEditor').style.display = 'none';
        editingCourseId = null;
    });

    document.getElementById('edSaveCourse')?.addEventListener('click', async () => {
        try {
            await Api.adminUpdateCourse(course.id, {
                title: document.getElementById('edTitle').value.trim(),
                description: document.getElementById('edDesc').value.trim(),
                coverUrl: document.getElementById('edCover').value.trim()
            });
            Layout.showToast('Курс сохранён', 'success');
            await renderCourses();
            await openCourseEditor(course.id);
        } catch (err) {
            Layout.showToast(err.message, 'error');
        }
    });

    document.getElementById('edAddModule')?.addEventListener('click', async () => {
        const title = prompt('Название модуля:', 'Новый модуль');
        if (!title) return;
        try {
            await Api.adminCreateModule(course.id, { title });
            Layout.showToast('Модуль добавлен', 'success');
            await openCourseEditor(course.id);
            await renderCourses();
        } catch (err) {
            Layout.showToast(err.message, 'error');
        }
    });

    document.getElementById('edAddLesson')?.addEventListener('click', async () => {
        const mod = course.modules[0];
        if (!mod) {
            Layout.showToast('Сначала создайте модуль', 'error');
            return;
        }
        const title = prompt('Название занятия:', 'Новое занятие');
        if (!title) return;
        try {
            await Api.adminCreateLesson(mod.id, { title });
            Layout.showToast('Занятие добавлено', 'success');
            await openCourseEditor(course.id);
            await renderCourses();
        } catch (err) {
            Layout.showToast(err.message, 'error');
        }
    });
}

async function renderStudents() {
    const container = document.getElementById('studentsAdmin');
    try {
        const [students, courses] = await Promise.all([Api.getStudents(), Api.getAllCourses()]);
        if (!students.length) {
            container.innerHTML = '<p class="empty-state">Учеников нет</p>';
            return;
        }
        container.innerHTML = students
            .map((s) => {
                const courseOptions = courses
                    .map(
                        (c) =>
                            `<option value="${c.id}" ${s.enrolledCourseIds.includes(c.id) ? 'selected' : ''}>${Utils.escapeHtml(c.title)}</option>`
                    )
                    .join('');
                const sub = s.subscription;
                return `
            <div class="admin-student card" style="margin-bottom:16px;padding:16px" data-id="${s.id}">
                <p><strong>${Utils.escapeHtml(Utils.fullName(s))}</strong> · ${Utils.escapeHtml(s.email)}</p>
                <p class="lesson-item__meta">${Utils.escapeHtml(s.grade || '—')} · ${s.isActive ? 'Активен' : 'Отключён'}</p>
                <div class="admin-form-grid" style="margin-top:12px">
                    <div class="form-group">
                        <label>Тариф</label>
                        <input type="text" class="form-control" data-plan value="${sub ? Utils.escapeHtml(sub.plan) : ''}">
                    </div>
                    <div class="form-group">
                        <label>Подписка до</label>
                        <input type="date" class="form-control" data-expires value="${sub ? sub.expiresAt.slice(0, 10) : ''}">
                    </div>
                    <div class="form-group">
                        <label>Курсы</label>
                        <select class="form-control" data-courses multiple size="3">${courseOptions}</select>
                    </div>
                </div>
                <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
                    <button type="button" class="btn btn--primary btn--sm" data-save-sub>Сохранить подписку</button>
                    <button type="button" class="btn btn--outline btn--sm" data-save-enroll>Обновить курсы</button>
                </div>
            </div>`;
            })
            .join('');

        container.querySelectorAll('.admin-student').forEach((block) => {
            const id = block.dataset.id;
            block.querySelector('[data-save-sub]')?.addEventListener('click', async () => {
                try {
                    await Api.adminUpdateSubscription(
                        id,
                        block.querySelector('[data-plan]').value,
                        block.querySelector('[data-expires]').value
                    );
                    Layout.showToast('Подписка обновлена', 'success');
                    await renderStudents();
                } catch (err) {
                    Layout.showToast(err.message, 'error');
                }
            });
            block.querySelector('[data-save-enroll]')?.addEventListener('click', async () => {
                const select = block.querySelector('[data-courses]');
                const selected = [...select.selectedOptions].map((o) => parseInt(o.value, 10));
                const student = students.find((s) => String(s.id) === id);
                const prev = student?.enrolledCourseIds || [];
                try {
                    for (const cid of selected) {
                        if (!prev.includes(cid)) await Api.adminEnrollStudent(id, cid);
                    }
                    for (const cid of prev) {
                        if (!selected.includes(cid)) await Api.adminUnenrollStudent(id, cid);
                    }
                    Layout.showToast('Записи на курсы обновлены', 'success');
                    await renderStudents();
                } catch (err) {
                    Layout.showToast(err.message, 'error');
                }
            });
        });
    } catch (err) {
        container.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}

async function renderPendingHw() {
    const container = document.getElementById('pendingHw');
    try {
        const pending = await Api.getPendingHomework();
        if (!pending.length) {
            container.innerHTML = '<p class="empty-state">Нет работ на проверке</p>';
            return;
        }
        container.innerHTML = pending
            .map(
                (sub) => `
            <div class="admin-hw-item card" style="padding:16px;margin-bottom:12px" data-id="${sub.id}">
                <p><strong>${Utils.escapeHtml(sub.studentName || 'Ученик')}</strong> · ${Utils.escapeHtml(sub.courseTitle)}</p>
                <p class="lesson-item__meta">${Utils.escapeHtml(sub.lessonTitle || '')}</p>
                <p style="margin-top:8px">${Utils.escapeHtml(sub.answerText || '—')}</p>
                ${sub.answerFileUrl ? `<p><a href="${sub.answerFileUrl}" target="_blank" rel="noopener">Скачать файл</a></p>` : ''}
                <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
                    <input type="text" class="form-control" placeholder="Комментарий" style="flex:1;min-width:200px" data-comment>
                    <button class="btn btn--primary btn--sm" data-action="accepted">Принять</button>
                    <button class="btn btn--outline btn--sm" data-action="revision">На доработку</button>
                </div>
            </div>`
            )
            .join('');

        container.querySelectorAll('[data-action]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const item = btn.closest('[data-id]');
                const comment = item.querySelector('[data-comment]').value;
                try {
                    await Api.reviewHomework(item.dataset.id, btn.dataset.action, comment);
                    Layout.showToast('Оценка сохранена', 'success');
                    await renderPendingHw();
                } catch (err) {
                    Layout.showToast(err.message, 'error');
                }
            });
        });
    } catch (err) {
        container.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}

async function renderPendingTests() {
    const container = document.getElementById('pendingTests');
    if (!container) return;
    try {
        const pending = await Api.getPendingTests();
        if (!pending.length) {
            container.innerHTML = '<p class="empty-state">Нет текстовых ответов на проверке</p>';
            return;
        }
        container.innerHTML = pending
            .map(
                (item) => `
            <div class="card" style="padding:16px;margin-bottom:12px" data-result-id="${item.id}">
                <p><strong>${Utils.escapeHtml(item.studentName)}</strong> · ${Utils.escapeHtml(item.courseTitle)}</p>
                <p class="lesson-item__meta">${Utils.escapeHtml(item.testTitle)} — ${Utils.escapeHtml(item.lessonTitle)}</p>
                ${item.textAnswers
                    .map(
                        (a) => `
                    <div style="margin-top:12px;padding:12px;background:var(--bg-secondary);border-radius:8px" data-qid="${a.questionId}">
                        <p><strong>Вопрос:</strong> ${Utils.escapeHtml(a.questionText)}</p>
                        <p><strong>Ответ ученика:</strong> ${Utils.escapeHtml(a.userAnswer || '—')}</p>
                        <label style="display:flex;align-items:center;gap:8px;margin-top:8px">
                            <input type="checkbox" data-correct> Ответ верный
                        </label>
                    </div>`
                    )
                    .join('')}
                <button type="button" class="btn btn--primary btn--sm" style="margin-top:12px" data-save-test>Сохранить оценку</button>
            </div>`
            )
            .join('');

        container.querySelectorAll('[data-save-test]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const block = btn.closest('[data-result-id]');
                const grades = [...block.querySelectorAll('[data-qid]')].map((el) => ({
                    questionId: parseInt(el.dataset.qid, 10),
                    correct: el.querySelector('[data-correct]').checked
                }));
                try {
                    await Api.reviewTestResult(block.dataset.resultId, grades);
                    Layout.showToast('Оценка теста сохранена', 'success');
                    await renderPendingTests();
                } catch (err) {
                    Layout.showToast(err.message, 'error');
                }
            });
        });
    } catch (err) {
        container.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}
