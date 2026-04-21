import type { AccentVariants } from './types';

export const getAccentClasses = (
    accent: AccentVariants,
): {
    hoverBorderClassName: string;
    iconWrapperClassName: string;
    iconClassName: string;
} => {
    switch (accent) {
        case 'primary':
            return {
                hoverBorderClassName: 'hover:border-primary/40',
                iconWrapperClassName: 'bg-primary/10 group-hover:bg-primary/15',
                iconClassName: 'text-primary',
            };
        case 'secondary':
            return {
                hoverBorderClassName: 'hover:border-secondary/40',
                iconWrapperClassName:
                    'bg-secondary/10 group-hover:bg-secondary/15',
                iconClassName: 'text-secondary',
            };
        case 'destructive':
            return {
                hoverBorderClassName: 'hover:border-destructive/40',
                iconWrapperClassName:
                    'bg-destructive/10 group-hover:bg-destructive/15',
                iconClassName: 'text-destructive',
            };
    }
};
