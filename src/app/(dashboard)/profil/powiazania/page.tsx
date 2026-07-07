import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfileConnectionsTab } from './components/ProfileConnectionsTab';
import { getUserConnections } from './lib/api';

export const metadata = privatePageMetadata(
    'Powiązania profilu',
    'Sprawdzaj powiązane kursy, szkoły i role, które masz w Drivingo.',
);
export default async function ProfileConnectionsPage() {
    const connections = await getUserConnections();
    return <ProfileConnectionsTab connections={connections} />;
}
