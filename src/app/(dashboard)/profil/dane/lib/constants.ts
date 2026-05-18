import type { UserProfile } from './schemas';
import { userProfileSchema } from './schemas';

// Temporary data (later: backend)
export const exampleUserProfile: UserProfile = userProfileSchema.parse({
    uuid: '7b5a4c2e-1f0d-4a6b-9d8c-2f1a3b4c5d6e',
    firstName: 'Jan',
    lastName: 'Kowalski',
    email: 'jan.kowalski@example.com',
    birthDate: '1998-04-12',
    phone: '+48 600 123 456',
    avatarUrl: 'https://example.com/avatars/jan-kowalski.png',
});
