'use client';

import { useEffect, useState } from 'react';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import { cn } from '@/lib/cn';

export function ThemeToggle({ className }: { className?: string }) {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) {
        return (
            <div className={cn('h-11 w-full', className)} aria-hidden="true" />
        );
    }

    const isDark = theme === 'dark';

    return (
        <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className={cn(
                'flex w-full items-center gap-3 rounded-md px-4 py-3 font-bold transition-all duration-200',
                'text-gray-400 hover:bg-white/5 hover:text-gray-200',
                'focus-visible:ring-2 focus-visible:ring-blue-600/50 focus-visible:outline-none',
                className,
            )}
            aria-label={
                isDark ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'
            }
            title={isDark ? 'Tryb jasny' : 'Tryb ciemny'}
        >
            {isDark ? (
                <Sun className="size-5 shrink-0" aria-hidden="true" />
            ) : (
                <Moon className="size-5 shrink-0" aria-hidden="true" />
            )}
            <span className="flex-1 text-left text-sm">
                {isDark ? 'Tryb jasny' : 'Tryb ciemny'}
            </span>
        </button>
    );
}
