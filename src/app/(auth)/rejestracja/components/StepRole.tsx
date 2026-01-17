import { GraduationCap, UserCheck } from 'lucide-react';
import { useFormContext } from 'react-hook-form';

import type { RegisterFormValues } from '../lib/schemas';
import { RoleCard } from './RoleCard';
import { StepHeader } from './StepHeader';

export const StepRole = () => {
    const { setValue, watch, formState } = useFormContext<RegisterFormValues>();
    const role = watch('role');
    const roleError = formState.errors.role?.message;

    return (
        <div className="space-y-4">
            <StepHeader
                title="Utwórz konto"
                description="Wybierz typ konta, które chcesz utworzyć"
            />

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
