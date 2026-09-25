import { describeDocumentationBacklog } from './backlog';

const backlog = (outstanding: number, overdue: number) => ({
    schoolUuid: 'school-1',
    outstandingDocumentation: outstanding,
    overdueDocumentation: overdue,
});

describe('describeDocumentationBacklog', () => {
    it('keeps the plain description until the numbers arrive', () => {
        expect(describeDocumentationBacklog(undefined)).toBe(
            'Dokumentacja jazd czekająca na podpis',
        );
    });

    it('says when nothing waits', () => {
        expect(describeDocumentationBacklog(backlog(0, 0))).toBe(
            'Nic nie czeka na podpis',
        );
    });

    it('counts what waits and names the late part separately', () => {
        expect(describeDocumentationBacklog(backlog(3, 1))).toBe(
            '3 wpisy czekają na podpis, 1 po terminie',
        );
        expect(describeDocumentationBacklog(backlog(1, 0))).toBe(
            '1 wpis czeka na podpis',
        );
        expect(describeDocumentationBacklog(backlog(5, 5))).toBe(
            '5 wpisów czeka na podpis, 5 po terminie',
        );
    });
});
