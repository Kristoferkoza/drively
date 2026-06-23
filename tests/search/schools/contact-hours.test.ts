import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseContactHours } from '@/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/lib/contact-hours';

describe('parseContactHours', () => {
    it('splits multiline contact hours into labeled items', () => {
        assert.deepEqual(
            parseContactHours(
                [
                    'Biuro: Pon-Pt 9:00-17:00',
                    'Infolinia: Pon-Pt 8:00-20:00',
                    'Jazdy: Pon-Sob 7:00-21:00',
                ].join('\n'),
            ),
            [
                { label: 'Biuro', description: 'Pon-Pt 9:00-17:00' },
                { label: 'Infolinia', description: 'Pon-Pt 8:00-20:00' },
                { label: 'Jazdy', description: 'Pon-Sob 7:00-21:00' },
            ],
        );
    });

    it('also handles legacy semicolon-separated descriptions', () => {
        assert.deepEqual(
            parseContactHours(
                'Infolinia: pon.-pt. 8:00-18:00; biuro: pon. 12:00-18:00',
            ),
            [
                { label: 'Infolinia', description: 'pon.-pt. 8:00-18:00' },
                { label: 'biuro', description: 'pon. 12:00-18:00' },
            ],
        );
    });

    it('keeps unlabeled notes readable', () => {
        assert.deepEqual(
            parseContactHours('Kontakt po wcześniejszym umówieniu'),
            [{ description: 'Kontakt po wcześniejszym umówieniu' }],
        );
    });
});
