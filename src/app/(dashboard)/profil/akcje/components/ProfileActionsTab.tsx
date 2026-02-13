import { DeleteAccountCard } from './DeleteAccountCard';
import { LogoutCard } from './LogoutCard';

export const ProfileActionsTab = () => (
    <div className="space-y-4">
        <LogoutCard />
        <DeleteAccountCard />
    </div>
);
