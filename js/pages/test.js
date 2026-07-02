document.addEventListener('DOMContentLoaded', async () => {
    const user = await Layout.initLk('test');
    if (!user) return;

    const testId = Utils.getQueryParam('id');
    let test;
    try {
        test = await Api.getTest(testId);
    } catch {
        test = null;
    }
    if (!test) {
        document.querySelector('.lk-main').innerHTML = '<p class="empty-state">Тест не найден</p>';
        return;
    }

    const existing = await Api.getTestResult(testId);
    if (existing) {
        showResults(test, existing);
        return;
    }

    document.getElementById('testTitle').textContent = test.title;
    const form = document.getElementById('testForm');
    form.innerHTML = test.questions.map((q, i) => renderQuestion(q, i)).join('');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const answers = {};
        for (const q of test.questions) {
            if (q.type === 'multiple') {
                answers[q.id] = [...form.querySelectorAll(`input[name="${q.id}"]:checked`)].map((el) =>
                    parseInt(el.value, 10)
                );
            } else if (q.type === 'single') {
                const checked = form.querySelector(`input[name="${q.id}"]:checked`);
                answers[q.id] = checked ? parseInt(checked.value, 10) : null;
            } else {
                answers[q.id] = form[q.id]?.value;
            }
        }
        try {
            const result = await Api.gradeTest(test.id, answers);
            if (result.ok) showResults(test, result.result);
        } catch (err) {
            Layout.showToast(err.message, 'error');
        }
    });
});

function renderQuestion(q, index) {
    let body = '';
    if (q.type === 'single' || q.type === 'multiple') {
        const type = q.type === 'single' ? 'radio' : 'checkbox';
        body = q.options
            .map(
                (opt, i) => `
            <label class="option-label">
                <input type="${type}" name="${q.id}" value="${i}">
                ${Utils.escapeHtml(opt)}
            </label>`
            )
            .join('');
    } else if (q.type === 'number') {
        body = `<input type="number" class="form-control" name="${q.id}" required>`;
    } else {
        body = `<textarea class="form-control" name="${q.id}" rows="3" required></textarea>`;
    }
    return `
        <div class="question-card" data-qid="${q.id}">
            <p><strong>${index + 1}.</strong> ${Utils.escapeHtml(q.text)}</p>
            ${body}
        </div>`;
}

function showResults(test, result) {
    const main = document.querySelector('.lk-main');
    const detailsHtml = result.details
        .map((d, i) => {
            const q = test.questions[i];
            let status = '';
            if (d.needsReview) status = '<span class="badge badge--soon">На проверке</span>';
            else if (d.correct) status = '<span class="badge badge--live">Верно</span>';
            else status = '<span class="badge badge--muted">Неверно</span>';
            let answerInfo = '';
            if (q.options && d.correctAnswer) {
                const correctText = d.correctAnswer.map((idx) => q.options[idx]).join(', ');
                answerInfo = `<p class="lesson-item__meta">Правильный ответ: ${Utils.escapeHtml(correctText)}</p>`;
            } else if (q.type === 'number') {
                answerInfo = `<p class="lesson-item__meta">Правильный ответ: ${d.correctAnswer?.[0]}</p>`;
            } else if (d.userAnswer) {
                answerInfo = `<p class="lesson-item__meta">Ваш ответ: ${Utils.escapeHtml(d.userAnswer)}</p>`;
            }
            return `
            <div class="question-card ${d.correct ? 'correct' : d.correct === false ? 'incorrect' : ''}">
                <p><strong>${i + 1}.</strong> ${Utils.escapeHtml(q.text)} ${status}</p>
                ${answerInfo}
                <p class="lesson-item__meta">${Utils.escapeHtml(d.explanation || '')}</p>
            </div>`;
        })
        .join('');
    main.innerHTML = `
        <h1 class="page-title">${Utils.escapeHtml(test.title)}</h1>
        <div class="test-score">${result.percent}% (${result.score}/${result.maxScore})</div>
        <p class="page-subtitle">Результат сохранён в вашем прогрессе</p>
        ${detailsHtml}
        <a href="dashboard.html" class="btn btn--primary">На главную</a>`;
}
