import { redirect } from 'next/navigation';

import { authRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import { ProfileActionsTab } from './components/ProfileActionsTab';

export const metadata = privatePageMetadata(
    'Akcje konta',
    'Zarządzaj wylogowaniem, usunięciem konta i innymi ważnymi akcjami profilu.',
);
const ProfileActionsPage = async () => {
    const user = await getCurrentUser();
    if (!user) redirect(authRoutes.login.format());

    return <ProfileActionsTab hasPassword={user.hasPassword} />;
};

export default ProfileActionsPage;
