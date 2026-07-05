'use client';

import Link from 'next/link';

import { ArrowRight, ClipboardList } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface TheoryExamHeroCardProps {
    href: string;
    canStart: boolean;
    className?: string;
}

export const TheoryExamHeroCard = ({
    href,
    canStart,
    className,
}: TheoryExamHeroCardProps) => {
    const t = useTranslations('theory.examHero');

    return (
        <Card
            variant="summary"
            className={cn('flex flex-col gap-5 p-5 sm:p-6', className)}
        >
            <div className="flex items-start gap-4">
                <div className="bg-primary text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-xl shadow-sm">
                    <ClipboardList
                        className="size-6 shrink-0"
                        aria-hidden="true"
                    />
                </div>

                <div className="space-y-1">
                    <h2 className="font-archivo text-lg font-bold tracking-tight">
                        {t('title')}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {canStart
                            ? t('description')
                            : t('descriptionLimitReached')}
                    </p>
                </div>
            </div>

            <div className="mt-auto">
                {canStart ? (
                    <Button asChild className="w-full sm:w-auto">
                        <Link href={href}>
                            {t('start')}
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                ) : (
                    <Button disabled className="w-full sm:w-auto">
                        {t('limitReached')}
                    </Button>
                )}
            </div>
        </Card>
    );
};
