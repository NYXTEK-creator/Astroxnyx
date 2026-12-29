import { RANKED_API_BASE_URL } from './rankedConfig.js';

const TOKEN_KEY = 'fusion-ranked-token';
export const APPLIED_REWARDS_KEY = 'fusion-ranked-applied-rewards';
export const MATCH_KEY = 'fusion-ranked-match';

function getToken() {
    const savedToken = window.localStorage.getItem(TOKEN_KEY);
    if (savedToken) {
        return savedToken;
    }

    const bytes = new Uint8Array(32);
    window.crypto.getRandomValues(bytes);
    const token = [...bytes]
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
    window.localStorage.setItem(TOKEN_KEY, token);
    return token;
}

export async function requestRankedApi(path, options = {}) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(`${RANKED_API_BASE_URL}${path}`, {
            ...options,
            signal: controller.signal,
            headers: {
                Authorization: `Bearer ${getToken()}`,
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error(
                result?.error ?? `Ranked server returned HTTP ${response.status}.`
            );
        }
        if (!result || typeof result !== 'object') {
            throw new Error('The ranked server returned an invalid response.');
        }
        return result;
    } finally {
        window.clearTimeout(timeout);
    }
}

export async function removeRankedProfile() {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (token) {
        const result = await requestRankedApi('/api/session', { method: 'DELETE' });
        if (typeof result.deleted !== 'boolean') {
            throw new Error('The ranked server returned an invalid deletion response.');
        }
    }

    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(APPLIED_REWARDS_KEY);
    window.sessionStorage.removeItem(MATCH_KEY);
}
