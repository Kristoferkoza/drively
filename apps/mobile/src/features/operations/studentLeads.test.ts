import { mockFetchJson } from '@/test';
import { firstCall } from '@/test/firstCall';

import {
    fetchStudentLeads,
    setStudentLeadStatus,
    studentLeadSchema,
} from './studentLeads';

/** Inquiries from people who are not learners yet. The fixture is a real backend response. */
const LIVE_LEAD = {
    uuid: 'e18ff3b0-8521-473c-83fd-8d786ce20259',
    name: 'Ola 1785636092185',
    phone: '+48 601 202 303',
    email: '',
    category: 'A1',
    message: 'Kiedy startuje kurs wieczorowy?',
    status: 'NEW',
    statusLabel: 'Nowe zapytanie',
    createdAt: '2026-08-02T04:01:32.743651+02:00',
    handledAt: null,
    handledByName: '',
    offerName: '',
    isWaitingForSeat: false,
};

const LIVE_LIST = { leads: [LIVE_LEAD], newCount: 3, waitingCount: 0 };

const lastRequest = () => {
    const [url, init] = firstCall(jest.mocked(globalThis.fetch));
    return { url: url as string, init: init as RequestInit };
};

describe('studentLeadSchema', () => {
    it('accepts the response the backend really sends', () => {
        expect(studentLeadSchema.safeParse(LIVE_LEAD).success).toBe(true);
    });

    it('accepts an inquiry that left only one channel', () => {
        // One channel is enough and none is impossible: the intake refuses a
        // lead with neither, so the panel never has to render that case.
        const parsed = studentLeadSchema.parse(LIVE_LEAD);

        expect(parsed.phone).not.toBe('');
        expect(parsed.email).toBe('');
    });

    it('refuses a status nobody defined, because the badge maps it by name', () => {
        expect(
            studentLeadSchema.safeParse({ ...LIVE_LEAD, status: 'PARKED' })
                .success,
        ).toBe(false);
    });

    it('keeps the offer name apart from a plain question', () => {
        const queued = studentLeadSchema.parse({
            ...LIVE_LEAD,
            offerName: 'Kurs B weekendowy',
            isWaitingForSeat: true,
        });

        expect(queued.isWaitingForSeat).toBe(true);
        expect(queued.offerName).toBe('Kurs B weekendowy');
    });
});

describe('fetchStudentLeads', () => {
    it('asks only for open inquiries by default', async () => {
        mockFetchJson(LIVE_LIST);

        await fetchStudentLeads('s-1');

        expect(lastRequest().url).not.toContain('includeClosed');
    });

    it('asks for the closed ones with the Polish query the backend reads', async () => {
        mockFetchJson(LIVE_LIST);

        await fetchStudentLeads('s-1', true);

        expect(lastRequest().url).toContain('includeClosed=1');
    });

    it('carries both counters, because the header shows them', async () => {
        mockFetchJson(LIVE_LIST);

        const list = await fetchStudentLeads('s-1');

        expect(list.newCount).toBe(3);
        expect(list.waitingCount).toBe(0);
    });
});

describe('setStudentLeadStatus', () => {
    it('patches one inquiry and reads the whole list back', async () => {
        mockFetchJson({ ...LIVE_LIST, newCount: 2 });

        const list = await setStudentLeadStatus('s-1', 'l-1', 'CONTACTED');

        const { url, init } = lastRequest();
        expect(url).toContain('/student-leads/l-1/');
        expect(init.method).toBe('PATCH');
        expect(JSON.parse(init.body as string)).toEqual({
            status: 'CONTACTED',
        });
        // The counter comes back from the server, so the header cannot drift
        // away from what the queue actually holds.
        expect(list.newCount).toBe(2);
    });

    it('reopens a closed inquiry through the same call', async () => {
        mockFetchJson(LIVE_LIST);

        await setStudentLeadStatus('s-1', 'l-1', 'NEW');

        expect(JSON.parse(lastRequest().init.body as string)).toEqual({
            status: 'NEW',
        });
    });
});
