import Link from 'next/link';

import { ChevronRight } from 'lucide-react';

import { SectionHeader } from '@/components/SectionHeader';

import { cn } from '@/lib/cn';

import type { HomeQuickAction } from '../lib/dashboard';

interface QuickActionsProps {
    actions: HomeQuickAction[];
}

export const QuickActions = ({ actions }: QuickActionsProps) => {
    if (actions.length === 0) return null;

    return (
        <div className="space-y-3">
            <SectionHeader label="Szybkie akcje" />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {actions.map(({ icon: Icon, label, description, href }) => (
                    <Link
                        key={label}
                        href={href}
                        className={cn(
                            'group w-full text-left',
                            'bg-card flex items-center gap-3 rounded-xl p-4',
                            'shadow-card border-border border',
                            'hover:shadow-card-hover focus-ring transition-all duration-200 hover:border-blue-600',
                        )}
                    >
                        <div className="rounded-xl bg-blue-600/10 p-2 transition-all duration-200 group-hover:scale-105 group-hover:bg-blue-600">
                            <Icon
                                className="text-info-text size-5 shrink-0 transition-colors group-hover:text-white"
                                aria-hidden="true"
                            />
                        </div>

                        <div className="min-w-0 flex-1 text-xs">
                            <b>{label}</b>
                            <p className="text-muted-foreground wrap-break-word">
                                {description}
                            </p>
                        </div>

                        <ChevronRight
                            className="text-muted-foreground group-hover:text-info-text size-4 shrink-0 transition-all group-hover:translate-x-0.5"
                            aria-hidden="true"
                        />
                    </Link>
                ))}
            </div>
        </div>
    );
};
