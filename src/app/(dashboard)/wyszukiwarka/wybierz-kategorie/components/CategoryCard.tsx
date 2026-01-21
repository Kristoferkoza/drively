import { Bike, Bus, Car, Truck } from 'lucide-react';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

interface CategoryCardProps {
    name: string;
    description: string;
    icon: string;
    minAge: number;
    isSelected?: boolean;
    onClick: () => void;
}

const iconMap: Record<string, React.ElementType> = {
    Car,
    Bike,
    Truck,
    Bus,
    Caravan: Car,
};

export const CategoryCard = ({
    name,
    description,
    icon,
    minAge,
    isSelected,
    onClick,
}: CategoryCardProps) => {
    const Icon = safeGet(iconMap, icon) || Car;

    return (
        <button
            onClick={onClick}
            className={cn(
                'w-full rounded-2xl border-2 p-4 text-left transition-all duration-200',
                'hover:border-primary hover:shadow-md',
                'focus-ring',
                isSelected
                    ? 'border-primary bg-primary/5 shadow-md'
                    : 'border-border bg-card',
            )}
        >
            <div className="flex items-center gap-4">
                <div
                    className={cn(
                        'flex h-12 w-12 items-center justify-center rounded-xl',
                        isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                    )}
                >
                    <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <span className="text-foreground text-lg font-semibold">
                            {name}
                        </span>
                        <span className="text-muted-foreground bg-muted rounded-full px-2 py-0.5 text-xs">
                            od {minAge} lat
                        </span>
                    </div>
                    <p className="text-muted-foreground truncate text-sm">
                        {description}
                    </p>
                </div>
            </div>
        </button>
    );
};
