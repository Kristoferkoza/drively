import { QueryClient } from '@tanstack/react-query';
import { within } from '@testing-library/react-native';

import {
    fetchCourseChat,
    fetchMyCourse,
    markCourseChatRead,
    sendCourseChatMessage,
    type ChatMessage,
    type CourseChat,
    type MyCourseDetail,
} from '@/features/courses/api';
import { keys } from '@/lib/query/keys';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import CourseChatScreen from '../../app/(app)/kurs/[uuid]/wiadomosci';

/**
 * This screen absorbed the `ChatMessage` bubble, and these pin what it carried
 * plus what the rebuild has to keep true.
 *
 * The one that cost a review is the unread landmark. It is the only thing the
 * count from the server is used for, and it has to survive the two situations
 * that killed it: a warm cache, where the payload from the previous visit
 * already says zero, and a refetch mid-visit, which used to slide a boundary
 * held as a count forward over messages the reader had already been told were
 * new.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    useLocalSearchParams: () => ({ uuid: 'course-1' }),
}));

jest.mock('@/features/courses/api', () => ({
    fetchCourseChat: jest.fn(),
    fetchMyCourse: jest.fn(),
    markCourseChatRead: jest.fn(),
    sendCourseChatMessage: jest.fn(),
}));

const mockedFetchCourseChat = fetchCourseChat as jest.MockedFunction<
    typeof fetchCourseChat
>;
const mockedFetchMyCourse = fetchMyCourse as jest.MockedFunction<
    typeof fetchMyCourse
>;
const mockedMarkRead = markCourseChatRead as jest.MockedFunction<
    typeof markCourseChatRead
>;
const mockedSend = sendCourseChatMessage as jest.MockedFunction<
    typeof sendCourseChatMessage
>;

const CHAT_KEY = keys.courses.chat('course-1');

const COURSE: MyCourseDetail = {
    uuid: 'course-1',
    chatUnreadCount: 0,
    category: 'B',
    courseLabel: 'Kurs kategorii B',
    status: 'ACTIVE',
    startedAt: '2026-06-01T08:00:00+02:00',
    nextLessonAwaitingSchoolConfirmation: false,
    school: { name: 'OSK Podgórze', city: 'Kraków' },
    instructor: { name: 'Anna Nowak', phone: null, assigned: true },
    progress: {
        theory: { done: 30, required: 30 },
        firstAid: { done: 4, required: 4 },
        practice: { done: 12, required: 30 },
    },
    payment: null,
};

const fromSchool = (
    uuid: string,
    createdAt: string,
    body: string,
): ChatMessage => ({
    uuid,
    body,
    senderName: 'OSK Podgórze',
    senderRole: 'staff',
    isOwn: false,
    createdAt,
});

const fromLearner = (
    uuid: string,
    createdAt: string,
    body: string,
): ChatMessage => ({
    uuid,
    body,
    senderName: 'Lena Kursantka',
    senderRole: 'student',
    isOwn: true,
    createdAt,
});

// Three received messages around one of the learner's own, so a boundary taken
// off the wrong list (all messages instead of the received ones) lands
// somewhere else and the assertions below catch it.
const THREAD: ChatMessage[] = [
    fromSchool('m1', '2026-08-30T08:00:00Z', 'Dzień dobry, potwierdzam zapis.'),
    fromLearner('m2', '2026-08-30T09:00:00Z', 'Dziękuję.'),
    fromSchool('m3', '2026-08-31T07:00:00Z', 'Mamy wolny termin we wtorek.'),
    fromSchool('m4', '2026-08-31T07:05:00Z', 'Proszę o potwierdzenie.'),
];

const chat = (overrides: Partial<CourseChat> = {}): CourseChat => ({
    messages: THREAD,
    canSend: true,
    unreadCount: 0,
    ...overrides,
});

/**
 * A client with the real app's cache settings, not the test defaults.
 *
 * `app/_layout.tsx` keeps a payload fresh for thirty seconds and alive for five
 * minutes after the screen is left, and that window is the whole subject here: a
 * push notification about a new message brings the learner back well inside it,
 * onto the previous visit's payload, which says zero unread. A client that never
 * caches cannot fail the way the product does.
 */
const warmClient = () =>
    new QueryClient({
        defaultOptions: {
            queries: { retry: false, staleTime: 30_000, gcTime: 5 * 60_000 },
            mutations: { retry: false },
        },
    });

const markerIn = (messageUuid: string) =>
    within(screen.getByTestId(`chat-message-${messageUuid}`)).queryByText(
        'Nowe',
    );

