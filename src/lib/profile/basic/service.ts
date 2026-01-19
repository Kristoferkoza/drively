import { redirect } from 'next/navigation';

import { query } from '@/server';

import { rawProfileBasicSchema, type ProfileBasic } from './schemas';

const MY_PROFILE_BASIC_PATH = '/api/v1/me/profile/basic';

export const getMyProfileBasic = async (
    shouldRedirect: boolean = true,
): Promise<ProfileBasic | null> => {
    const profile = await query(MY_PROFILE_BASIC_PATH, rawProfileBasicSchema);
    if (!profile) return null;

    if (shouldRedirect && profile.profileStatus !== 'active') {
        redirect('/aktywacja-konta');
    }

    return profile;
};
