import type { WeeklyAvailability } from '@/lib/time';

export const mockMyAvailability: WeeklyAvailability = {
    MONDAY: {
        enabled: true,
        ranges: [{ from: '09:00', to: '12:00' }],
    },
    TUESDAY: {
        enabled: true,
        ranges: [{ from: '08:00', to: '16:00' }],
    },
    WEDNESDAY: {
        enabled: true,
        ranges: [{ from: '10:00', to: '16:00' }],
    },
    THURSDAY: {
        enabled: true,
        ranges: [{ from: '09:00', to: '11:00' }, { from: '13:00', to: '14:00' }, { from: '15:00', to: '16:00' }],
    },
    FRIDAY: {
        enabled: true,
        ranges: [{ from: '08:00', to: '14:00' }],
    },
    SATURDAY: {
        enabled: false,
        ranges: [],
    },
    SUNDAY: {
        enabled: false,
        ranges: [],
    },
};