describe('CourseChatScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedFetchMyCourse.mockResolvedValue(COURSE);
        mockedMarkRead.mockResolvedValue(undefined);
        mockedSend.mockResolvedValue(undefined);
        mockedFetchCourseChat.mockResolvedValue(chat());
    });

    it('marks where reading stopped even when the cache is warm', async () => {
        // What the previous visit left behind: it read the thread, so its
        // payload reports nothing unread. Two messages have arrived since.
        const client = warmClient();
        client.setQueryData(CHAT_KEY, chat());
        mockedFetchCourseChat.mockResolvedValue(chat({ unreadCount: 2 }));

        renderWithProviders(<CourseChatScreen />, { client });

        await waitFor(() => expect(markerIn('m3')).toBeTruthy());
        // Newest two received, so the run starts at m3 and not at m4, and the
        // learner's own m2 is not part of the count.
        expect(markerIn('m4')).toBeNull();
        expect(markerIn('m1')).toBeNull();
        expect(screen.getAllByText('Nowe')).toHaveLength(1);
    });

    it('leaves the landmark where it was when the thread grows underneath it', async () => {
        const client = warmClient();
        mockedFetchCourseChat.mockResolvedValue(chat({ unreadCount: 2 }));

        renderWithProviders(<CourseChatScreen />, { client });
        await waitFor(() => expect(markerIn('m3')).toBeTruthy());

        // The school writes again while the screen is open, the learner replies,
        // and the reply invalidates the thread. A boundary held as a count would
        // now be re-applied to a longer list and slide onto m4.
        mockedFetchCourseChat.mockResolvedValue(
            chat({
                messages: [
                    ...THREAD,
                    fromSchool('m5', '2026-08-31T07:30:00Z', 'Czekamy.'),
                    fromLearner('m6', '2026-08-31T07:40:00Z', 'Potwierdzam.'),
                ],
                unreadCount: 0,
            }),
        );

        fireEvent.changeText(
            screen.getByLabelText('Treść wiadomości'),
            'Potwierdzam.',
        );
        fireEvent.press(screen.getByText('Wyślij'));

        await waitFor(() =>
            expect(screen.getByTestId('chat-message-m5')).toBeTruthy(),
        );
        expect(mockedSend).toHaveBeenCalledWith('course-1', 'Potwierdzam.');
        expect(markerIn('m3')).toBeTruthy();
        expect(markerIn('m4')).toBeNull();
        expect(markerIn('m5')).toBeNull();
    });

    it('clears the badge only after a payload has reported the count', async () => {
        const calls: string[] = [];
        mockedFetchCourseChat.mockImplementation(async () => {
            calls.push('chat');
            return chat({ unreadCount: 2 });
        });
        mockedMarkRead.mockImplementation(async () => {
            calls.push('read');
        });

        const client = warmClient();
        const invalidate = jest.spyOn(client, 'invalidateQueries');

        renderWithProviders(<CourseChatScreen />, { client });

        await waitFor(() =>
            expect(mockedMarkRead).toHaveBeenCalledWith('course-1'),
        );
        // The POST moves `last_read_at`, so a GET after it always answers zero.
        expect(calls[0]).toBe('chat');
        expect(calls.indexOf('read')).toBeGreaterThan(calls.indexOf('chat'));

        // The badge is drawn from the course list and the course card.
        await waitFor(() =>
            expect(invalidate).toHaveBeenCalledWith({
                queryKey: keys.courses.list,
            }),
        );
        expect(invalidate).toHaveBeenCalledWith({
            queryKey: keys.courses.detail('course-1'),
        });
    });

    it('offers a report only on messages the learner did not send', async () => {
        renderWithProviders(<CourseChatScreen />, { client: warmClient() });

        await waitFor(() =>
            expect(screen.getByTestId('chat-message-m2')).toBeTruthy(),
        );
        expect(screen.getAllByLabelText('Zgłoś')).toHaveLength(3);
        expect(
            within(screen.getByTestId('chat-message-m2')).queryByLabelText(
                'Zgłoś',
            ),
        ).toBeNull();
        expect(
            within(screen.getByTestId('chat-message-m3')).getByLabelText(
                'Zgłoś',
            ),
        ).toBeTruthy();
    });

    it('says why the box is gone when the course cannot be written to', async () => {
        mockedFetchCourseChat.mockResolvedValue(chat({ canSend: false }));

        renderWithProviders(<CourseChatScreen />, { client: warmClient() });

        expect(
            await screen.findByText(
                'Wysyłanie wiadomości jest niedostępne dla tego kursu.',
            ),
        ).toBeTruthy();
        expect(screen.queryByLabelText('Treść wiadomości')).toBeNull();
    });

    it('invites the first message when nobody has written yet', async () => {
        mockedFetchCourseChat.mockResolvedValue(chat({ messages: [] }));

        renderWithProviders(<CourseChatScreen />, { client: warmClient() });

        expect(await screen.findByText('Brak wiadomości')).toBeTruthy();
        expect(
            screen.getByText('Napisz do szkoły, aby rozpocząć rozmowę.'),
        ).toBeTruthy();
    });

    it('names the failure and retries the thread, not the whole screen', async () => {
        mockedFetchCourseChat.mockRejectedValue(new Error('offline'));

        renderWithProviders(<CourseChatScreen />, { client: warmClient() });

        expect(
            await screen.findByText('Nie udało się wczytać wiadomości.'),
        ).toBeTruthy();
        // Nothing was read, so nothing may be marked as read.
        expect(mockedMarkRead).not.toHaveBeenCalled();

        mockedFetchCourseChat.mockResolvedValue(chat());
        fireEvent.press(screen.getByText('Spróbuj ponownie'));

        expect(await screen.findByText('Proszę o potwierdzenie.')).toBeTruthy();
    });
});
