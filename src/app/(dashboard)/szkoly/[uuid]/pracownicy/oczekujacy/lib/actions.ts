'use server';

import { revalidatePath } from 'next/cache';

import { api } from '@/server';
import type { FormState } from '@/types/formState';

const buildRequestPath = (
    schoolUuid: string,
    requestUuid: string,
    action: 'approve' | 'reject',
) =>
    `/api/v1/schools/memberships/${schoolUuid}/join-requests/${requestUuid}/${action}/`;

const revalidateStaffRequests = (schoolUuid: string) => {
    revalidatePath(`/szkoly/${schoolUuid}/pracownicy`);
    revalidatePath(`/szkoly/${schoolUuid}/pracownicy/oczekujacy`);
};

const updatePendingStaffRequest = async (
    schoolUuid: string,
    requestUuid: string,
    action: 'approve' | 'reject',
): Promise<FormState> => {
    try {
        const response = await api.post(
            buildRequestPath(schoolUuid, requestUuid, action),
        );

        if (!response.ok) {
            return {
                success: false,
                message:
                    action === 'approve'
                        ? 'Nie udało się zatwierdzić zgłoszenia.'
                        : 'Nie udało się odrzucić zgłoszenia.',
            };
        }

        revalidateStaffRequests(schoolUuid);

        return {
            success: true,
            message:
                action === 'approve'
                    ? 'Pracownik został zatwierdzony.'
                    : 'Zgłoszenie zostało odrzucone.',
        };
    } catch (error) {
        console.error('[updatePendingStaffRequest] API error:', error);
        return {
            success: false,
            message:
                action === 'approve'
                    ? 'Nie udało się zatwierdzić zgłoszenia.'
                    : 'Nie udało się odrzucić zgłoszenia.',
        };
    }
};

export const approvePendingStaffRequestAction = (
    schoolUuid: string,
    requestUuid: string,
) => updatePendingStaffRequest(schoolUuid, requestUuid, 'approve');

export const rejectPendingStaffRequestAction = (
    schoolUuid: string,
    requestUuid: string,
) => updatePendingStaffRequest(schoolUuid, requestUuid, 'reject');
