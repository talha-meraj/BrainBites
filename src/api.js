const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export default function apiFetch(path, options) {
    return fetch(`${apiBaseUrl}/api${path}`, { ...options, credentials: 'include' });
}

export async function requestJson(path, { method, body, signal } = {}) {
    const response = await apiFetch(path, {
        method,
        signal,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.error || 'The request failed.');
    return data;
}
