'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { Spinner } from '@/components/ui/spinner';

import { logout } from './actions';

export default function WylogujPage() {
    const t = useTranslations('auth.logout');
    const router = useRouter();

    useEffect(() => {
        void (async () => {
            await logout();
            router.replace('/logowanie');
            router.refresh();
        })();
    }, [router]);

    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
            <Spinner className="text-primary size-6" />
            <p className="text-muted-foreground text-sm" role="status">
                {t('message')}
            </p>
        </div>
    );
}
