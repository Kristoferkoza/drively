'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { logout } from './actions';

export default function WylogujPage() {
    const router = useRouter();

    useEffect(() => {
        void (async () => {
            await logout();
            router.replace('/logowanie');
            router.refresh();
        })();
    }, [router]);

    return null;
}
