import { SearchX } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

export const EmptyState = ({
    title,
    description,
    buttonText,
    onButtonClick,
    className,
}: {
    title: string;
    description?: string;
    buttonText?: string;
    onButtonClick?: () => void;
    className?: string;
}) => {
    const showButton = !!buttonText && !!onButtonClick;

    return (
        <div
            className={cn(
                'bg-background flex w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border px-6 py-10 text-center',
                className,
            )}
        >
            <div className="bg-muted flex size-20 items-center justify-center rounded-2xl">
                <SearchX className="size-8 shrink-0" aria-hidden="true" />
            </div>

            <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold">{title}</h2>

                {description && (
                    <p className="text-muted-foreground max-w-prose text-sm text-balance">
                        {description}
                    </p>
                )}
            </div>

            {showButton && (
                <Button className="mt-2" onClick={onButtonClick}>
                    {buttonText}
                </Button>
            )}
        </div>
    );
};
