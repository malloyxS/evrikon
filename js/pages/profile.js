document.addEventListener('DOMContentLoaded', async () => {
    const user = await Layout.initLk('profile');
    if (!user) return;

    const form = document.getElementById('profileForm');
    form.lastName.value = user.lastName || '';
    form.firstName.value = user.firstName || '';
    form.patronymic.value = user.patronymic || '';
    form.email.value = user.email;
    form.phone.value = user.phone || '';
    form.grade.value = user.grade || '';

    if (user.subscription) {
        document.getElementById('subInfo').innerHTML = `
            <p><strong>Тариф:</strong> ${Utils.escapeHtml(user.subscription.plan)}</p>
            <p><strong>Действует до:</strong> ${Utils.formatDate(user.subscription.expiresAt)}</p>
            <p class="lesson-item__meta" style="margin-top:8px">Для продления напишите <a href="https://t.me/meneger_evrikon" target="_blank" rel="noopener">менеджеру в Telegram</a></p>`;
    } else {
        document.getElementById('subInfo').innerHTML =
            '<p class="empty-state">Подписка не активна — <a href="https://t.me/meneger_evrikon" target="_blank">связаться с менеджером</a></p>';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            const result = await Api.updateProfile(user.id, {
                firstName: form.firstName.value.trim(),
                lastName: form.lastName.value.trim(),
                patronymic: form.patronymic.value.trim(),
                phone: form.phone.value.trim(),
                grade: form.grade.value.trim()
            });
            if (result.ok) {
                Layout.showToast('Профиль сохранён', 'success');
                Layout.renderHeader(result.user);
            }
        } catch (err) {
            Layout.showToast(err.message, 'error');
        }
    });

    document.getElementById('passwordForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pf = e.target;
        const result = await Api.changePassword(
            pf.currentPassword.value,
            pf.newPassword.value
        );
        if (result.ok) {
            Layout.showToast('Пароль изменён', 'success');
            pf.reset();
        } else {
            Layout.showToast(result.error || 'Ошибка', 'error');
        }
    });
});
