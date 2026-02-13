import { ProfileSecurityTab } from './components/ProfileSecurityTab';
import { getProfileSecurityMock } from './lib/mock-api';

export default async function ProfileSecurityPage() {
    const data = await getProfileSecurityMock();
    
    return <ProfileSecurityTab data={data} />;
}
