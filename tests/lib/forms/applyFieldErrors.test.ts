import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { FieldValues, UseFormSetError } from 'react-hook-form';

import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';

type CapturedError = { type: string; message: string };

const makeMockForm = () => {
    const errors = new Map<string, CapturedError>();
    const setError = (field: string, error: CapturedError) => {
        errors.set(field, error);
    };
    return {
        form: {
            setError: setError as unknown as UseFormSetError<FieldValues>,
        },
        errors,
    };
};

describe('applyFieldErrors', () => {
    it('mapuje klucze backendu na pola formularza przez mapping', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(
            form,
            {
                school_uuid: 'Nieprawidłowa szkoła.',
                name: 'Nazwa jest wymagana.',
            },
            { school_uuid: 'schoolUuid', name: 'name' },
        );

        assert.equal(
            errors.get('schoolUuid')?.message,
            'Nieprawidłowa szkoła.',
        );
        assert.equal(errors.get('name')?.message, 'Nazwa jest wymagana.');
        assert.equal(errors.get('schoolUuid')?.type, 'server');
    });

    it('nie wywołuje setError gdy fieldErrors jest undefined', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(form, undefined, { name: 'name' });

        assert.equal(errors.size, 0);
    });

    it('pomija klucze backendu które nie mają odpowiednika w mapping', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(
            form,
            { unknown_field: 'Błąd.', name: 'Wymagane.' },
            { name: 'name' },
        );

        assert.ok(!errors.has('unknown_field'));
        assert.equal(errors.get('name')?.message, 'Wymagane.');
    });

    it('pomija pola z pustym komunikatem', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(form, { name: '' }, { name: 'name' });

        assert.equal(errors.size, 0);
    });

    it('pomija pola z wartością nie-stringową', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(
            form,
            { count: 42 } as unknown as Record<string, string>,
            { count: 'count' } as Record<string, string>,
        );

        assert.equal(errors.size, 0);
    });
});
