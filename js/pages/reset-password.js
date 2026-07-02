document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const errorEl = document.getElementById('authError');
    const successEl = document.getElementById('authSuccess');
    const form = document.getElementById('resetForm');

    if (!token) {
        errorEl.textContent = 'Ссылка недействительна. Запросите сброс пароля снова.';
        errorEl.classList.add('visible');
        form.style.display = 'none';
        return;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.classList.remove('visible');
        successEl.classList.remove('visible');
        const p1 = document.getElementById('newPassword').value;
        const p2 = document.getElementById('newPasswordConfirm').value;
        if (p1 !== p2) {
            errorEl.textContent = 'Пароли не совпадают';
            errorEl.classList.add('visible');
            return;
        }
        try {
            const result = await Api.confirmPasswordReset(token, p1);
            if (!result.ok) {
                errorEl.textContent = result.error;
                errorEl.classList.add('visible');
                return;
            }
            successEl.textContent = result.message || 'Пароль сохранён';
            successEl.classList.add('visible');
            form.style.display = 'none';
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } catch (err) {
            errorEl.textContent = err.message;
            errorEl.classList.add('visible');
        }
    });
});
