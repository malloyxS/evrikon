const LK_NAV = [
    { href: 'dashboard.html', icon: 'fa-home', label: 'Главная', page: 'dashboard' },
    { href: 'materials.html', icon: 'fa-folder-open', label: 'Материалы', page: 'materials' },
    { href: 'homework.html', icon: 'fa-tasks', label: 'Домашние задания', page: 'homework' },
    { href: 'schedule.html', icon: 'fa-calendar-alt', label: 'Расписание', page: 'schedule' },
    { href: 'profile.html', icon: 'fa-user', label: 'Профиль', page: 'profile' }
];

const Layout = {
    async initLk(activePage) {
        const user = await Auth.requireLogin();
        if (!user) return null;

        if (user.role === 'admin') {
            window.location.href = '../admin/index.html';
            return null;
        }
        if (user.role === 'teacher') {
            window.location.href = '../teacher/index.html';
            return null;
        }

        this.renderHeader(user);
        this.renderSidebar(activePage, user);
        this.initBurger();
        return user;
    },

    renderHeader(user) {
        const el = document.getElementById('lk-header');
        if (!el) return;
        el.innerHTML = `
            <div class="container header__inner">
                <a href="/html/index.html" class="logo"><span class="logo__text">Эври</span>кон</a>
                <button class="burger-menu" id="burgerMenu" aria-label="Меню" type="button">
                    <span></span><span></span><span></span>
                </button>
                <div class="header__user">
                    <div class="header__user-info">
                        <span class="header__user-name">${Utils.escapeHtml(Utils.fullName(user))}</span>
                        <span class="header__user-role">${Utils.roleLabel(user.role)}</span>
                    </div>
                    <div class="header__avatar">${Utils.initials(user)}</div>
                </div>
            </div>`;
    },

    renderSidebar(activePage, user) {
        const el = document.getElementById('lk-sidebar');
        if (!el) return;

        let adminLink = '';
        if (user.role === 'admin') {
            adminLink = `
                <li class="sidebar__item">
                    <a href="../admin/index.html" class="sidebar__link">
                        <i class="fas fa-cog sidebar__icon"></i> Админ-панель
                    </a>
                </li>`;
        }
        if (user.role === 'teacher') {
            adminLink = `
                <li class="sidebar__item">
                    <a href="../teacher/index.html" class="sidebar__link">
                        <i class="fas fa-chalkboard-teacher sidebar__icon"></i> Кабинет преподавателя
                    </a>
                </li>`;
        }

        el.innerHTML = `
            <h2 class="sidebar__title">Личный кабинет</h2>
            <ul class="sidebar__menu">
                ${LK_NAV.map(
                    (item) => `
                <li class="sidebar__item">
                    <a href="${item.href}" class="sidebar__link ${item.page === activePage ? 'active' : ''}">
                        <i class="fas ${item.icon} sidebar__icon"></i> ${item.label}
                    </a>
                </li>`
                ).join('')}
                ${adminLink}
                <li class="sidebar__item sidebar__item--logout">
                    <button type="button" class="sidebar__link sidebar__link--btn" id="logoutBtn">
                        <i class="fas fa-sign-out-alt sidebar__icon"></i> Выйти
                    </button>
                </li>
            </ul>`;

        document.getElementById('logoutBtn')?.addEventListener('click', async () => {
            await Api.logout();
            window.location.href = '../auth/login.html';
        });
    },

    initBurger() {
        const burger = document.getElementById('burgerMenu');
        const sidebar = document.querySelector('.lk-sidebar');
        if (!burger || !sidebar) return;
        burger.addEventListener('click', () => {
            burger.classList.toggle('active');
            sidebar.classList.toggle('open');
        });
    },

    showToast(message, type = 'info') {
        let toast = document.querySelector('.toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'toast';
            document.body.appendChild(toast);
        }
        toast.className = `toast toast--${type} toast--visible`;
        toast.textContent = message;
        setTimeout(() => toast.classList.remove('toast--visible'), 3500);
    }
};
