'use server';

import { revalidatePath } from 'next/cache';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { financePayoutRequestResponseSchema } from '../../finanse/lib/schemas';

export const requestSchoolPayoutAction = async (schoolUuid: string) => {
    const response = await api.post(
        schoolsApiPaths.membershipFinancePayoutRequest.format({ schoolUuid }),
        { notes: 'Wniosek o wypłatę z panelu szkoły.' },
    );

    if (!response.ok) {
        return {
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się złożyć wniosku o wypłatę.',
            ),
        };
    }

    const raw = await response.json();
    const payload = financePayoutRequestResponseSchema.parse(raw);

    revalidatePath(schoolRoutes.finances.format({ schoolUuid }));
    revalidatePath(schoolRoutes.settlements.format({ schoolUuid }));

    return {
        success: true,
        message: 'Wniosek o wypłatę został zapisany w mockowym systemie płatności.',
        payout: payload.payout,
    };
};
