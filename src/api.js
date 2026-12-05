const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export default function apiFetch(path, options) {
    return fetch(`${apiBaseUrl}/api${path}`, { ...options, credentials: 'include' });
}
