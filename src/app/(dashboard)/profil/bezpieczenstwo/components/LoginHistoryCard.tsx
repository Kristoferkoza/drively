import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { LoginSession } from '../lib/schemas';
import { LoginHistoryItem } from './LoginHistoryItem';

export const LoginHistoryCard = ({
    sessions,
}: {
    sessions: LoginSession[];
}) => (
    <Card className="border-border shadow-sm">
        <CardHeader>
            <CardTitle>Historia logowań</CardTitle>
            <CardDescription>
                Ostatnie urządzenia, z których logowałeś się do konta
            </CardDescription>
        </CardHeader>

        <CardContent>
            {sessions.length > 0 ? (
                <div className="space-y-3">
                    {sessions.map((session) => (
                        <LoginHistoryItem key={session.id} session={session} />
                    ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-sm">
                    Brak zapisanej historii logowań dla tego konta.
                </p>
            )}
        </CardContent>
    </Card>
);
