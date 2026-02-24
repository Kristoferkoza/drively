import type { WeeklyAvailability } from '@/lib/time';

export const mockSchoolAvailability: WeeklyAvailability = {
    MONDAY: {
        enabled: true,
        ranges: [
            { from: '08:00', to: '12:00' },
            { from: '13:00', to: '16:00' },
        ],
    },
    TUESDAY: {
        enabled: true,
        ranges: [{ from: '08:00', to: '16:00' }],
    },
    WEDNESDAY: {
        enabled: true,
        ranges: [{ from: '10:00', to: '18:00' }],
    },
    THURSDAY: {
        enabled: true,
        ranges: [{ from: '08:00', to: '16:00' }],
    },
    FRIDAY: {
        enabled: true,
        ranges: [{ from: '08:00', to: '14:00' }],
    },
    SATURDAY: {
        enabled: true,
        ranges: [{ from: '09:00', to: '13:00' }],
    },
    SUNDAY: {
        enabled: false,
        ranges: [],
    },
};
