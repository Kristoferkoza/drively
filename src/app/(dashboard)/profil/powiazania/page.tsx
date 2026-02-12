import { ProfileConnectionsTab } from './components/ProfileConnectionsTab';
import { getUserConnectionsMock } from './lib/mock-api';

export default async function ProfileConnectionsPage() {
    const connections = await getUserConnectionsMock();
    if (!connections) throw new Error('/profil/polaczenia USER CONNECTIONS');

    return <ProfileConnectionsTab initialConnections={connections} />;
}
