import { Loader2Icon } from 'lucide-react';

import { cn } from '@/lib/cn';

const Spinner = ({ className, ...props }: React.ComponentProps<'svg'>) => {
    return (
        <Loader2Icon
            role="status"
            aria-label="Ładowanie"
            className={cn('size-4 shrink-0 animate-spin', className)}
            {...props}
        />
    );
};

export { Spinner };
