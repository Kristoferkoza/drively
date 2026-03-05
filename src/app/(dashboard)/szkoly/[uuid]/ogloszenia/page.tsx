import { AnnouncementsView } from './components/AnnouncementsView';
import { mockAnnouncements } from './lib/mock';

export default async function AnnouncementsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    const canManageAnnouncements = true;

    return (
        <AnnouncementsView
            schoolUuid={uuid}
            initialAnnouncements={mockAnnouncements}
            canManageAnnouncements={canManageAnnouncements}
        />
    );
}
