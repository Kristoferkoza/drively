import { ProfileConnectionsTab } from './components/ProfileConnectionsTab';
import { getUserConnectionsMock } from './lib/mock-api';

export default async function ProfileConnectionsPage() {
    const connections = await getUserConnectionsMock();
    return <ProfileConnectionsTab initialConnections={connections} />;
}
