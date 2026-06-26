import { Spinner } from '@/components/ui/spinner';

interface RouteLoadingProps {
    label?: string;
}

/**
 * Shared App Router `loading.tsx` fallback. Keeps the surrounding layout visible
 * and shows a centred spinner while a server component streams its data, so
 * navigations have visible feedback instead of a frozen page.
 */
export const RouteLoading = ({ label = 'Ładowanie…' }: RouteLoadingProps) => (
    <div className="flex min-h-[50vh] w-full items-center justify-center">
        <span className="text-muted-foreground inline-flex items-center gap-2 text-sm">
            <Spinner className="size-5" />
            {label}
        </span>
    </div>
);
