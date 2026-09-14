import { BookOpenCheck } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import type { FreshDriverTerm } from './after-passing-guide-data';

interface FreshDriverTermCardProps {
    item: FreshDriverTerm;
}

interface FreshDriverGlossarySectionProps {
    items: FreshDriverTerm[];
}

const FreshDriverTermCard = ({ item }: FreshDriverTermCardProps) => (
    <Card className="h-full">
        <CardHeader className="pb-3">
            <IconText icon={BookOpenCheck} iconTone="primary" size="sm">
                <h3 className="font-bold">{item.term}</h3>
            </IconText>
        </CardHeader>
        <CardContent className="pt-0">
            <p className="text-muted-foreground text-sm">{item.description}</p>
        </CardContent>
    </Card>
);

export const FreshDriverGlossarySection = ({
    items,
}: FreshDriverGlossarySectionProps) => (
    <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <Heading level={2}>Słownik świeżego kierowcy</Heading>
                <p className="text-muted-foreground max-w-3xl text-sm">
                    Krótkie definicje pojęć, które szybko pojawiają się przy
                    pierwszym samochodzie i ubezpieczeniu.
                </p>
            </div>
            <Badge variant="secondary" className="w-fit">
                Po kursie
            </Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
                <FreshDriverTermCard key={item.term} item={item} />
            ))}
        </div>
    </section>
);
