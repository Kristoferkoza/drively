import { Check } from 'lucide-react';

import { cn } from '@/lib/cn';

interface LetSchoolChooseInstructorCardProps {
    isSelected: boolean;
    onSelect: () => void;
}

export const LetSchoolChooseInstructorCard = ({
    isSelected,
    onSelect,
}: LetSchoolChooseInstructorCardProps) => {
    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={isSelected}
            className={cn(
                'focus-ring w-full rounded-2xl border p-4 text-left transition',
                isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30',
            )}
        >
            <div className="flex items-start gap-3">
                <div
                    className={cn(
                        'mt-0.5 grid size-10 place-items-center rounded-full',
                        isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                    )}
                    aria-hidden="true"
                >
                    {isSelected ? (
                        <Check className="size-5 shrink-0" aria-hidden="true" />
                    ) : (
                        <span className="text-lg">?</span>
                    )}
                </div>

                <div className="space-y-1">
                    <p className="text-foreground font-bold">
                        Pozwól wybrać szkole
                    </p>
                    <p className="text-muted-foreground text-sm">
                        Szkoła przydzieli Ci odpowiedniego instruktora
                    </p>
                </div>
            </div>
        </button>
    );
};
