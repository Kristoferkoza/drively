import { mockFetchJson } from '@/test';

import { fetchCourseChat, fetchMyCourses } from './api';

/**
 * L26-MOB-C03: the unread counter the learner side was throwing away.
 *
 * The backend has carried `chatUnreadCount` on every enrollment and
 * `unreadCount` on the chat itself since the feature shipped. The phone parsed
 * neither, so the only way to learn about a message from the school was to open
 * the thread and look.
 */
const COURSE = {
    uuid: '7d12bf4b-45dc-492c-8d0e-70c12b4c90bb',
    category: 'B',
    courseLabel: 'Kurs B Autowera',
    status: 'ACTIVE',
    school: { name: 'OSK Autowera', city: 'Warszawa' },
    instructor: { name: 'Tomasz Baran', assigned: true },
    nextLessonAt: null,
    progress: { practice: { done: 12, required: 30 } },
    chatUnreadCount: 3,
};

describe('fetchMyCourses', () => {
    it('keeps the unread count the backend sends', async () => {
        mockFetchJson([COURSE]);

        const [course] = await fetchMyCourses();

        expect(course.chatUnreadCount).toBe(3);
    });

    it('treats a missing count as nothing to read, not as a broken course', async () => {
        // Older payloads and the offline cache both reach this code path; a
        // course card must not disappear because one number is absent.
        const { chatUnreadCount: _dropped, ...withoutCount } = COURSE;
        mockFetchJson([withoutCount]);

        const [course] = await fetchMyCourses();

        expect(course.chatUnreadCount).toBe(0);
    });
});

describe('fetchCourseChat', () => {
    it('keeps the count the thread itself reports', async () => {
        mockFetchJson({ messages: [], canSend: true, unreadCount: 2 });

        const chat = await fetchCourseChat('c-1');

        expect(chat.unreadCount).toBe(2);
    });

    it('still parses a thread that reports no count', async () => {
        mockFetchJson({ messages: [], canSend: true });

        const chat = await fetchCourseChat('c-1');

        expect(chat.unreadCount).toBe(0);
        expect(chat.canSend).toBe(true);
    });
});
