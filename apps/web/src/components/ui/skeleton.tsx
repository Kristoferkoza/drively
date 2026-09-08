import { cn } from '@/lib/cn';

// A placeholder in the shape of what is coming, and `aria-hidden` on purpose:
// a screen reader hearing "loading" once per grey block is worse than silence.
// The sentence belongs on `PanelLoading`, and it is not optional, because
// reduced motion stops the pulse and leaves a block that just sits there.
export const Skeleton = ({
    className,
    ...props
}: React.ComponentProps<'div'>) => (
    <div
        data-slot="skeleton"
        aria-hidden="true"
        className={cn('bg-muted animate-pulse rounded-md', className)}
        {...props}
    />
);

// The wrapper every loading screen uses: `role="status"` announces the wait
// once, and the hidden label is what is read instead of the blocks.
export const PanelLoading = ({
    label,
    className,
    children,
}: {
    label: string;
    className?: string;
    children: React.ReactNode;
}) => (
    <div
        role="status"
        aria-live="polite"
        data-slot="panel-loading"
        className={cn('space-y-6', className)}
    >
        <span className="sr-only">{label}</span>
        {children}
    </div>
);

// Eight of the ten panel modules draw their title and tabs inside the page
// rather than in a layout, so reserving that height is what stops the jump.
export const SkeletonModuleHeader = ({ tabs = 5 }: { tabs?: number }) => (
    <div className="space-y-4">
        <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-2 overflow-hidden border-b pb-3">
            {Array.from({ length: tabs }, (_, index) => (
                <Skeleton key={index} className="h-8 w-28 shrink-0" />
            ))}
        </div>
    </div>
);

// At the height the real rows occupy.
export const SkeletonRows = ({ rows = 8 }: { rows?: number }) => (
    <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        {Array.from({ length: rows }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
        ))}
    </div>
);

export const SkeletonCards = ({
    cards = 4,
    className,
}: {
    cards?: number;
    className?: string;
}) => (
    <div className={cn('grid gap-4 sm:grid-cols-2', className)}>
        {Array.from({ length: cards }, (_, index) => (
            <Skeleton key={index} className="h-32 w-full" />
        ))}
    </div>
);
