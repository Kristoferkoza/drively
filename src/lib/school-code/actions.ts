'use server';

import type { FormState } from '@/types/formState';

import { schoolCodeSchema } from './schemas';

export const requestJoinSchoolAction = async (
    _prevState: FormState,
    formData: FormData,
): Promise<FormState> => {
    const parsed = schoolCodeSchema.safeParse({
        code: formData.get('code'),
    });

    if (!parsed.success) {
        return {
            success: false,
            message:
                parsed.error.issues[0]?.message ?? 'Niepoprawny kod szkoły',
        };
    }

    const { code } = parsed.data;

    try {
        console.log('Wysyłam prośbę o dołączenie do szkoły, kod:', code);

        return {
            success: true,
            message: 'Prośba została wysłana',
        };
    } catch {
        return {
            success: false,
            message: 'Nie udało się wysłać prośby',
        };
    }
};
