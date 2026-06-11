import { ShieldAlert } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

export const ReportModerationEmptyState = () => (
    <Card>
        <CardContent className="space-y-2 p-6 text-center">
            <ShieldAlert
                className="text-muted-foreground mx-auto size-8"
                aria-hidden="true"
            />
            <h2 className="text-lg font-bold">Brak otwartych zgłoszeń</h2>
            <p className="text-muted-foreground text-sm">
                W kolejce nie ma wpisów wymagających ponownej weryfikacji.
            </p>
        </CardContent>
    </Card>
);
