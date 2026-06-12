'use server';

import { getApiErrorMessage, revalidatePaths } from '@/lib/actions';
import type { FormState } from '@/types/formState';

import { reportDriverZoneContentService } from '../api';
import type { DriverZonePostKind } from '../schemas';
import { getContentReportInput } from './parsers';
import { getContentReportRevalidationPaths } from './revalidationPaths';

const INVALID_CONTENT_REPORT_DATA_MESSAGE =
    'Nieprawidłowe dane zgłoszenia treści.';
const UNEXPECTED_CONTENT_REPORT_ERROR_MESSAGE = 'Nie udało się zgłosić treści.';

export const reportDriverZoneContent = async (
    postUuid: string,
    kind: DriverZonePostKind,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const parsed = getContentReportInput(formData);
    if (!parsed.success) {
        return { success: false, message: INVALID_CONTENT_REPORT_DATA_MESSAGE };
    }

    try {
        const result = await reportDriverZoneContentService(
            postUuid,
            parsed.data,
        );
        revalidatePaths(getContentReportRevalidationPaths(kind, postUuid));

        if (result.wasAutoHidden) {
            return {
                success: true,
                message: 'Dziękujemy za zgłoszenie.',
                description:
                    'Ten wpis trafił do ponownej weryfikacji i został tymczasowo ukryty.',
            };
        }

        return {
            success: true,
            message: 'Dziękujemy za zgłoszenie.',
            description: 'Moderatorzy Drively sprawdzą tę treść.',
        };
    } catch (error) {
        console.error('[reportDriverZoneContent] API error:', error);
        if (error instanceof Response) {
            return {
                success: false,
                message: await getApiErrorMessage(
                    error,
                    UNEXPECTED_CONTENT_REPORT_ERROR_MESSAGE,
                ),
            };
        }

        return {
            success: false,
            message: UNEXPECTED_CONTENT_REPORT_ERROR_MESSAGE,
        };
    }
};
