'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { logout } from './actions';

export const LogoutClientPage = () => {
    const router = useRouter();

    useEffect(() => {
        void (async () => {
            await logout();
            router.replace('/logowanie');
            router.refresh();
        })();
    }, [router]);

    return null;
};
