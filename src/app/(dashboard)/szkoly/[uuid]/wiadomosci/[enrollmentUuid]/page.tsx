import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolStudentChat } from '../lib/api';
import { SchoolChatThreadPanel } from './SchoolChatThreadPanel';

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
