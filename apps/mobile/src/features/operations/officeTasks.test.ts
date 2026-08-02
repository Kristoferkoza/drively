import { mockFetchJson } from '@/test';

import {
    fetchOfficeTasks,
    officeTaskSchema,
    setOfficeTaskDone,
} from './officeTasks';

/**
 * L26-MOB-C02 slice 1/3: the list the office writes by hand.
 *
 * The fixture is a real response, taken from the running backend rather than
 * from reading the serializer.
 */
const LIVE_TASK = {
    uuid: 'b64b91a0-2a0f-4722-9311-7036872c1016',
    title: 'Zadanie e2e 1785526877677',
    note: '',
    dueOn: null,
    status: 'OPEN',
    isOverdue: false,
    assigneeName: '',
    studentName: '',
    studentCourseUuid: null,
    completedAt: null,
};

const LIVE_LIST = { tasks: [LIVE_TASK], openCount: 1, overdueCount: 0 };

const lastRequest = () => {
    const [url, init] = (globalThis.fetch as jest.Mock).mock.calls[0];
    return { url: String(url), init: init as RequestInit };
};

describe('officeTaskSchema', () => {
    it('accepts the response the backend really sends', () => {
        expect(officeTaskSchema.safeParse(LIVE_TASK).success).toBe(true);
    });

    it('keeps a task with no deadline, which is not the same as a late one', () => {
        const parsed = officeTaskSchema.parse(LIVE_TASK);

        expect(parsed.dueOn).toBeNull();
        expect(parsed.isOverdue).toBe(false);
    });

    it('reads "done" from the completion time, not from the status string', () => {
        const parsed = officeTaskSchema.parse({
            ...LIVE_TASK,
            status: 'DONE',
            completedAt: '2026-08-02T10:00:00Z',
        });

        expect(parsed.completedAt).toBe('2026-08-02T10:00:00Z');
    });
});

describe('fetchOfficeTasks', () => {
    it('asks only for open work by default', async () => {
        mockFetchJson(LIVE_LIST);

        await fetchOfficeTasks('s-1');

        expect(lastRequest().url).not.toContain('zrobione');
    });

    it('asks for the finished ones with the Polish query the backend reads', async () => {
        mockFetchJson(LIVE_LIST);

        await fetchOfficeTasks('s-1', true);

        expect(lastRequest().url).toContain('zrobione=1');
    });

    it('carries both counters, because the header shows them', async () => {
        mockFetchJson({ ...LIVE_LIST, openCount: 4, overdueCount: 2 });

        const list = await fetchOfficeTasks('s-1');

        expect(list.openCount).toBe(4);
        expect(list.overdueCount).toBe(2);
    });
});

describe('setOfficeTaskDone', () => {
    it('patches one task and reads the whole list back', async () => {
        mockFetchJson({ ...LIVE_LIST, openCount: 0 });

        const list = await setOfficeTaskDone('s-1', 't-1', true);

        const { url, init } = lastRequest();
        expect(url).toContain('/office-tasks/t-1/');
        expect(init.method).toBe('PATCH');
        expect(JSON.parse(init.body as string)).toEqual({ done: true });
        // The count comes from the server, so two people clearing the same
        // queue on two phones cannot each subtract one from their own copy.
        expect(list.openCount).toBe(0);
    });

    it('reopens a task with the same call', async () => {
        mockFetchJson(LIVE_LIST);

        await setOfficeTaskDone('s-1', 't-1', false);

        expect(JSON.parse(lastRequest().init.body as string)).toEqual({
            done: false,
        });
    });
});
