import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolStudentChat } from '../lib/api';
import { SchoolChatThreadPanel } from './SchoolChatThreadPanel';

export const metadata = privatePageMetadata(
    'Rozmowa z kursantem',
    'Prowadź konwersację z kursantem w kontekście jego kursu i spraw szkoły.',
);
export default async function SchoolMessageThreadPage({
    params,
}: {
    params: Promise<{ uuid: string; enrollmentUuid: string }>;
}) {
    const { uuid, enrollmentUuid } = await params;
    await getSchoolAccessOrNotFound(uuid, {
        requireAny: ['canManageStudents', 'canTeachLessons'],
    });

    const chat = await getSchoolStudentChat(uuid, enrollmentUuid);
    if (!chat) notFound();

    return (
        <SchoolChatThreadPanel
            schoolUuid={uuid}
            enrollmentUuid={enrollmentUuid}
            chat={chat}
        />
    );
}
