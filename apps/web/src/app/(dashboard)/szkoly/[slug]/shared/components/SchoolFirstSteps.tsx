import Link from 'next/link';

import { ArrowRight, CircleCheck } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { RecordRow } from '@/components/RecordRow';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import { calculatePercent } from '@/lib/formatters/number';

import type { getFirstSteps } from '../lib/first-steps';

export const SchoolFirstSteps = ({
    steps,
}: {
    steps: ReturnType<typeof getFirstSteps>;
}) => {
    const doneCount = steps.filter((step) => step.done).length;

    return (
        <DetailSectionCard
            header={
                <div className="space-y-2">
                    <DetailSectionTitle>Uruchom szkołę</DetailSectionTitle>
                    <p className="text-muted-foreground text-sm">
                        Szkoła nie ma jeszcze kursantów, więc zamiast liczników
                        pokazujemy, co zostało do pierwszej jazdy. Karta
                        zniknie, gdy zapiszesz pierwszego kursanta.
                    </p>
                    <p className="text-sm font-bold">
                        Zrobione {doneCount} z {steps.length}
                    </p>
                    <Progress
                        value={calculatePercent(doneCount, steps.length)}
                        aria-label={`Uruchomienie szkoły: ${doneCount} z ${steps.length} kroków`}
                    />
                </div>
            }
        >
            <ol className="space-y-2">
                {steps.map((step) => (
                    <RecordRow key={step.key} as="li">
                        <div className="min-w-0 space-y-0.5">
                            <p className="font-bold">
                                {step.done && (
                                    <CircleCheck
                                        className="text-success-text mr-1.5 inline size-4 align-[-2px]"
                                        aria-hidden="true"
                                    />
                                )}
                                {step.title}
                                {step.done && (
                                    <span className="sr-only"> (zrobione)</span>
                                )}
                            </p>
                            {!step.done && (
                                <p className="text-muted-foreground">
                                    {step.description}
                                </p>
                            )}
                        </div>
                        {!step.done && (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                icon={ArrowRight}
                                iconPosition="end"
                            >
                                <Link href={step.href}>{step.actionLabel}</Link>
                            </Button>
                        )}
                    </RecordRow>
                ))}
            </ol>
        </DetailSectionCard>
    );
};
