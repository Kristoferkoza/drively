import { useFormContext } from 'react-hook-form';

import { PersonalDetailsFields } from '../../components/PersonalDetailsFields';
import type { RegisterFormValues } from '../lib/schemas';
import { StepHeader } from './StepHeader';

export const StepPersonal = () => {
    const { control } = useFormContext<RegisterFormValues>();

    return (
        <div className="space-y-4">
            <StepHeader
                title="Dane osobowe"
                description="Podaj podstawowe informacje o sobie"
            />

            <PersonalDetailsFields control={control} />
        </div>
    );
};
