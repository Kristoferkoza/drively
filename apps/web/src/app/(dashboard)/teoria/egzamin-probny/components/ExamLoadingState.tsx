import { Loader2 } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent } from '@/components/ui/card';

export const ExamLoadingState = () => (
    <Card className="rounded-lg shadow-sm" aria-busy="true" aria-live="polite">
        <CardContent className="flex items-center gap-3 p-4 sm:p-5">
            <BgIcon icon={Loader2} size="xl" iconClassName="animate-spin" />

            <div>
                <strong>Przygotowuję egzamin</strong>
                <p className="text-muted-foreground text-sm">
                    Ładowanie pytań i konfiguracja sesji...
                </p>
            </div>
        </CardContent>
    </Card>
);
