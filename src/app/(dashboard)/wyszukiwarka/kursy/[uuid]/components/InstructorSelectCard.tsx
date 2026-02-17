import { Check, Star } from 'lucide-react';

import { UserAvatar } from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';

import type { LicenseCategoryCode } from '@/lib/category';
import { cn } from '@/lib/cn';

import type { Instructor } from '../lib/schemas';

interface InstructorSelectCardProps {
    instructor: Instructor;
    isSelected: boolean;
    onSelect: () => void;
    requiredCategory: LicenseCategoryCode;
}

export const InstructorSelectCard = ({
    instructor,
    isSelected,
    onSelect,
    requiredCategory,
}: InstructorSelectCardProps) => {
    const hasCategory = instructor.categories.includes(requiredCategory);

    return (
        <button
            type="button"
            onClick={onSelect}
            disabled={!hasCategory}
            aria-pressed={isSelected}
            className={cn(
                'w-full rounded-2xl border p-4 text-left transition',
                'focus-ring',
                !hasCategory && 'cursor-not-allowed opacity-50',
                isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30',
            )}
        >
            <div className="flex items-start gap-3">
                <div className="relative">
                    <UserAvatar
                        avatarUrl={instructor.avatarUrl ?? undefined}
                        fullName={instructor.name}
                        className="size-14"
                    />

                    {isSelected && (
                        <div className="bg-primary absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full">
                            <Check
                                className="text-primary-foreground size-3 shrink-0"
                                aria-hidden="true"
                            />
                        </div>
                    )}
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                        <strong>{instructor.name}</strong>

                        <div className="flex shrink-0 items-center gap-1">
                            <Star
                                className="size-4 shrink-0 fill-current text-yellow-500"
                                aria-hidden="true"
                            />
                            <span className="text-sm font-bold">
                                {instructor.rating.toFixed(1)}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                        {instructor.categories.map((cat) => (
                            <Badge
                                key={cat}
                                variant={
                                    cat === requiredCategory
                                        ? 'default'
                                        : 'secondary'
                                }
                                className="text-xs"
                            >
                                {cat}
                            </Badge>
                        ))}
                    </div>
                </div>
            </div>
        </button>
    );
};
