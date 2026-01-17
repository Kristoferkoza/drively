import { Check } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

const CATEGORY_OPTIONS = [
    { value: 'AM', label: 'AM' },
    { value: 'A1', label: 'A1' },
    { value: 'A2', label: 'A2' },
    { value: 'A', label: 'A' },
    { value: 'B1', label: 'B1' },
    { value: 'B', label: 'B' },
    { value: 'C1', label: 'C1' },
    { value: 'C', label: 'C' },
    { value: 'D1', label: 'D1' },
    { value: 'D', label: 'D' },
    { value: 'BE', label: 'B+E' },
    { value: 'CE', label: 'C+E' },
    { value: 'DE', label: 'D+E' },
    { value: 'T', label: 'T' },
] as const;

interface CategoryPickerProps {
    value: string[];
    error?: string;
    onToggle: (value: string) => void;
};

export const CategoryPicker = ({ value, error, onToggle }: CategoryPickerProps) => {
    return (
        <section className="space-y-3" aria-label="Kategorie instruktora">
            <Label>Kategorie prawa jazdy, które prowadzisz</Label>

            <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((cat) => {
                    const active = value.includes(cat.value);

                    return (
                        <button
                            key={cat.value}
                            type="button"
                            onClick={() => onToggle(cat.value)}
                            aria-pressed={active}
                        >
                            <Badge
                                variant={active ? 'success' : 'default'}
                                className={cn(
                                    'px-3 py-1.5 text-sm transition-colors',
                                    active
                                        ? 'bg-primary hover:bg-primary/90'
                                        : 'hover:bg-primary/10 hover:border-primary',
                                )}
                            >
                                {cat.label}
                                {active && (
                                    <Check
                                        className="ml-1 size-3"
                                        aria-hidden="true"
                                    />
                                )}
                            </Badge>
                        </button>
                    );
                })}
            </div>

            {error && <p className="text-destructive text-xs">{error}</p>}
        </section>
    );
};
