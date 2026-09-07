import { BRAND_NAME } from '@/lib/brand';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfileConnectionsTab } from './components/ProfileConnectionsTab';
import { getUserConnections } from './lib/api';

export const metadata = privatePageMetadata(
    'Powiązania profilu',
    `Sprawdzaj powiązane kursy, szkoły i role, które masz w ${BRAND_NAME}.`,
);
const ProfileConnectionsPage = async () => {
    const connections = await getUserConnections();
    return <ProfileConnectionsTab connections={connections} />;
};

export default ProfileConnectionsPage;
