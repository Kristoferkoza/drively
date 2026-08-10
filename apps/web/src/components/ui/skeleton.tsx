import { cn } from '@/lib/cn';

/**
 * A placeholder in the shape of the thing that is coming.
 *
 * The panel had one loading screen for every route, a full-page illustration that
 * resembled no page, so each navigation showed it and then replaced it with a
 * different layout. `DESIGN.md` already asks for the opposite ("loading bez
 * skakania layoutu"); this is the piece that was missing.
 *
 * Deliberately `aria-hidden`. A pulse is not information, and a screen reader
 * hearing "loading, loading, loading" once per grey block is worse than silence.
 * The text belongs on the wrapper, which is what `PanelLoading` is for, so the
 * rule that a loading state is named by text and not by movement still holds
 * (`DESIGN.md` §5). Under `prefers-reduced-motion` the global rule in
 * `globals.css` stops the pulse and the block simply sits there, which is why the
 * text is not optional.
 */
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

/**
 * The wrapper every loading screen uses: the shape, plus the sentence.
 *
 * `role="status"` with `aria-live="polite"` announces the wait once, and the
 * visually hidden label is what a screen reader reads instead of the blocks.
 */
export const PanelLoading = ({
    label,
    className,
    children,
}: {
    /** Named after what is coming, e.g. "Wczytuję listę kursantów". */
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

/**
 * The module chrome: a title, a line of description and a strip of tabs.
 *
 * Eight of the ten panel modules draw that chrome inside the page rather than in
 * a layout, so it disappears while the page loads. Reserving its height here is
 * most of what stops the jump.
 */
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

/** Rows of a table or a list, at the height the real rows occupy. */
export const SkeletonRows = ({ rows = 8 }: { rows?: number }) => (
    <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        {Array.from({ length: rows }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
        ))}
    </div>
);

/** A grid of cards, for the modules that show tiles rather than a table. */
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
