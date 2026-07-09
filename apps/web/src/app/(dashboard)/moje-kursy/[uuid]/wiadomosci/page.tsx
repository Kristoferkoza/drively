import { privatePageMetadata } from '@/lib/seo/metadata';

import { getMyCourseChat } from '../../lib/api';
import { CourseChatPanel } from './CourseChatPanel';

export const metadata = privatePageMetadata(
    'Wiadomości kursu',
    'Rozmawiaj ze szkołą i instruktorem w kontekście wybranego kursu.',
);
const MyCourseChatPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const chat = await getMyCourseChat(uuid);

    return <CourseChatPanel courseUuid={uuid} chat={chat} />;
};

export default MyCourseChatPage;
