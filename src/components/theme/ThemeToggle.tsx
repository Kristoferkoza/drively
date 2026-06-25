'use client';

import { useEffect, useState } from 'react';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import { cn } from '@/lib/cn';

interface ThemeToggleProps {
    className?: string;
    /** Icon-only square button for navbars / auth headers. */
    compact?: boolean;
}

export function ThemeToggle({ className, compact = false }: ThemeToggleProps) {
    // resolvedTheme reflects the real applied theme even when theme === 'system'
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Avoid hydration mismatch — reserve the same footprint until mounted
    if (!mounted) {
        return (
            <div
                className={cn(compact ? 'size-11' : 'h-11 w-full', className)}
                aria-hidden="true"
            />
        );
    }

    const isDark = resolvedTheme === 'dark';
    const label = isDark ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny';
    const shortLabel = isDark ? 'Tryb jasny' : 'Tryb ciemny';
    const Icon = isDark ? Sun : Moon;

    if (compact) {
        return (
            <button
                type="button"
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                className={cn(
                    'text-muted-foreground hover:text-foreground hover:bg-muted focus-ring inline-flex size-11 items-center justify-center rounded-md transition-colors',
                    className,
                )}
                aria-label={label}
                title={shortLabel}
            >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className={cn(
                'flex w-full items-center gap-3 rounded-md px-4 py-3 font-bold transition-all duration-200',
                'text-muted-foreground hover:text-foreground hover:bg-muted',
                'focus-visible:ring-2 focus-visible:ring-blue-600/50 focus-visible:outline-none',
                className,
            )}
            aria-label={label}
            title={shortLabel}
        >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-left text-sm">{shortLabel}</span>
        </button>
    );
}
