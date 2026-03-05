import { AnnouncementsView } from './components/AnnouncementsView';
import { mockAnnouncements } from './lib/mock';

export default async function AnnouncementsPage({
    params,
}: {
    params: { uuid: string };
}) {
    // TODO: podmień na realne uprawnienia
    const canManageAnnouncements = true;

    return (
        <AnnouncementsView
            schoolUuid={params.uuid}
            initialAnnouncements={mockAnnouncements}
            canManageAnnouncements={canManageAnnouncements}
        />
    );
}
