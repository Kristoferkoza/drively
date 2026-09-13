'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Spinner } from '@/components/ui/spinner';

import { authRoutes } from '@/lib/routes';

import { AuthScreen } from '../components/AuthScreen';
import { logout } from './actions';

export const LogoutClientPage = () => {
    const router = useRouter();

    useEffect(() => {
        void (async () => {
            await logout();
            router.replace(authRoutes.login.format());
            router.refresh();
        })();
    }, [router]);

    // The logout runs asynchronously and then redirects. Name the wait instead
    // of flashing a blank screen (DESIGN.md §6); Spinner already carries
    // role="status".
    return (
        <AuthScreen>
            <div className="flex flex-col items-center gap-4 text-center">
                <Spinner className="text-primary-text size-8" />
                <p className="text-muted-foreground">
                    Wylogowujemy Cię i przenosimy do ekranu logowania...
                </p>
            </div>
        </AuthScreen>
    );
};
