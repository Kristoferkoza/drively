import type { ChatMessage } from '@/lib/chat/schemas';

// Staff report only what the learner wrote; the endpoint refuses a colleague's message.
export const canStaffReportMessage = (
    message: Pick<ChatMessage, 'senderRole'>,
) => message.senderRole === 'student';
