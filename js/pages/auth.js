document.addEventListener('DOMContentLoaded', () => {
    Auth.redirectIfLoggedIn();

    const tabs = document.querySelectorAll('.auth-tab');
    const panels = document.querySelectorAll('.auth-panel');
    const errorEl = document.getElementById('authError');
    const successEl = document.getElementById('authSuccess');

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.panel;
            tabs.forEach((t) => t.classList.toggle('active', t === tab));
            panels.forEach((p) => p.classList.toggle('active', p.id === target));
            hideMessages();
        });
    });

    document.getElementById('showForgot')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPanel('panel-forgot');
    });

    document.getElementById('backToLogin')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPanel('panel-login');
    });

    function switchPanel(id) {
        tabs.forEach((t) => t.classList.remove('active'));
        panels.forEach((p) => p.classList.toggle('active', p.id === id));
    }

    document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideMessages();
        try {
            const result = await Api.login(
                document.getElementById('loginInput').value.trim(),
                document.getElementById('loginPassword').value
            );
            if (!result.ok) {
                showError(result.error);
                return;
            }
            const role = result.user.role;
            let dest = '../lk/dashboard.html';
            if (role === 'admin') dest = '../admin/index.html';
            else if (role === 'teacher') dest = '../teacher/index.html';
            window.location.href = dest;
        } catch (err) {
            showError(err.message || 'Ошибка входа');
        }
    });

    document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideMessages();
        const password = document.getElementById('regPassword').value;
        const confirm = document.getElementById('regPasswordConfirm').value;
        if (password !== confirm) {
            showError('Пароли не совпадают');
            return;
        }
        try {
            const result = await Api.register({
                email: document.getElementById('regEmail').value.trim(),
                password,
                firstName: document.getElementById('regFirstName').value.trim(),
                lastName: document.getElementById('regLastName').value.trim(),
                grade: document.getElementById('regGrade').value
            });
            if (!result.ok) {
                showError(result.error);
                return;
            }
            window.location.href = '../lk/dashboard.html';
        } catch (err) {
            showError(err.message || 'Ошибка регистрации');
        }
    });

    document.getElementById('forgotForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideMessages();
        try {
            const result = await Api.requestPasswordReset(
                document.getElementById('forgotEmail').value.trim()
            );
            if (!result.ok) {
                showError(result.error);
                return;
            }
            let msg = result.message;
            if (result.resetUrl) {
                msg += ` Ссылка для разработки: ${result.resetUrl}`;
            }
            successEl.textContent = msg;
            successEl.classList.add('visible');
        } catch (err) {
            showError(err.message);
        }
    });

    function showError(msg) {
        errorEl.textContent = msg;
        errorEl.classList.add('visible');
    }

    function hideMessages() {
        errorEl.classList.remove('visible');
        successEl.classList.remove('visible');
    }
});
