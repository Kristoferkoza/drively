'use client';

import type { ReactNode } from 'react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';

import type { TheoryQuestionMedia as TheoryQuestionMediaData } from '../lib/media';
import { TheoryQuestionMedia } from './TheoryQuestionMedia';

interface TheoryQuestionCardProps {
    badges: ReactNode;
    title: string;
    description: ReactNode;
    children: ReactNode;
    media?: TheoryQuestionMediaData | null;
}

export const TheoryQuestionCard = ({
    badges,
    title,
    description,
    children,
    media,
}: TheoryQuestionCardProps) => {
    const hasMedia = Boolean(media);

    return (
        <Card className="overflow-hidden">
            <CardHeader className="gap-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                    {badges}
                </div>

                <div className="space-y-2">
                    <CardTitle className="text-xl leading-tight font-bold">
                        {title}
                    </CardTitle>
                    <CardDescription>{description}</CardDescription>
                </div>
            </CardHeader>

            <CardContent
                className={cn(
                    'grid gap-5 p-4 pt-0 sm:p-5 sm:pt-0',
                    hasMedia
                        ? 'xl:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)] xl:gap-6'
                        : 'w-full',
                )}
            >
                {media && (
                    // One question fills the screen, so Next reported this
                    // picture as an LCP image being loaded lazily.
                    <TheoryQuestionMedia
                        media={media}
                        className="lg:self-center"
                        priority
                    />
                )}

                <div className={cn('space-y-5', hasMedia && 'xl:self-center')}>
                    {children}
                </div>
            </CardContent>
        </Card>
    );
};
