import type { AnnouncementMutationResult } from '../types';

import { UNEXPECTED_SERVER_ERROR } from './constants';

export const announcementMutationSucceeded = (
    result: AnnouncementMutationResult,
) => result.success;

export const getAnnouncementMutationErrorMessage = (
    result: AnnouncementMutationResult,
): string => result.error?.message ?? UNEXPECTED_SERVER_ERROR;
