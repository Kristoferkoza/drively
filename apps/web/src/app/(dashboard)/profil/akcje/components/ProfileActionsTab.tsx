import { DataExportCard } from './DataExportCard';
import { DeleteAccountCard } from './DeleteAccountCard';
import { LogoutCard } from './LogoutCard';

// Export above deletion on purpose: somebody about to leave wants their data
// first, and this is the order in which they need the two cards.
export const ProfileActionsTab = ({
    hasPassword,
}: {
    hasPassword: boolean;
}) => (
    <div className="space-y-4">
        <LogoutCard />
        <DataExportCard />
        <DeleteAccountCard hasPassword={hasPassword} />
    </div>
);
