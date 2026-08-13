import type { NotificationSectionId } from '../schemas';

const SECTION_TITLES: Record<NotificationSectionId, string> = {
    today: 'Dzisiaj',
    yesterday: 'Wczoraj',
    last_7_days: 'Ostatnie 7 dni',
    last_30_days: 'Ostatnie 30 dni',
    older: 'Starsze',
};

export const getSectionTitle = (id: NotificationSectionId): string =>
    // The key is a closed NotificationSectionId union, not user input, so the
    // object-injection rule is a false positive here.
    // eslint-disable-next-line security/detect-object-injection
    SECTION_TITLES[id];
