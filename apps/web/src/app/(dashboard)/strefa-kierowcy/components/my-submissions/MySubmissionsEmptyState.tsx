import { ClipboardList } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

export const MySubmissionsEmptyState = () => (
    <Card>
        <CardContent className="space-y-2 p-6 text-center">
            <ClipboardList
                className="text-muted-foreground mx-auto size-8"
                aria-hidden="true"
            />
            <h2 className="text-lg font-bold">Brak zgłoszeń</h2>
            <p className="text-muted-foreground text-sm">
                Po zgłoszeniu materiału albo oferty pracy zobaczysz tutaj status
                moderacji oraz ewentualne uwagi moderatora.
            </p>
        </CardContent>
    </Card>
);
