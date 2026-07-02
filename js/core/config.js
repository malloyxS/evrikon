const AppConfig = {
    get apiBase() {
        if (window.EVRIKON_API_BASE) return window.EVRIKON_API_BASE;
        const { protocol, hostname, port } = window.location;
        if (port === '8000' || (hostname === '127.0.0.1' && !port)) {
            return `${protocol}//${hostname}:8000/api`;
        }
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return `${protocol}//${hostname}:8000/api`;
        }
        return '/api';
    },
    get authBase() {
        return this.apiBase.replace(/\/api$/, '') + '/api/auth';
    }
};
