const Auth = {
    async requireLogin(redirectTo = '../auth/login.html') {
        const user = await Api.getCurrentUser();
        if (!user) {
            window.location.href = redirectTo;
            return null;
        }
        return user;
    },

    async requireRole(role, redirectTo = '../lk/dashboard.html') {
        const user = await this.requireLogin();
        if (!user) return null;
        if (user.role !== role) {
            window.location.href = redirectTo;
            return null;
        }
        return user;
    },

    async redirectIfLoggedIn(target = '../lk/dashboard.html') {
        const user = await Api.getCurrentUser();
        if (!user) return;
        if (user.role === 'admin') window.location.href = '../admin/index.html';
        else if (user.role === 'teacher') window.location.href = '../teacher/index.html';
        else window.location.href = target;
    }
};
