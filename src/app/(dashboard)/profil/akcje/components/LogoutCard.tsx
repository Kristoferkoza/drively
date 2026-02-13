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

import { logoutMock } from '../lib/mock-api';

export const LogoutCard = () => {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    const handleLogout = async () => {
        try {
            setPending(true);

            // TODO: podmień na real logout (np. GET /wyloguj albo endpoint revoke)
            await logoutMock();

            toast.success('Wylogowano pomyślnie');
            router.push('/');
            router.refresh();
        } finally {
            setPending(false);
        }
    };

    return (
        <Card className="border-border shadow-sm">
            <CardHeader>
                <CardTitle className="text-lg">Wylogowanie</CardTitle>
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
                    Wyloguj się
                </Button>
            </CardContent>
        </Card>
    );
};
