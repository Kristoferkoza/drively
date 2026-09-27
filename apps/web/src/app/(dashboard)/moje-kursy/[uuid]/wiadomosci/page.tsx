import { privatePageMetadata } from '@/lib/seo/metadata';

import { getMyCourseChat } from '../../lib/api/chat';
import { CourseChatPanel } from './CourseChatPanel';

export const metadata = privatePageMetadata(
    'Wiadomości kursu',
    'Rozmawiaj ze szkołą i instruktorem w kontekście wybranego kursu.',
);
const MyCourseChatPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<{ wiadomosc?: string | string[] }>;
}) => {
    const { uuid } = await params;
    const { wiadomosc } = await searchParams;
    const chat = await getMyCourseChat(uuid);

    return (
        <CourseChatPanel
            courseUuid={uuid}
            chat={chat}
            initialMessage={
                typeof wiadomosc === 'string' ? wiadomosc.slice(0, 2000) : ''
            }
        />
    );
};

export default MyCourseChatPage;
