import { Building2, Calendar, ChevronRight, TrendingUp } from 'lucide-react';

import { cn } from '@/lib/cn';

interface QuickAction {
    icon: React.ElementType;
    label: string;
    description: string;
    href: string;
}

const actions: QuickAction[] = [
    {
        icon: TrendingUp,
        label: 'Zobacz postępy',
        description: 'Szczegółowe statystyki',
        href: '/progress',
    },
    {
        icon: Building2,
        label: 'Szkoła jazdy',
        description: 'Informacje o szkole',
        href: '/school',
    },
    {
        icon: Calendar,
        label: 'Moje jazdy',
        description: 'Historia i harmonogram',
        href: '/drives',
    },
];

export const QuickActions = () => {
    return (
        <div className="animate-fade-up animation-delay-300">
            <h2 className="mb-3 text-sm font-semibold tracking-wide text-gray-600 uppercase">
                Szybkie akcje
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {actions.map((action, index) => (
                    <button
                        key={action.label}
                        className={cn(
                            'group w-full text-left',
                            'flex items-center gap-3 rounded-xl bg-white p-4',
                            'shadow-card border border-gray-200',
                            'hover:shadow-card-hover transition-all duration-200 hover:border-blue-600/20',
                        )}
                        style={{ animationDelay: `${300 + index * 50}ms` }}
                    >
                        <div className="rounded-xl bg-blue-600/10 p-2.5 transition-all duration-200 group-hover:scale-105 group-hover:bg-blue-600">
                            <action.icon className="size-5 text-blue-600 transition-colors group-hover:text-white" />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-gray-900">
                                {action.label}
                            </p>
                            <p className="truncate text-xs text-gray-600">
                                {action.description}
                            </p>
                        </div>

                        <ChevronRight className="size-4 text-gray-600 transition-all group-hover:translate-x-0.5 group-hover:text-blue-600" />
                    </button>
                ))}
            </div>
        </div>
    );
}
