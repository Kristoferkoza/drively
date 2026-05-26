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
    <Card>
        <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center gap-2">{badges}</div>

            <div className="space-y-1">
                <CardTitle className="leading-snug">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </div>
        </CardHeader>

        <CardContent className="space-y-4">{children}</CardContent>
    </Card>
);
