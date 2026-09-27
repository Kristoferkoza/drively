import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { LogoutButton } from '@/app/(auth)/wyloguj/components/LogoutButton';

export const LogoutCard = () => (
    <Card className="border-border">
        <CardHeader>
            <CardTitle>Wylogowanie</CardTitle>
            <CardDescription>Wyloguj się z aktualnej sesji</CardDescription>
        </CardHeader>

        <CardContent>
            <LogoutButton className="gap-2" />
        </CardContent>
    </Card>
);
