'use client';

import { Moon, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTheme } from 'next-themes';

import { useIsClient } from '@/hooks/use-is-client';
import { cn } from '@/lib/cn';

interface ThemeToggleProps {
    className?: string;
    /** Icon-only square button for navbars / auth headers. */
    compact?: boolean;
}

const ThemeGlyph = ({
    icon: Icon,
    className,
}: {
    icon: LucideIcon;
    className?: string;
}) => <Icon className={cn('size-5 shrink-0', className)} aria-hidden="true" />;

/**
 * A two-way switch: light or dark, nothing else.
 *
 * "Follow the system" used to be a third step in a cycle. It is not a thing to
 * choose, it is where everyone starts: `ThemeProvider` keeps
 * `defaultTheme="system"`, so a first visit already matches the operating
 * system. By the time someone reaches for this button they have decided the
 * system is wrong for this screen, and a control that then offers to go back to
 * it makes the reader work out which of three states they are in.
 *
 * The switch reads `resolvedTheme`, not `theme`: before the first click `theme`
 * is the string "system", which says nothing about what is actually on screen.
 */
export const ThemeToggle = ({
    className,
    compact = false,
}: ThemeToggleProps) => {
    const { resolvedTheme, setTheme } = useTheme();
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

    const isDark = resolvedTheme === 'dark';
    const label = isDark ? 'Tryb ciemny' : 'Tryb jasny';
    const actionLabel = isDark
        ? 'Tryb ciemny. Kliknij, aby włączyć tryb jasny'
        : 'Tryb jasny. Kliknij, aby włączyć tryb ciemny';
    const toggle = () => setTheme(isDark ? 'light' : 'dark');

    if (compact) {
        return (
            <button
                type="button"
                onClick={toggle}
                className={cn(
                    'text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:focus-ring inline-flex size-11 items-center justify-center rounded-md transition-colors',
                    className,
                )}
                aria-label={actionLabel}
                title={actionLabel}
            >
                <ThemeGlyph icon={isDark ? Moon : Sun} />
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggle}
            className={cn(
                'text-foreground hover:bg-muted focus-visible:focus-ring flex w-full items-center gap-3 rounded-md px-4 py-3 font-normal transition-colors',
                className,
            )}
            aria-label={actionLabel}
            title={actionLabel}
        >
            <ThemeGlyph
                icon={isDark ? Moon : Sun}
                className="text-muted-foreground"
            />
            <span className="flex-1 text-left text-sm">{label}</span>
        </button>
    );
};
