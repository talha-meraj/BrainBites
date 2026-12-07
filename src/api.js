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
    let data;
    try {
        data = await response.json();
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        if (response.ok) throw new Error('The BrainBites API returned an invalid response. Try again.');
    }
    if (!response.ok) {
        throw new Error(data?.message || data?.error || `The BrainBites API request failed (HTTP ${response.status}). Try again.`);
    }
    return data;
}
