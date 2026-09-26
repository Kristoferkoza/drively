import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    describeAverageEnrollmentBase,
    type ManagerialFinance,
} from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/schemas/managerial';

const economics = (
    paidEnrollmentCount: number,
    partlyPaidEnrollmentCount: number,
    enrollmentCount: number,
): ManagerialFinance['economics'] => ({
    enrollmentCount,
    paidEnrollmentCount,
    partlyPaidEnrollmentCount,
    averageEnrollmentValue: null,
    installmentEnrollmentCount: 0,
    installmentShare: null,
});

// The paid count is the finance summary's "Opłacone kursy"; a refunded course is named apart.
describe('describeAverageEnrollmentBase', () => {
    it('names only the paid courses when nothing was refunded', () => {
        assert.equal(
            describeAverageEnrollmentBase(economics(3, 0, 5)),
            'z 3 opłaconych z 5',
        );
        assert.equal(
            describeAverageEnrollmentBase(economics(1, 0, 2)),
            'z 1 opłaconego z 2',
        );
    });

    it('names a partly paid course apart from the paid ones', () => {
        assert.equal(
            describeAverageEnrollmentBase(economics(1, 1, 3)),
            'z 1 opłaconego i 1 spłaconego częściowo z 3',
        );
        assert.equal(
            describeAverageEnrollmentBase(economics(4, 2, 9)),
            'z 4 opłaconych i 2 spłaconych częściowo z 9',
        );
    });
});
