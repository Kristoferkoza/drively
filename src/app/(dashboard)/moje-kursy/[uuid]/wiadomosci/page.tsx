import { getMyCourseChat } from '../../lib/api';
import { CourseChatPanel } from './CourseChatPanel';

export default async function MyCourseChatPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const chat = await getMyCourseChat(uuid);

    return <CourseChatPanel courseUuid={uuid} chat={chat} />;
}
