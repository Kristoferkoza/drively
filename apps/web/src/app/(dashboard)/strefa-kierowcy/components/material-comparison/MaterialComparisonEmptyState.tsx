import { Card, CardHeader } from '@/components/ui/card';

export const MaterialComparisonEmptyState = () => (
    <Card>
        <CardHeader className="space-y-2">
            <h2 className="text-xl font-bold">Brak materiałów do porównania</h2>
            <p className="text-muted-foreground text-sm">
                Porównywarka pokaże płatne i freemium materiały po publikacji
                pierwszych ofert edukacyjnych z ceną.
            </p>
        </CardHeader>
    </Card>
);
