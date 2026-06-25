import { cn } from '@/lib/cn';

interface SectionEyebrowProps {
    children: React.ReactNode;
    /** Use on dark "ink" sections. */
    onInk?: boolean;
    className?: string;
}

/**
 * Section label with a dashed "lane marking" lead-in — the structural device
 * that ties every section back to the road.
 */
export const SectionEyebrow = ({
    children,
    onInk = false,
    className,
}: SectionEyebrowProps) => (
    <span
        className={cn(
            'font-archivo inline-flex items-center gap-3 text-xs font-bold tracking-[0.22em] uppercase',
            onInk ? 'text-blue-100' : 'text-info-text',
            className,
        )}
    >
        <span
            aria-hidden="true"
            className={cn(
                'w-7 border-t-2 border-dashed',
                onInk ? 'border-blue-100/50' : 'border-blue-600/45',
            )}
        />
        {children}
    </span>
);
