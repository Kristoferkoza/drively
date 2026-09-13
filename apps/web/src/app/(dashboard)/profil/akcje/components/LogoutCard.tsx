'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { LogOut } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { logout } from '@/app/(auth)/wyloguj/actions';
import { authRoutes } from '@/lib/routes';

export const LogoutCard = () => {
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
        <Card className="border-border">
            <CardHeader>
                <CardTitle>Wylogowanie</CardTitle>
                <CardDescription>Wyloguj się z aktualnej sesji</CardDescription>
            </CardHeader>

            <CardContent>
                <Button
                    variant="outline"
                    icon={LogOut}
                    onClick={handleLogout}
                    className="gap-2"
                    loading={pending}
                >
                    Wyloguj się
                </Button>
            </CardContent>
        </Card>
    );
};
