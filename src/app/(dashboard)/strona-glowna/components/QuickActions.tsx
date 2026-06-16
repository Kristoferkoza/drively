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
                            'flex items-center gap-3 rounded-xl bg-white p-4',
                            'shadow-card border border-gray-200',
                            'hover:shadow-card-hover transition-all duration-200 hover:border-blue-600',
                        )}
                    >
                        <div className="rounded-xl bg-blue-600/10 p-2 transition-all duration-200 group-hover:scale-105 group-hover:bg-blue-600">
                            <Icon
                                className="size-5 shrink-0 text-blue-600 transition-colors group-hover:text-white"
                                aria-hidden="true"
                            />
                        </div>

                        <div className="min-w-0 flex-1 text-xs">
                            <b>{label}</b>
                            <p className="wrap-break-word text-gray-600">
                                {description}
                            </p>
                        </div>

                        <ChevronRight
                            className="size-4 shrink-0 text-gray-600 transition-all group-hover:translate-x-0.5 group-hover:text-blue-600"
                            aria-hidden="true"
                        />
                    </Link>
                ))}
            </div>
        </div>
    );
};
