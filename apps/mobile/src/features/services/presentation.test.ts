import { type HourBalance, type ServiceOrder } from './api';
import {
    describeBalance,
    formatUnits,
    getBalanceStatus,
    getOrderStatus,
    splitBalances,
} from './presentation';

const balance = (overrides: Partial<HourBalance> = {}): HourBalance => ({
    uuid: 'balance-1',
    schoolName: 'OSK Start',
    serviceName: 'Pakiet 10 godzin',
    category: 'B',
    status: 'active',
    purchasedUnits: 10,
    usedUnits: 6,
    scheduledUnits: 2,
    availableUnits: 2,
    unitLabel: 'h',
    expiresAt: null,
    ...overrides,
});

describe('formatUnits', () => {
    it('writes a half hour with a Polish decimal comma', () => {
        expect(formatUnits(1.5, 'h')).toBe('1,5 h');
        expect(formatUnits(10, 'h')).toBe('10 h');
    });

    it('falls back to hours when the label is missing', () => {
        expect(formatUnits(2, '')).toBe('2 h');
    });

    it('keeps an abbreviation directly after the count', () => {
        expect(formatUnits(1.5, 'godz.')).toBe('1,5 godz.');
        expect(formatUnits(5, 'szt.')).toBe('5 szt.');
    });

    it('multiplies a whole word, which would otherwise need to decline', () => {
        // The catalog sells "pakiet" and "dzień"; "5 pakiet" and "3 dzień" are
        // both wrong, and the correct forms differ by count.
        expect(formatUnits(5, 'pakiet')).toBe('5 × pakiet');
        expect(formatUnits(3, 'dzień')).toBe('3 × dzień');
    });
});

describe('describeBalance', () => {
    it('says where the hours went, not just how many are free', () => {
        // "2 h left" out of ten bought is what starts a support ticket. Naming
        // the booked and driven ones is the whole explanation.
        expect(describeBalance(balance())).toBe(
            '2 h do umówienia · zarezerwowane: 2 h · wyjeżdżone: 6 h',
        );
    });

    it('leaves out the parts that are zero', () => {
        expect(
            describeBalance(
                balance({
                    usedUnits: 0,
                    scheduledUnits: 0,
                    availableUnits: 10,
                }),
            ),
        ).toBe('10 h do umówienia');
    });

    it('stays grammatical when the school sells a whole-word unit', () => {
        // `unitLabel` is typed by the school, and "pakiet" is singular
        // masculine: an adjective placed after the amount ("1 × pakiet
        // zarezerwowane") has nothing to agree with. Leading with the category
        // makes it a heading, which is correct for any unit.
        expect(
            describeBalance(
                balance({
                    unitLabel: 'pakiet',
                    availableUnits: 4,
                    scheduledUnits: 1,
                    usedUnits: 0,
                }),
            ),
        ).toBe('4 × pakiet do umówienia · zarezerwowane: 1 × pakiet');
    });
});

describe('splitBalances', () => {
    it('separates what can still be booked from what cannot', () => {
        const groups = splitBalances([
            balance({ uuid: 'open', availableUnits: 4 }),
            balance({ uuid: 'used-up', availableUnits: 0 }),
            balance({
                uuid: 'cancelled',
                status: 'cancelled',
                availableUnits: 3,
            }),
        ]);

        expect(groups.active.map((item) => item.uuid)).toEqual(['open']);
        // A closed pool is history but must stay findable: "where did my
        // package go" is a real question and an empty screen answers nothing.
        expect(groups.closed.map((item) => item.uuid)).toEqual([
            'used-up',
            'cancelled',
        ]);
    });
});

describe('getBalanceStatus', () => {
    it('names the real backend statuses', () => {
        // The enum the backend sends, lower-cased: ACTIVE / USED_UP / CANCELLED.
        expect(getBalanceStatus('active')).toEqual({
            label: 'Aktywne',
            variant: 'success',
        });
        expect(getBalanceStatus('used_up')).toEqual({
            label: 'Wykorzystane',
            variant: 'secondary',
        });
        expect(getBalanceStatus('cancelled').variant).toBe('secondary');
    });

    it('degrades a status it has never seen', () => {
        expect(getBalanceStatus('frozen')).toEqual({
            label: 'frozen',
            variant: 'secondary',
        });
    });
});

describe('getOrderStatus', () => {
    it('names the real backend fulfillment statuses', () => {
        // Passthrough enum: PENDING / IN_PROGRESS / COMPLETED / CANCELLED. The
        // old dict keyed "FULFILLED", so a completed order showed raw "COMPLETED".
        expect(
            getOrderStatus({ fulfillmentStatus: 'COMPLETED' } as ServiceOrder),
        ).toEqual({ label: 'Zrealizowana', variant: 'success' });
    });

    it('degrades a fulfillment status it has never seen', () => {
        expect(
            getOrderStatus({ fulfillmentStatus: 'WAT' } as ServiceOrder).label,
        ).toBe('WAT');
    });
});
