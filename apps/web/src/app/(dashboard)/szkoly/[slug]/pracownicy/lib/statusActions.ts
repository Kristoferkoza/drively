'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import { getMembershipStatusActionCopy } from './membershipStatus';
import type { MembershipStatus } from './schemas';

// QA-WEB-037: suspend, restore or revoke a membership from the staff card.
// The endpoint validates the transition itself (`transition_membership_status`),
// this only reports the outcome with the copy that matches the target status.
export const updateStaffMembershipStatusAction = async (
    schoolSlug: string,
    staffUuid: string,
    status: MembershipStatus,
): Promise<FormState> => {
    const copy = getMembershipStatusActionCopy(status);
    return runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipStaffStatus.format({
                    schoolSlug,
                    staffUuid,
                }),
                { status },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(response, copy.errorMessage),
        }),
        revalidate: () => [
            schoolRoutes.staff.format({ schoolSlug }),
            schoolRoutes.staffMember.format({ schoolSlug, staffUuid }),
        ],
        success: () => ({
            success: true,
            message: copy.successMessage,
        }),
        errorMessage: copy.errorMessage,
        logLabel: 'updateStaffMembershipStatusAction',
    });
};
