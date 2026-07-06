import Link from 'next/link';

import { ArrowRight, ClipboardList } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface TheoryExamHeroCardProps {
    href: string;
    description: string;
    canStart: boolean;
    className?: string;
}

export const TheoryExamHeroCard = ({
    href,
    description,
    canStart,
    className,
}: TheoryExamHeroCardProps) => (
    <Card
        variant="summary"
        className={cn('flex flex-col gap-5 p-5 sm:p-6', className)}
    >
        <div className="flex items-start gap-4">
            <div className="bg-primary text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-xl shadow-sm">
                <ClipboardList className="size-6 shrink-0" aria-hidden="true" />
            </div>

            <div className="space-y-1">
                <h2 className="font-archivo text-lg font-bold tracking-tight">
                    Egzamin próbny
                </h2>
                <p className="text-muted-foreground text-sm">{description}</p>
            </div>
        </div>

        <div className="mt-auto">
            {canStart ? (
                <Button asChild className="w-full sm:w-auto">
                    <Link href={href}>
                        Rozpocznij egzamin
                        <ArrowRight
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </Link>
                </Button>
            ) : (
                <Button disabled className="w-full sm:w-auto">
                    Limit na dziś wykorzystany
                </Button>
            )}
        </div>
    </Card>
);
