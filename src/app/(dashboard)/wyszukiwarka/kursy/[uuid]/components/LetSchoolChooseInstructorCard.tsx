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
                'focus-ring bg-card w-full rounded-2xl border p-4 text-left transition',
                isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30',
            )}
        >
            <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                    <div
                        className={cn(
                            'flex size-14 items-center justify-center rounded-full border',
                            isSelected
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-muted text-muted-foreground',
                        )}
                        aria-hidden="true"
                    >
                        <span className="text-lg">?</span>
                    </div>

                    {isSelected && (
                        <div className="bg-primary absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full">
                            <Check
                                className="text-primary-foreground size-3 shrink-0"
                                aria-hidden="true"
                            />
                        </div>
                    )}
                </div>

                <div className="space-y-2">
                    <strong>Pozwól wybrać szkole</strong>
                    <p className="text-muted-foreground text-sm">
                        Szkoła przydzieli Ci odpowiedniego instruktora
                    </p>
                </div>
            </div>
        </button>
    );
};
