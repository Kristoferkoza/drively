import { Check } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import { CATEGORY_OPTIONS } from '../lib/constants';

interface CategoryPickerProps {
    value: string[];
    error?: string;
    onToggle: (value: string) => void;
}

export const CategoryPicker = ({
    value,
    error,
    onToggle,
}: CategoryPickerProps) => (
    <section className="space-y-3" aria-label="Kategorie instruktora">
        <Label>Kategorie prawa jazdy, które prowadzisz</Label>

        <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((category) => {
                const active = value.includes(category.value);

                return (
                    <button
                        key={category.value}
                        type="button"
                        onClick={() => onToggle(category.value)}
                        aria-pressed={active}
                        className={
                            'focus-ring rounded-md transition outline-none'
                        }
                    >
                        <Badge
                            showIcon={false}
                            variant="default"
                            className={cn(
                                'focus-ring inline-flex items-center gap-1 rounded-md border px-3 py-1.5',
                                'text-sm font-bold transition-colors select-none',
                                active
                                    ? 'border-primary has-[svg]:pl-3 bg-primary hover:bg-primary-hover text-primary-foreground shadow-sm'
                                    : 'border-border text-foreground hover:bg-accent',
                            )}
                        >
                            <span className="flex items-center gap-2">
                                {category.label}
                                {active && (
                                    <Check
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                            </span>
                        </Badge>
                    </button>
                );
            })}
        </div>

        {error && <p className="text-destructive text-xs">{error}</p>}
    </section>
);
