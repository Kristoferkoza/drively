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

export const LogoutCard = () => {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    const handleLogout = async () => {
        try {
            setPending(true);

            await logout();

            toast.success('Wylogowano pomyślnie');
            router.replace('/logowanie');
            router.refresh();
        } finally {
            setPending(false);
        }
    };

    return (
        <Card className="border-border shadow-sm">
            <CardHeader>
                <CardTitle>Wylogowanie</CardTitle>
                <CardDescription>Wyloguj się z aktualnej sesji</CardDescription>
            </CardHeader>

            <CardContent>
                <Button
                    variant="outline"
                    onClick={handleLogout}
                    className="gap-2"
                    disabled={pending}
                >
                    <LogOut className="size-4" aria-hidden="true" />
                    {pending ? 'Wylogowywanie...' : 'Wyloguj się'}
                </Button>
            </CardContent>
        </Card>
    );
};
