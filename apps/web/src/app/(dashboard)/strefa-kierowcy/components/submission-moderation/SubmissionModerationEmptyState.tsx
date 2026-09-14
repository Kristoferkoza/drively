import { Clock } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Card, CardContent } from '@/components/ui/card';

export const SubmissionModerationEmptyState = () => (
    <Card>
        <CardContent className="space-y-2 p-6 text-center">
            <Clock
                className="text-muted-foreground mx-auto size-8"
                aria-hidden="true"
            />
            <Heading level={2}>Brak zgłoszeń do moderacji</Heading>
            <p className="text-muted-foreground text-sm">
                W kolejce nie ma nowych materiałów czekających na decyzję
                moderatora.
            </p>
        </CardContent>
    </Card>
);
