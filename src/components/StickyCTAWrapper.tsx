import { cn } from '@/lib/cn';

export const StickyCTAWrapper = ({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) => (
    <div
        className={cn(
            'bg-background/80 z-20 sticky bottom-18 -mx-4 border-t px-4 py-4 backdrop-blur sm:bottom-0',
            className,
        )}
    >
        {children}
    </div>
);
