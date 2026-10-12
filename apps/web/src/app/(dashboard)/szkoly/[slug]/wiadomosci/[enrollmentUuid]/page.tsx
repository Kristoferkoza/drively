import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['chat:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const chat = await getSchoolStudentChat(slug, enrollmentUuid);
    if (!chat) notFound();

    return (
        <SchoolChatThreadPanel
            schoolSlug={slug}
            enrollmentUuid={enrollmentUuid}
            chat={chat}
            canInvite={access.canManageStudents}
        />
    );
};

export default SchoolMessageThreadPage;
