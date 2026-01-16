import { Check, GraduationCap, UserCheck, type LucideIcon } from 'lucide-react';
import { useFormContext } from 'react-hook-form';

import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import type { RegisterFormValues } from '../lib/schemas';

type RoleCardProps = {
    selected: boolean;
    accent: 'primary' | 'secondary';
    title: string;
    description: string;
    Icon: LucideIcon;
    onSelect: () => void;
};

const RoleCard = ({
    selected,
    accent,
    title,
    description,
    Icon,
    onSelect,
}: RoleCardProps) => {
    const ringClass =
        accent === 'primary'
            ? 'border-primary ring-primary/20'
            : 'border-secondary ring-secondary/20';

    const hoverBorderClass =
        accent === 'primary'
            ? 'hover:border-primary/50'
            : 'hover:border-secondary/50';

    const iconSelectedClass =
        accent === 'primary'
            ? 'bg-primary text-primary-foreground'
            : 'bg-secondary text-secondary-foreground';

    const iconDefaultClass =
        accent === 'primary'
            ? 'bg-primary/10 text-primary'
            : 'bg-secondary/10 text-secondary';

    const checkBgClass = accent === 'primary' ? 'bg-primary' : 'bg-secondary';
    const checkFgClass =
        accent === 'primary'
            ? 'text-primary-foreground'
            : 'text-secondary-foreground';

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className="w-full text-left"
        >
            <Card
                className={cn(
                    'transition-all hover:shadow-md',
                    selected
                        ? `${ringClass} shadow-md ring-2`
                        : hoverBorderClass,
                )}
            >
                <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                        <div
                            className={cn(
                                'flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors',
                                selected ? iconSelectedClass : iconDefaultClass,
                            )}
                        >
                            <Icon className="size-6" aria-hidden="true" />
                        </div>

                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <h3 className="text-foreground text-lg font-semibold">
                                    {title}
                                </h3>

                                {selected && (
                                    <span
                                        className={cn(
                                            'flex size-6 items-center justify-center rounded-full',
                                            checkBgClass,
                                        )}
                                        aria-hidden="true"
                                    >
                                        <Check
                                            className={cn(
                                                'size-4',
                                                checkFgClass,
                                            )}
                                        />
                                    </span>
                                )}
                            </div>

                            <p className="text-muted-foreground mt-1 text-sm">
                                {description}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </button>
    );
};

export const StepRole = () => {
    const { setValue, watch, formState } = useFormContext<RegisterFormValues>();
    const role = watch('role');
    const roleError = formState.errors.role?.message;

    return (
        <div className="space-y-4">
            <div className="text-center">
                <h1 className="text-foreground mb-2 text-2xl font-bold">
                    Utwórz konto
                </h1>
                <p className="text-muted-foreground">
                    Wybierz typ konta, które chcesz utworzyć
                </p>
            </div>

            {roleError && (
                <p className="text-destructive text-center text-sm">
                    {roleError}
                </p>
            )}

            <div className="space-y-4">
                <RoleCard
                    selected={role === 'student'}
                    accent="primary"
                    title="Uczeń"
                    description="Chcę przygotować się do egzaminu i śledzić postępy w nauce."
                    Icon={GraduationCap}
                    onSelect={() =>
                        setValue('role', 'student', { shouldValidate: true })
                    }
                />

                <RoleCard
                    selected={role === 'instructor'}
                    accent="secondary"
                    title="Instruktor"
                    description="Chcę zarządzać kursantami i pracować w wielu szkołach."
                    Icon={UserCheck}
                    onSelect={() =>
                        setValue('role', 'instructor', { shouldValidate: true })
                    }
                />
            </div>
        </div>
    );
};
