import type { CandidateProfile, CandidateProfileStatus } from './schemas';

/** What the state means to the person holding the profile, so the wording names the holder. */
export const describeCandidateProfileStatus = (
    profile: Pick<CandidateProfile, 'status' | 'blockedBySchool'>,
): string => {
    const descriptions: Record<CandidateProfileStatus, string> = {
        AWAITING: 'Czeka na numer z urzędu',
        AVAILABLE: 'W Twoich rękach',
        BLOCKED: profile.blockedBySchool
            ? `W szkole ${profile.blockedBySchool}`
            : 'W szkole',
        ARCHIVED: 'Zamknięty po zdanym egzaminie',
    };

    return descriptions[profile.status];
};

/** Categories already taken, so the picker cannot offer them a second time. */
export const getTakenCategories = (
    profiles: readonly Pick<CandidateProfile, 'category' | 'status'>[],
): readonly string[] =>
    profiles
        .filter((profile) => profile.status !== 'ARCHIVED')
        .map((profile) => profile.category);
