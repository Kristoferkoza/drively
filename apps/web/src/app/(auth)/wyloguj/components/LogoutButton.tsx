'use client';

import { useState, type ComponentProps } from 'react';
import { useRouter } from 'next/navigation';

import { LogOut } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { authRoutes } from '@/lib/routes';

import { logout } from '../actions';

type LogoutButtonProps = Pick<
    ComponentProps<typeof Button>,
    'className' | 'variant'
>;

export const LogoutButton = ({
    className,
    variant = 'outline',
}: LogoutButtonProps) => {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    const handleLogout = async () => {
        try {
            setPending(true);

            await logout();

            toast.success('Wylogowano pomyślnie');
            router.replace(authRoutes.login.format());
            router.refresh();
        } finally {
            setPending(false);
        }
    };

    return (
        <Button
            variant={variant}
            icon={LogOut}
            onClick={handleLogout}
            className={className}
            loading={pending}
        >
            Wyloguj się
        </Button>
    );
};
