import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';

export const getAnnouncementMutationErrorMessage = (result: {
    errorMessage?: string;
}): string => result.errorMessage ?? UNEXPECTED_SERVER_ERROR;
