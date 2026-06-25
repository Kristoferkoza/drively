import { Milestone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SectionEyebrow } from '@/components/brand';

interface WelcomeHeaderProps {
    userName: string;
    progressSummary: string;
}

export const WelcomeHeader = ({
    userName,
    progressSummary,
}: WelcomeHeaderProps) => {
    return (
        <div className="min-w-0">
            <SectionEyebrow>Twój postęp</SectionEyebrow>

            <h1 className="font-archivo mt-3 text-2xl font-bold tracking-tight text-balance md:text-3xl">
                Cześć, {userName}
            </h1>

            <p className="text-muted-foreground mt-1 text-lg">
                Gotowy na kolejną jazdę?
            </p>

            <IconText
                as="span"
                icon={Milestone}
                iconClassName="text-info-text"
                size="sm"
                className="mt-4 inline-flex max-w-full rounded-full border border-blue-600/15 bg-blue-600/10 px-3 py-1.5"
                textClassName="font-bold wrap-break-word text-foreground"
                childrenAsText
            >
                {progressSummary}
            </IconText>
        </div>
    );
};
