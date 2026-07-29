import { type HourBalance } from './api';
import {
    describeBalance,
    formatUnits,
    getBalanceStatus,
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
});

describe('describeBalance', () => {
    it('says where the hours went, not just how many are free', () => {
        // "2 h left" out of ten bought is what starts a support ticket. Naming
        // the booked and driven ones is the whole explanation.
        expect(describeBalance(balance())).toBe(
            '2 h do umówienia · 2 h już zarezerwowane · 6 h wyjeżdżone',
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
});

describe('splitBalances', () => {
    it('separates what can still be booked from what cannot', () => {
        const groups = splitBalances([
            balance({ uuid: 'open', availableUnits: 4 }),
            balance({ uuid: 'used-up', availableUnits: 0 }),
            balance({ uuid: 'expired', status: 'expired', availableUnits: 3 }),
        ]);

        expect(groups.active.map((item) => item.uuid)).toEqual(['open']);
        // A closed pool is history but must stay findable: "where did my
        // package go" is a real question and an empty screen answers nothing.
        expect(groups.closed.map((item) => item.uuid)).toEqual([
            'used-up',
            'expired',
        ]);
    });
});

describe('getBalanceStatus', () => {
    it('separates spent from expired, which are different complaints', () => {
        expect(getBalanceStatus('depleted').variant).toBe('secondary');
        expect(getBalanceStatus('expired').variant).toBe('destructive');
    });

    it('degrades a status it has never seen', () => {
        expect(getBalanceStatus('frozen')).toEqual({
            label: 'frozen',
            variant: 'secondary',
        });
    });
});
