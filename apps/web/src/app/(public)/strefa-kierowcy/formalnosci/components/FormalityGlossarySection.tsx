import Link from 'next/link';

import { BadgeCheck, ExternalLink } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import type { DriverZoneGlossaryTerm } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { formatCountPl } from '@/utils/pluralizePl';

interface FormalityGlossaryCardProps {
    item: DriverZoneGlossaryTerm;
}

interface FormalityGlossarySectionProps {
    items: DriverZoneGlossaryTerm[];
}

const FormalityGlossaryCard = ({ item }: FormalityGlossaryCardProps) => (
    <Card>
        <CardHeader className="space-y-2">
            <div className="flex items-start justify-between gap-3">
                <IconText icon={BadgeCheck} iconTone="primary" size="sm">
                    <h3 className="font-bold">{item.term}</h3>
                </IconText>
                {item.category ? (
                    <Badge variant="secondary" className="shrink-0">
                        {item.category}
                    </Badge>
                ) : null}
            </div>
            <p className="text-muted-foreground text-sm">{item.description}</p>
        </CardHeader>
        {item.longDescription || item.sourceUrl ? (
            <CardContent className="space-y-3 pt-0">
                {item.longDescription ? (
                    <p className="text-muted-foreground text-sm">
                        {item.longDescription}
                    </p>
                ) : null}
                {item.sourceUrl ? (
                    <Link
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary-text inline-flex items-center gap-1 text-sm font-bold"
                    >
                        {item.sourceLabel || 'Źródło'}
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                    </Link>
                ) : null}
            </CardContent>
        ) : null}
    </Card>
);

export const FormalityGlossarySection = ({
    items,
}: FormalityGlossarySectionProps) => (
    <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <h2 className="text-xl font-bold">Słownik pojęć</h2>
                <p className="text-muted-foreground max-w-3xl text-sm">
                    Krótkie definicje pomagają zrozumieć komunikaty urzędowe,
                    wpisy redakcyjne i wymagania z ofert pracy.
                </p>
            </div>
            <Badge variant="secondary" className="w-fit">
                {formatCountPl(items.length, {
                    one: 'pojęcie',
                    few: 'pojęcia',
                    many: 'pojęć',
                })}
            </Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
                <FormalityGlossaryCard key={item.slug} item={item} />
            ))}
        </div>
    </section>
);
