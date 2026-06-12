import type { NotificationSectionId } from '../schemas';

export const getSectionTitle = (id: NotificationSectionId): string => {
    switch (id) {
        case 'today':
            return 'Dzisiaj';
        case 'yesterday':
            return 'Wczoraj';
        case 'last_7_days':
            return 'Ostatnie 7 dni';
        case 'last_30_days':
            return 'Ostatnie 30 dni';
        case 'older':
            return 'Starsze';
        default: {
            const exhaustiveSection: never = id;
            return exhaustiveSection;
        }
    }
};
