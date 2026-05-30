import { Sparkles } from 'lucide-react';

interface WelcomeHeaderProps {
    userName: string;
    progressSummary: string;
}

export const WelcomeHeader = ({
    userName,
    progressSummary,
}: WelcomeHeaderProps) => {
    return (
        <div className="animate-fade-up">
            <h1 className="text-2xl font-bold md:text-3xl">
                Cześć, {userName} 👋
            </h1>

            <p className="mt-1 text-lg text-gray-600">
                Gotowy na kolejną jazdę?
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-blue-600/10 bg-blue-600/10 px-3 py-1.5">
                <Sparkles
                    className="size-4 shrink-0 text-blue-600"
                    aria-hidden="true"
                />
                <span className="text-sm font-bold text-blue-600">
                    {progressSummary}
                </span>
            </div>
        </div>
    );
};
