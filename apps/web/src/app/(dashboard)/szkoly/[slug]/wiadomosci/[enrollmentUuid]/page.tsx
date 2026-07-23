import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolStudentChat } from '../lib/api';
import { SchoolChatThreadPanel } from './SchoolChatThreadPanel';

export const metadata = privatePageMetadata(
    'Rozmowa z kursantem',
    'Prowadź konwersację z kursantem w kontekście jego kursu i spraw szkoły.',
);
const SchoolMessageThreadPage = async ({
    params,
}: {
    params: Promise<{ slug: string; enrollmentUuid: string }>;
}) => {
    const { slug, enrollmentUuid } = await params;
    await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['chat:view'],
    });

    const chat = await getSchoolStudentChat(slug, enrollmentUuid);
    if (!chat) notFound();

    return (
        <SchoolChatThreadPanel
            schoolSlug={slug}
            enrollmentUuid={enrollmentUuid}
            chat={chat}
        />
    );
};

export default SchoolMessageThreadPage;
