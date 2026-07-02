const Utils = {
    formatDate(iso, options = {}) {
        if (!iso) return '—';
        const d = new Date(iso);
        return d.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            ...options
        });
    },

    formatDateTime(iso) {
        if (!iso) return '—';
        const d = new Date(iso);
        return d.toLocaleString('ru-RU', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    formatTime(iso) {
        if (!iso) return '';
        return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    },

    fullName(user) {
        const last = user.lastName ?? user.last_name;
        const first = user.firstName ?? user.first_name;
        const pat = user.patronymic;
        return [last, first, pat].filter(Boolean).join(' ');
    },

    roleLabel(role) {
        const labels = {
            student: 'Ученик',
            teacher: 'Преподаватель',
            admin: 'Администратор'
        };
        return labels[role] || role;
    },

    initials(user) {
        const parts = [user.firstName, user.lastName].filter(Boolean);
        return parts.map((p) => p[0]).join('').toUpperCase() || '?';
    },

    getQueryParam(name) {
        return new URLSearchParams(window.location.search).get(name);
    },

    /** Ссылка на вебинар активна за N минут до начала и во время занятия */
    getWebinarState(webinar, minutesBefore = 15) {
        if (!webinar?.startsAt) return { status: 'none' };
        const now = Date.now();
        const start = new Date(webinar.startsAt).getTime();
        const end = start + (webinar.durationMinutes || 60) * 60 * 1000;
        const activeFrom = start - minutesBefore * 60 * 1000;

        if (now < activeFrom) {
            return { status: 'upcoming', startsAt: webinar.startsAt };
        }
        if (now >= activeFrom && now <= end) {
            return { status: 'live', joinUrl: webinar.joinUrl, platform: webinar.platform };
        }
        return { status: 'ended' };
    },

    /** Для расписания: ссылка за 10–15 мин до начала */
    getScheduleLinkState(event, minutesBefore = 15) {
        if (!event) return { type: 'none' };
        const now = Date.now();
        const start = new Date(event.startsAt).getTime();
        const end = start + (event.durationMinutes || 60) * 60 * 1000;
        const activeFrom = start - minutesBefore * 60 * 1000;

        if (now < activeFrom) {
            return { type: 'waiting', label: 'Ссылка откроется за 15 мин до начала' };
        }
        if (now >= activeFrom && now <= end) {
            return { type: 'join', label: 'Подключиться', url: event.joinUrl };
        }
        if (event.recordingUrl) {
            return { type: 'recording', label: 'Запись занятия', url: event.recordingUrl };
        }
        return { type: 'ended', label: 'Занятие завершено' };
    },

    calcCourseProgress(course) {
        const lessons = course.modules.flatMap((m) => m.lessons);
        if (!lessons.length) return 0;
        const viewed = lessons.filter((l) => l.viewed).length;
        return Math.round((viewed / lessons.length) * 100);
    },

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    debounce(fn, ms) {
        let t;
        return (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn(...args), ms);
        };
    }
};
