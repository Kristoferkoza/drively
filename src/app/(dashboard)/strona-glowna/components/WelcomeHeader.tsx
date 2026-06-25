import { Sparkles } from 'lucide-react';

import { IconText } from '@/components/IconText';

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
            <h1 className="font-archivo text-2xl font-bold tracking-tight md:text-3xl">
                Cześć, {userName}
            </h1>

            <p className="mt-1 text-lg text-gray-600">
                Gotowy na kolejną jazdę?
            </p>

            <IconText
                as="span"
                icon={Sparkles}
                iconClassName="text-blue-600"
                size="sm"
                className="mt-3 inline-flex max-w-full rounded-full border border-blue-600/10 bg-blue-600/10 px-3 py-1.5 text-blue-600"
                textClassName="font-bold wrap-break-word"
                childrenAsText
            >
                {progressSummary}
            </IconText>
        </div>
    );
};
