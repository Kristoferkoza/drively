import { Clock } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

export const SubmissionModerationEmptyState = () => (
    <Card>
        <CardContent className="space-y-2 p-6 text-center">
            <Clock
                className="text-muted-foreground mx-auto size-8"
                aria-hidden="true"
            />
            <h2 className="text-lg font-bold">Brak zgłoszeń do moderacji</h2>
            <p className="text-muted-foreground text-sm">
                W kolejce nie ma nowych materiałów ani ofert pracy czekających
                na decyzję moderatora.
            </p>
        </CardContent>
    </Card>
);
