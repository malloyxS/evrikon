const STATUS_LABELS = {
    not_submitted: { text: 'Не сдано', class: 'status-none' },
    pending: { text: 'Ожидает проверки', class: 'status-pending' },
    accepted: { text: 'Принято', class: 'status-accepted' },
    revision: { text: 'Доработка', class: 'status-revision' }
};

let homeworkCache = [];

document.addEventListener('DOMContentLoaded', async () => {
    const user = await Layout.initLk('homework');
    if (!user) return;
    try {
        homeworkCache = await Api.getHomeworkList();
        renderList(homeworkCache);
    } catch (err) {
        Layout.showToast(err.message, 'error');
    }
});

function renderList(list) {
    const tbody = document.getElementById('hwTableBody');
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Домашних заданий нет</td></tr>';
        return;
    }
    tbody.innerHTML = list
        .map((hw) => {
            const statusKey = hw.status === 'not_submitted' ? 'not_submitted' : hw.status;
            const st = STATUS_LABELS[statusKey] || STATUS_LABELS.not_submitted;
            const comment = hw.teacherComment
                ? `<br><small>Комментарий: ${Utils.escapeHtml(hw.teacherComment)}</small>`
                : '';
            const text =
                hw.text.length > 80 ? `${Utils.escapeHtml(hw.text.substring(0, 80))}…` : Utils.escapeHtml(hw.text);
            const canSubmit = statusKey === 'not_submitted' || statusKey === 'revision';
            const actionBtn = canSubmit
                ? `<button type="button" class="btn btn--primary btn--sm hw-submit-btn" data-hw="${hw.homeworkId}">Сдать</button>`
                : `<a href="course.html?id=${hw.courseId}#lesson-${hw.lessonId}" class="btn btn--outline btn--sm">Открыть</a>`;
            return `
            <tr>
                <td>${Utils.escapeHtml(hw.courseTitle)}<br><small>${Utils.escapeHtml(hw.lessonTitle)}</small></td>
                <td>${text}</td>
                <td>${Utils.formatDate(hw.deadline)}</td>
                <td class="${st.class}">${st.text}${comment}</td>
                <td>${actionBtn}</td>
            </tr>`;
        })
        .join('');

    tbody.querySelectorAll('.hw-submit-btn').forEach((btn) => {
        btn.addEventListener('click', () => openSubmitModal(parseInt(btn.dataset.hw, 10)));
    });
}

function openSubmitModal(homeworkId) {
    const hw = homeworkCache.find((h) => h.homeworkId === homeworkId);
    if (!hw) return;

    let modal = document.getElementById('hwModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'hwModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal__backdrop"></div>
            <div class="modal__dialog card">
                <h3 class="section-title" id="hwModalTitle"></h3>
                <form id="hwModalForm">
                    <div class="form-group">
                        <label>Ответ (текст)</label>
                        <textarea class="form-control" name="answerText" rows="4"></textarea>
                    </div>
                    <div class="form-group">
                        <label>Файл</label>
                        <input type="file" class="form-control" name="answerFile" accept=".pdf,.jpg,.jpeg,.docx">
                    </div>
                    <div style="display:flex;gap:8px;margin-top:16px">
                        <button type="submit" class="btn btn--primary">Отправить</button>
                        <button type="button" class="btn btn--outline" id="hwModalClose">Отмена</button>
                    </div>
                </form>
            </div>`;
        document.body.appendChild(modal);
        modal.querySelector('.modal__backdrop').addEventListener('click', closeModal);
        modal.querySelector('#hwModalClose').addEventListener('click', closeModal);
        modal.querySelector('#hwModalForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const form = e.target;
            const id = parseInt(form.dataset.hwId, 10);
            try {
                await Api.submitHomework(id, {
                    answerText: form.answerText.value,
                    answerFile: form.answerFile.files[0] || null
                });
                Layout.showToast('Работа отправлена', 'success');
                closeModal();
                homeworkCache = await Api.getHomeworkList();
                renderList(homeworkCache);
            } catch (err) {
                Layout.showToast(err.message, 'error');
            }
        });
    }

    const form = modal.querySelector('#hwModalForm');
    form.dataset.hwId = homeworkId;
    modal.querySelector('#hwModalTitle').textContent = hw.lessonTitle;
    form.answerText.value = hw.submission?.answerText || '';
    form.answerFile.value = '';
    modal.classList.add('modal--open');
}

function closeModal() {
    document.getElementById('hwModal')?.classList.remove('modal--open');
}
