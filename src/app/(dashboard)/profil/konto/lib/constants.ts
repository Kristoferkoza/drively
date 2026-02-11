import type { UserAccount } from './schemas';

export const exampleUserAccount: UserAccount = {
    createdAt: new Date('2024-03-15T10:00:00.000Z'),
    lastLoginAt: new Date('2025-01-17T08:32:00.000Z'),
    status: 'ACTIVE',
    verificationStatus: 'VERIFIED',
    twoFactorEnabled: false,
    lastPasswordChangeAt: new Date('2024-11-20T12:00:00.000Z'),
    isVerified: true,
};
