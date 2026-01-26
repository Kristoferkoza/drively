import Link from 'next/link';

import { SearchX } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

type BaseProps = {
    title: string;
    description?: string;
    buttonText: string;
    className?: string;
};

type ClickActionProps = {
    onButtonClick: () => void;
    buttonHref?: never;
};

type LinkActionProps = {
    buttonHref: string;
    onButtonClick?: never;
};

type EmptyStateProps = BaseProps & (ClickActionProps | LinkActionProps);

export const EmptyState = ({
    title,
    description,
    buttonText,
    className,
    buttonHref,
    onButtonClick,
}: EmptyStateProps) => {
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

            <div className="mb-2 space-y-2">
                <h2 className="text-2xl font-bold">{title}</h2>

                {description && (
                    <p className="text-muted-foreground max-w-prose text-sm text-balance">
                        {description}
                    </p>
                )}
            </div>

            {onButtonClick ? (
                <Button onClick={onButtonClick}>{buttonText}</Button>
            ) : (
                <Button asChild>
                    <Link href={buttonHref}>{buttonText}</Link>
                </Button>
            )}
        </div>
    );
};
