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
                hoverBorderClassName: 'hover:border-primary',
                iconWrapperClassName: 'bg-primary/10 group-hover:bg-primary/15',
                iconClassName: 'text-primary-text',
            };
        case 'secondary':
            return {
                hoverBorderClassName: 'hover:border-secondary',
                iconWrapperClassName:
                    'bg-secondary/10 group-hover:bg-secondary/15',
                iconClassName: 'text-secondary',
            };
        case 'destructive':
            return {
                hoverBorderClassName: 'hover:border-destructive',
                iconWrapperClassName:
                    'bg-destructive/10 group-hover:bg-destructive/15',
                iconClassName: 'text-destructive',
            };
        case 'success':
            return {
                hoverBorderClassName: 'hover:border-green-600/60',
                iconWrapperClassName:
                    'bg-green-600/10 group-hover:bg-green-600/15',
                iconClassName: 'text-success-text',
            };
    }
};
