'use client';

import type { ReactNode } from 'react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

interface TheoryQuestionCardProps {
    badges: ReactNode;
    title: string;
    description: ReactNode;
    children: ReactNode;
}

export const TheoryQuestionCard = ({
    badges,
    title,
    description,
    children,
}: TheoryQuestionCardProps) => (
    <Card className="overflow-hidden rounded-lg shadow-sm">
        <CardHeader className="gap-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">{badges}</div>

            <div className="space-y-2">
                <CardTitle className="text-xl leading-tight font-bold">
                    {title}
                </CardTitle>
                <CardDescription>{description}</CardDescription>
            </div>
        </CardHeader>

        <CardContent className="space-y-5 p-4 pt-0 sm:p-5 sm:pt-0">
            {children}
        </CardContent>
    </Card>
);
