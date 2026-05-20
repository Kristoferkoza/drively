import { ProfileConnectionsTab } from './components/ProfileConnectionsTab';
import { getUserConnections } from './lib/api';

export default async function ProfileConnectionsPage() {
    const connections = await getUserConnections();
    return <ProfileConnectionsTab connections={connections} />;
}
