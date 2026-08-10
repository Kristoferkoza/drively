'use client';

import { RefreshCcw, TriangleAlert } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';

interface RouteErrorProps {
    error: Error & { digest?: string };
    reset: () => void;
    title?: string;
    description?: string;
}

/**
 * Shared error-boundary UI for App Router `error.tsx` files. Renders inside the
 * surrounding layout (so the shell/navigation stays visible) and offers a retry,
 * instead of letting a failed data fetch fall through to the root error page.
 */
export const RouteError = ({
    error,
    reset,
    title = 'Nie udało się załadować tej sekcji',
    description = 'Coś poszło nie tak podczas pobierania danych. Spróbuj ponownie - jeśli problem się powtarza, odśwież stronę lub wróć później.',
}: RouteErrorProps) => (
    <EmptyState
        icon={TriangleAlert}
        title={title}
        description={
            <>
                {description}
                {error.digest && (
                    <span className="mt-2 block text-xs">
                        Identyfikator błędu:{' '}
                        <code className="font-bold">{error.digest}</code>
                    </span>
                )}
            </>
        }
        action={
            <Button
                type="button"
                icon={RefreshCcw}
                iconPosition="end"
                iconClassName="size-5 shrink-0"
                onClick={reset}
            >
                Spróbuj ponownie
            </Button>
        }
    />
);
