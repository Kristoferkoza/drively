import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { careerGuideSummaryCards } from './careerGuideData';

export const CareerGuideSummaryGrid = () => (
    <section className="grid gap-4 md:grid-cols-3">
        {careerGuideSummaryCards.map((card) => (
            <Card key={card.title} variant="summary">
                <CardHeader className="space-y-2">
                    <BgIcon icon={card.icon} color={card.color} />
                    <h2 className="text-lg font-bold">{card.title}</h2>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground text-sm">
                        {card.description}
                    </p>
                </CardContent>
            </Card>
        ))}
    </section>
);
