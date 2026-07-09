import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfileActionsTab } from './components/ProfileActionsTab';

export const metadata = privatePageMetadata(
    'Akcje konta',
    'Zarządzaj wylogowaniem, usunięciem konta i innymi ważnymi akcjami profilu.',
);
const ProfileActionsPage = () => {
    return <ProfileActionsTab />;
};

export default ProfileActionsPage;
