import type { ProfileSecurityData } from '../lib/schemas';
import { ChangePasswordCard } from './ChangePasswordCard';
import { LoginHistoryCard } from './LoginHistoryCard';

export const ProfileSecurityTab = ({ data }: { data: ProfileSecurityData }) => {
    return (
        <div className="space-y-4">
            <ChangePasswordCard />
            <LoginHistoryCard sessions={data.loginHistory} />
        </div>
    );
};
