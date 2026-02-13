import type { ProfileSecurityData } from './schemas';

export const exampleProfileSecurity: ProfileSecurityData = {
    loginHistory: [
        {
            id: 1,
            device: 'Chrome na Windows',
            location: 'Warszawa, Polska',
            date: new Date('2025-01-17T09:32:00.000Z'),
            current: true,
        },
        {
            id: 2,
            device: 'Safari na iPhone',
            location: 'Warszawa, Polska',
            date: new Date('2025-01-16T18:45:00.000Z'),
            current: false,
        },
        {
            id: 3,
            device: 'Chrome na MacOS',
            location: 'Kraków, Polska',
            date: new Date('2025-01-15T14:20:00.000Z'),
            current: false,
        },
    ],
};
