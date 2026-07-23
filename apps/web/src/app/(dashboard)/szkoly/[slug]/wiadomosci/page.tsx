import { MessageCircle } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState } from '@/components/EmptyState';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { ThreadListItem } from './components/ThreadListItem';
import { getSchoolChatThreads } from './lib/api';

export const metadata = privatePageMetadata(
    'Wiadomości szkoły',
    'Obsługuj wiadomości od kursantów i komunikację prowadzoną przez szkołę jazdy.',
);
const SchoolMessagesPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['chat:view'],
    });

    const threads = await getSchoolChatThreads(slug);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Wiadomości"
                description="Czat z kursantami szkoły"
                icon={MessageCircle}
                iconColor="blue"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            {threads.length === 0 ? (
                <EmptyState
                    icon={MessageCircle}
                    title="Brak wiadomości od kursantów."
                    description="Wątki pojawią się tutaj, gdy kursant napisze pierwszą wiadomość - albo gdy Ty napiszesz do kursanta z jego karty."
                />
            ) : (
                <div className="space-y-2">
                    {threads.map((thread) => (
                        <ThreadListItem
                            key={thread.enrollmentUuid}
                            schoolSlug={slug}
                            thread={thread}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default SchoolMessagesPage;
