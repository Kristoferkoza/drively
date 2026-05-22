import { ProfileSecurityTab } from './components/ProfileSecurityTab';
import { getProfileSecurity } from './lib/api';

export default async function ProfileSecurityPage() {
    const data = await getProfileSecurity();

    return <ProfileSecurityTab data={data} />;
}
