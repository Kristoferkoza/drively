'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const AUTH_BASE =
    process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? 'http://localhost:8000/api/auth';

function getCookie(name: string): string | null {
    if (typeof document === 'undefined') return null;

    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (const part of parts) {
        const eqIndex = part.indexOf('=');
        if (eqIndex === -1) continue;

        const key = part.slice(0, eqIndex);
        if (key !== name) continue;

        const value = part.slice(eqIndex + 1);
        return decodeURIComponent(value);
    }

    return null;
}

async function ensureCsrf() {
    await fetch(`${AUTH_BASE}/csrf/`, {
        method: 'GET',
        credentials: 'include',
    });
}

async function backendLogout() {
    // upewnij się, że csrftoken cookie istnieje
    await ensureCsrf();

    const csrf = getCookie('csrftoken') ?? '';

    await fetch(`${AUTH_BASE}/logout/`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'X-CSRFToken': csrf,
        },
    });
}

export default function WylogujPage() {
    const router = useRouter();

    useEffect(() => {
        (async () => {
            try {
                await backendLogout();
            } finally {
                router.replace('/');
                router.refresh();
            }
        })();
    }, [router]);

    return null; // albo spinner
}
