import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

// The heading scale from DESIGN.md: one family, three sizes, plus the
// uppercase label SectionHeader renders. Print documents keep their own tags.
const headingVariants = cva('font-heading', {
    variants: {
        size: {
            lg: 'text-foreground text-2xl font-bold tracking-tight',
            md: 'text-foreground text-lg font-bold tracking-tight',
            sm: 'text-foreground text-sm font-bold tracking-tight',
            label: 'text-label text-muted-foreground uppercase',
        },
    },
    defaultVariants: {
        size: 'md',
    },
});

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

type HeadingProps = Omit<React.ComponentProps<'h1'>, 'className'> &
    VariantProps<typeof headingVariants> & {
        level: HeadingLevel;
        className?: string;
    };

const defaultSize = (level: HeadingLevel) =>
    level === 1 ? 'lg' : level === 2 ? 'md' : 'sm';

export const Heading = ({ level, size, className, ...props }: HeadingProps) => {
    const Tag = `h${level}` as const;
    return (
        <Tag
            className={cn(
                headingVariants({ size: size ?? defaultSize(level) }),
                className,
            )}
            {...props}
        />
    );
};
