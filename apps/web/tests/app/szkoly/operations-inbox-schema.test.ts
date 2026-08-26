import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    operationsInboxItemSchema,
    rawOperationsInboxResponseSchema,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operationsInboxSchemas';

const lessonItem = {
    id: 'LESSON_SIGNATURE_MISSING:446fdefe-aaa8-4c95-9787-e79892babaa3',
    eventType: 'LESSON_SIGNATURE_MISSING',
    bucket: 'OVERDUE',
    urgent: true,
    dueAt: '2026-04-23T09:30:00+02:00',
    stateSince: '2026-04-20T09:30:00+02:00',
    title: 'Brak podpisu dokumentacji',
    subjectType: 'lesson_official_entry',
    subjectUuid: '446fdefe-aaa8-4c95-9787-e79892babaa3',
    student: {
        uuid: 'a10cdd29-b391-4ed2-9c4d-08ee7f659606',
        name: 'Piotr Mazur',
    },
    instructor: null,
    owner: null,
    vehicle: null,
};

// Backend celowo zwraca state_since=None dla dokumentów pojazdu
// (selectors/operations_inbox.py) - schemat musi to akceptować, inaczej cała
// skrzynka operacyjna pada na walidacji (regresja z audytu 2026-07-15).
const vehicleDocumentItem = {
    ...lessonItem,
    id: 'VEHICLE_DOCUMENT_EXPIRING:a930a748-3e7b-476e-bae5-eed5b9621010:inspection',
    eventType: 'VEHICLE_DOCUMENT_EXPIRING',
    bucket: 'LATER',
    urgent: false,
    dueAt: '2027-05-03T00:00:00+02:00',
    stateSince: null,
    title: 'Kończy się ważność przeglądu',
    subjectType: 'school_vehicle',
    subjectUuid: 'a930a748-3e7b-476e-bae5-eed5b9621010',
    student: null,
    // QA-MOBILE-019: the vehicle is the row's only identity, since it has no
    // student, instructor or owner - several vehicles due the same day would
    // otherwise render as identical, indistinguishable rows.
    vehicle: {
        uuid: 'a930a748-3e7b-476e-bae5-eed5b9621010',
        brand: 'Skoda',
        model: 'Fabia',
        registrationNumber: 'WA12345',
    },
};

describe('operationsInboxItemSchema', () => {
    it('parses a lesson item with a stateSince timestamp into a Date', () => {
        const parsed = operationsInboxItemSchema.parse(lessonItem);
        assert.ok(parsed.stateSince instanceof Date);
        assert.ok(parsed.dueAt instanceof Date);
    });

    it('accepts stateSince=null for vehicle document items', () => {
        const parsed = operationsInboxItemSchema.parse(vehicleDocumentItem);
        assert.equal(parsed.stateSince, null);
        assert.equal(parsed.eventType, 'VEHICLE_DOCUMENT_EXPIRING');
    });

    it('carries the vehicle identity for a vehicle document item', () => {
        const parsed = operationsInboxItemSchema.parse(vehicleDocumentItem);
        assert.equal(parsed.vehicle?.brand, 'Skoda');
        assert.equal(parsed.vehicle?.model, 'Fabia');
        assert.equal(parsed.vehicle?.registrationNumber, 'WA12345');
    });
});

describe('rawOperationsInboxResponseSchema', () => {
    it('parses a full response mixing lesson and vehicle document items', () => {
        const parsed = rawOperationsInboxResponseSchema.parse({
            items: [lessonItem, vehicleDocumentItem],
            counts: {
                by_bucket: [
                    { bucket: 'OVERDUE', count: 1 },
                    { bucket: 'LATER', count: 1 },
                ],
                by_type: [
                    { event_type: 'LESSON_SIGNATURE_MISSING', count: 1 },
                    { event_type: 'VEHICLE_DOCUMENT_EXPIRING', count: 1 },
                ],
                urgent: 1,
                total: 2,
            },
            total_count: 2,
        });
        assert.equal(parsed.items.length, 2);
        assert.equal(parsed.counts.total, 2);
    });
});
