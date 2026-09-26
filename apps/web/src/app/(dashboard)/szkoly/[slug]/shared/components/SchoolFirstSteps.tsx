import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { RecordRow } from '@/components/RecordRow';
import { Button } from '@/components/ui/button';

import type { getFirstSteps } from '../lib/first-steps';

export const SchoolFirstSteps = ({
    steps,
}: {
    steps: ReturnType<typeof getFirstSteps>;
}) => (
    <DetailSectionCard
        header={
            <div className="space-y-1">
                <DetailSectionTitle>Pierwsze kroki</DetailSectionTitle>
                <p className="text-muted-foreground text-sm">
                    Szkoła nie ma jeszcze kursantów, więc zamiast liczników
                    pokazujemy, od czego zacząć. Każdy krok zniknie, gdy go
                    wykonasz.
                </p>
            </div>
        }
    >
        <ol className="space-y-2">
            {steps.map((step) => (
                <RecordRow key={step.key} as="li">
                    <div className="min-w-0 space-y-0.5">
                        <p className="font-bold">{step.title}</p>
                        <p className="text-muted-foreground">
                            {step.description}
                        </p>
                    </div>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        icon={ArrowRight}
                        iconPosition="end"
                    >
                        <Link href={step.href}>{step.actionLabel}</Link>
                    </Button>
                </RecordRow>
            ))}
        </ol>
    </DetailSectionCard>
);
