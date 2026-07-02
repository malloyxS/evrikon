const Api = {
    _userCache: null,

    getToken() {
        return localStorage.getItem('evrikon_token');
    },

    setToken(token) {
        if (token) localStorage.setItem('evrikon_token', token);
        else localStorage.removeItem('evrikon_token');
    },

    async request(path, options = {}) {
        const url = path.startsWith('http') ? path : `${AppConfig.apiBase}${path}`;
        const headers = { ...(options.headers || {}) };
        const token = this.getToken();
        if (token) headers['Authorization'] = `Token ${token}`;

        if (!(options.body instanceof FormData) && options.body && typeof options.body === 'object') {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(options.body);
        }

        const res = await fetch(url, { ...options, headers });
        let data = null;
        const text = await res.text();
        if (text) {
            try {
                data = JSON.parse(text);
            } catch {
                data = { error: text };
            }
        }

        if (!res.ok) {
            const err = data?.error || data?.detail || `Ошибка ${res.status}`;
            throw new Error(typeof err === 'string' ? err : JSON.stringify(err));
        }
        return data;
    },

    async authRequest(path, options = {}) {
        const url = `${AppConfig.authBase}${path}`;
        const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
        const token = this.getToken();
        if (token) headers['Authorization'] = `Token ${token}`;
        if (options.body && typeof options.body === 'object') {
            options.body = JSON.stringify(options.body);
        }
        const res = await fetch(url, { ...options, headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            return { ok: false, error: data.error || 'Ошибка запроса' };
        }
        return data;
    },

    async login(login, password) {
        const data = await this.authRequest('/login/', {
            method: 'POST',
            body: { login, password }
        });
        if (!data.ok) return data;
        this.setToken(data.token);
        this._userCache = data.user;
        return data;
    },

    async logout() {
        try {
            await this.authRequest('/logout/', { method: 'POST' });
        } catch (_) { /* ignore */ }
        this.setToken(null);
        this._userCache = null;
    },

    async register(payload) {
        const data = await this.authRequest('/register/', {
            method: 'POST',
            body: payload
        });
        if (data.ok) {
            this.setToken(data.token);
            this._userCache = data.user;
        }
        return data;
    },

    async requestPasswordReset(email) {
        return this.authRequest('/password-reset/', {
            method: 'POST',
            body: { email }
        });
    },

    async confirmPasswordReset(token, newPassword) {
        return this.authRequest('/password-reset/confirm/', {
            method: 'POST',
            body: { token, newPassword }
        });
    },

    async getCurrentUser() {
        if (!this.getToken()) return null;
        if (this._userCache) return this._userCache;
        try {
            const res = await fetch(`${AppConfig.authBase}/me/`, {
                headers: { Authorization: `Token ${this.getToken()}` }
            });
            if (!res.ok) throw new Error();
            this._userCache = await res.json();
            return this._userCache;
        } catch {
            this.setToken(null);
            return null;
        }
    },

    async updateProfile(userId, data) {
        const result = await this.authRequest('/profile/', {
            method: 'PATCH',
            body: data
        });
        if (result.ok) this._userCache = result.user;
        return result;
    },

    async changePassword(currentPassword, newPassword) {
        const data = await this.authRequest('/password/change/', {
            method: 'POST',
            body: { currentPassword, newPassword }
        });
        if (data.ok && data.token) {
            this.setToken(data.token);
            this._userCache = null;
        }
        return data;
    },

    async getCatalog() {
        return this.request('/catalog/');
    },

    async enrollCourse(courseId) {
        return this.request(`/courses/${courseId}/enroll/`, { method: 'POST' });
    },

    async getStudentCourses() {
        return this.request('/courses/');
    },

    async getCourseForStudent(courseId) {
        try {
            return await this.request(`/courses/${courseId}/`);
        } catch {
            return null;
        }
    },

    async markLessonViewed(courseId, lessonId) {
        return this.request(`/lessons/${lessonId}/viewed/`, { method: 'POST' });
    },

    async getUpcomingLessons(limit = 5) {
        return this.request(`/schedule/upcoming/?limit=${limit}`);
    },

    async getAllMaterials(filterType = 'all') {
        return this.request(`/materials/?filter=${filterType}`);
    },

    async getHomeworkList() {
        return this.request('/homework/');
    },

    async submitHomework(homeworkId, data) {
        const form = new FormData();
        if (data.answerText) form.append('answerText', data.answerText);
        if (data.answerFile instanceof File) form.append('answerFile', data.answerFile);
        return this.request(`/homework/${homeworkId}/submit/`, {
            method: 'POST',
            body: form
        });
    },

    async getTest(testId) {
        try {
            return await this.request(`/tests/${testId}/`);
        } catch {
            return null;
        }
    },

    async gradeTest(testId, answers) {
        return this.request(`/tests/${testId}/submit/`, {
            method: 'POST',
            body: { answers }
        });
    },

    async getTestResult(testId) {
        const data = await this.request(`/tests/${testId}/result/`);
        return data || null;
    },

    async getAllCourses() {
        return this.request('/admin/courses/');
    },

    async getAdminCourseDetail(courseId) {
        return this.request(`/admin/courses/${courseId}/`);
    },

    async adminCreateCourse(data) {
        return this.request('/admin/courses/create/', { method: 'POST', body: data });
    },

    async adminUpdateCourse(courseId, data) {
        return this.request(`/admin/courses/${courseId}/`, { method: 'PATCH', body: data });
    },

    async adminDeleteCourse(courseId) {
        return this.request(`/admin/courses/${courseId}/`, { method: 'DELETE' });
    },

    async adminCreateModule(courseId, data) {
        return this.request(`/admin/courses/${courseId}/modules/`, { method: 'POST', body: data });
    },

    async adminCreateLesson(moduleId, data) {
        return this.request(`/admin/modules/${moduleId}/lessons/`, { method: 'POST', body: data });
    },

    async adminAddMaterial(lessonId, data) {
        return this.request(`/admin/lessons/${lessonId}/materials/`, { method: 'POST', body: data });
    },

    async getPendingTests() {
        return this.request('/admin/tests/pending/');
    },

    async reviewTestResult(resultId, grades) {
        return this.request(`/admin/tests/results/${resultId}/review/`, {
            method: 'POST',
            body: { grades }
        });
    },

    async getTeacherOverview() {
        return this.request('/teacher/overview/');
    },

    async getTeacherPendingTests() {
        return this.request('/teacher/tests/pending/');
    },

    async reviewTestResultAsTeacher(resultId, grades) {
        return this.request(`/teacher/tests/results/${resultId}/review/`, {
            method: 'POST',
            body: { grades }
        });
    },

    async getPendingHomework() {
        return this.request('/admin/homework/pending/');
    },

    async getTeacherPendingHomework() {
        return this.request('/teacher/homework/pending/');
    },

    async reviewHomework(submissionId, status, comment, asTeacher = false) {
        const base = asTeacher ? '/teacher/homework' : '/admin/homework';
        return this.request(`${base}/${submissionId}/review/`, {
            method: 'POST',
            body: { status, comment }
        });
    },

    async getStudents() {
        return this.adminAuthRequest('/admin/students/');
    },

    async adminEnrollStudent(studentId, courseId) {
        return this.adminAuthRequest(`/admin/students/${studentId}/enroll/`, {
            method: 'POST',
            body: { courseId }
        });
    },

    async adminUnenrollStudent(studentId, courseId) {
        return this.adminAuthRequest(`/admin/students/${studentId}/unenroll/`, {
            method: 'POST',
            body: { courseId }
        });
    },

    async adminUpdateSubscription(studentId, plan, expiresAt) {
        return this.adminAuthRequest(`/admin/students/${studentId}/subscription/`, {
            method: 'PATCH',
            body: { plan, expiresAt }
        });
    },

    async getSchedule(view = 'week') {
        return this.request(`/schedule/?view=${view}`);
    },

    async adminAuthRequest(path, options = {}) {
        const url = `${AppConfig.authBase}${path}`;
        const headers = { ...(options.headers || {}) };
        const token = this.getToken();
        if (token) headers['Authorization'] = `Token ${token}`;
        if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(options.body);
        }
        const res = await fetch(url, { ...options, headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.error || data.detail || `Ошибка ${res.status}`);
        }
        return data;
    },

    async getTeachers() {
        return this.adminAuthRequest('/admin/teachers/');
    },

    async createTeacher(payload) {
        return this.adminAuthRequest('/admin/teachers/', {
            method: 'POST',
            body: payload
        });
    },

    async toggleTeacher(teacherId) {
        return this.adminAuthRequest(`/admin/teachers/${teacherId}/toggle/`, {
            method: 'POST'
        });
    }
};
