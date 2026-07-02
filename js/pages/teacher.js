document.addEventListener('DOMContentLoaded', async () => {
    const user = await Auth.requireRole('teacher', '../auth/login.html');
    if (!user) return;

    document.getElementById('teacherHeader').innerHTML = `
        <div class="container header__inner">
            <a href="/" class="logo"><span class="logo__text">Эври</span>кон</a>
            <span>${Utils.escapeHtml(Utils.fullName(user))}</span>
        </div>`;

    document.getElementById('teacherWelcome').textContent =
        `Добро пожаловать, ${Utils.fullName(user) || user.username}!`;

    initTabs();
    await loadOverview();
    await renderPendingHw();
    await renderPendingTests();

    document.getElementById('teacherLogout').addEventListener('click', async () => {
        await Api.logout();
        window.location.href = '../auth/login.html';
    });
});

function initTabs() {
    const buttons = document.querySelectorAll('[data-tab]');
    const panels = {
        hw: document.getElementById('tab-hw'),
        tests: document.getElementById('tab-tests'),
        courses: document.getElementById('tab-courses')
    };

    buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            buttons.forEach((b) => b.classList.toggle('active', b === btn));
            Object.entries(panels).forEach(([key, el]) => {
                if (el) el.style.display = key === tab ? 'block' : 'none';
            });
        });
    });
}

async function loadOverview() {
    const statsEl = document.getElementById('teacherStats');
    const coursesEl = document.getElementById('teacherCourses');
    try {
        const data = await Api.getTeacherOverview();
        statsEl.innerHTML = `
            <div class="card" style="padding:16px;display:inline-block;margin-right:12px">
                <strong>${data.pendingHomework}</strong> ДЗ на проверке
            </div>
            <div class="card" style="padding:16px;display:inline-block;margin-right:12px">
                <strong>${data.pendingTests}</strong> текстовых ответов
            </div>
            <div class="card" style="padding:16px;display:inline-block">
                <strong>${data.courses.length}</strong> курсов
            </div>`;

        coursesEl.innerHTML = data.courses.length
            ? data.courses
                  .map(
                      (c) => `
                <div class="card">
                    <h3>${Utils.escapeHtml(c.title)}</h3>
                    <p class="lesson-item__meta">${c.studentsCount} учеников · ${c.lessonsCount} занятий</p>
                </div>`
                  )
                  .join('')
            : '<p class="empty-state">Курсов нет</p>';
    } catch (err) {
        statsEl.innerHTML = `<p class="empty-state">${Utils.escapeHtml(err.message)}</p>`;
    }
}

async function renderPendingHw() {
    const container = document.getElementById('teacherPendingHw');
    try {
        const pending = await Api.getTeacherPendingHomework();
        if (!pending.length) {
            container.innerHTML = '<p class="empty-state">Нет работ на проверке</p>';
            return;
        }
        container.innerHTML = pending
            .map(
                (sub) => `
            <div class="card" style="padding:16px;margin-bottom:12px" data-id="${sub.id}">
                <p><strong>${Utils.escapeHtml(sub.studentName)}</strong> · ${Utils.escapeHtml(sub.courseTitle)}</p>
                <p class="lesson-item__meta">${Utils.escapeHtml(sub.lessonTitle)}</p>
                <p style="margin-top:8px">${Utils.escapeHtml(sub.answerText || '—')}</p>
                ${sub.answerFileUrl ? `<p><a href="${sub.answerFileUrl}" target="_blank">Файл</a></p>` : ''}
                <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
                    <input type="text" class="form-control" placeholder="Комментарий" style="flex:1" data-comment>
                    <button class="btn btn--primary btn--sm" data-action="accepted">Принять</button>
                    <button class="btn btn--outline btn--sm" data-action="revision">Доработка</button>
                </div>
            </div>`
            )
            .join('');

        container.querySelectorAll('[data-action]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const item = btn.closest('[data-id]');
                try {
                    await Api.reviewHomework(item.dataset.id, btn.dataset.action, item.querySelector('[data-comment]').value, true);
                    Layout.showToast('Сохранено', 'success');
                    await renderPendingHw();
                    await loadOverview();
                } catch (err) {
                    Layout.showToast(err.message, 'error');
                }
            });
        });
    } catch (err) {
        container.innerHTML = `<p class="empty-state">${err.message}</p>`;
    }
}

async function renderPendingTests() {
    const container = document.getElementById('teacherPendingTests');
    try {
        const pending = await Api.getTeacherPendingTests();
        if (!pending.length) {
            container.innerHTML = '<p class="empty-state">Нет текстовых ответов</p>';
            return;
        }
        container.innerHTML = pending
            .map(
                (item) => `
            <div class="card" style="padding:16px;margin-bottom:12px" data-result-id="${item.id}">
                <p><strong>${Utils.escapeHtml(item.studentName)}</strong> · ${Utils.escapeHtml(item.testTitle)}</p>
                ${item.textAnswers
                    .map(
                        (a) => `
                    <div style="margin-top:12px;padding:12px;background:var(--bg-secondary);border-radius:8px" data-qid="${a.questionId}">
                        <p>${Utils.escapeHtml(a.questionText)}</p>
                        <p><strong>Ответ:</strong> ${Utils.escapeHtml(a.userAnswer || '—')}</p>
                        <label><input type="checkbox" data-correct> Верно</label>
                    </div>`
                    )
                    .join('')}
                <button type="button" class="btn btn--primary btn--sm" style="margin-top:12px" data-save-test>Сохранить</button>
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
                    await Api.reviewTestResultAsTeacher(block.dataset.resultId, grades);
                    Layout.showToast('Оценка сохранена', 'success');
                    await renderPendingTests();
                    await loadOverview();
                } catch (err) {
                    Layout.showToast(err.message, 'error');
                }
            });
        });
    } catch (err) {
        container.innerHTML = `<p class="empty-state">${err.message}</p>`;
    }
}
