'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTheme } from 'next-themes';

import { useIsClient } from '@/hooks/use-is-client';
import { cn } from '@/lib/cn';

interface ThemeToggleProps {
    className?: string;
    /** Icon-only square button for navbars / auth headers. */
    compact?: boolean;
}

// The control cycles instead of flipping, so the system setting stays
// reachable. A binary switch let the user leave "follow the system" once and
// never get back to it without clearing site data.
const THEME_CYCLE = [
    { value: 'system', label: 'Motyw systemowy', icon: Monitor },
    { value: 'light', label: 'Tryb jasny', icon: Sun },
    { value: 'dark', label: 'Tryb ciemny', icon: Moon },
] as const;

const DEFAULT_THEME_STEP = THEME_CYCLE[0];

const ThemeGlyph = ({
    icon: Icon,
    className,
}: {
    icon: LucideIcon;
    className?: string;
}) => <Icon className={cn('size-5 shrink-0', className)} aria-hidden="true" />;

export const ThemeToggle = ({
    className,
    compact = false,
}: ThemeToggleProps) => {
    const { theme, setTheme } = useTheme();
    const isClient = useIsClient();

    // Avoid hydration mismatch - reserve the same footprint until hydrated.
    if (!isClient) {
        return (
            <div
                className={cn(compact ? 'size-11' : 'h-11 w-full', className)}
                aria-hidden="true"
            />
        );
    }

    const current =
        THEME_CYCLE.find((step) => step.value === theme) ?? DEFAULT_THEME_STEP;
    const next =
        THEME_CYCLE.at(
            (THEME_CYCLE.indexOf(current) + 1) % THEME_CYCLE.length,
        ) ?? DEFAULT_THEME_STEP;

    const label = `${current.label}. Kliknij, aby przełączyć na: ${next.label.toLowerCase()}`;

    if (compact) {
        return (
            <button
                type="button"
                onClick={() => setTheme(next.value)}
                className={cn(
                    'text-muted-foreground hover:text-foreground hover:bg-muted focus-ring inline-flex size-11 items-center justify-center rounded-md transition-colors',
                    className,
                )}
                aria-label={label}
                title={current.label}
            >
                <ThemeGlyph icon={current.icon} />
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={() => setTheme(next.value)}
            className={cn(
                'text-foreground hover:bg-muted focus-ring flex w-full items-center gap-3 rounded-md px-4 py-3 font-normal transition-colors',
                className,
            )}
            aria-label={label}
            title={label}
        >
            <span className="invisible size-2.5 shrink-0" aria-hidden="true" />
            <ThemeGlyph icon={current.icon} className="text-muted-foreground" />
            <span className="flex-1 text-left text-sm">{current.label}</span>
        </button>
    );
};
