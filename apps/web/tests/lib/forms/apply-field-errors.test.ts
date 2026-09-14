import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { FieldValues, UseFormSetError } from 'react-hook-form';

import { applyFieldErrors } from '@/lib/forms/apply-field-errors';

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
    it('maps backend keys to form fields through mapping', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(
            form,
            {
                school_uuid: 'Nieprawidłowa szkoła.',
                name: 'Nazwa jest wymagana.',
            },
            { school_uuid: 'schoolSlug', name: 'name' },
        );

        assert.equal(
            errors.get('schoolSlug')?.message,
            'Nieprawidłowa szkoła.',
        );
        assert.equal(errors.get('name')?.message, 'Nazwa jest wymagana.');
        assert.equal(errors.get('schoolSlug')?.type, 'server');
    });

    it('does not call setError when fieldErrors is undefined', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(form, undefined, { name: 'name' });

        assert.equal(errors.size, 0);
    });

    it('skips backend keys that have no counterpart in mapping', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(
            form,
            { unknown_field: 'Błąd.', name: 'Wymagane.' },
            { name: 'name' },
        );

        assert.ok(!errors.has('unknown_field'));
        assert.equal(errors.get('name')?.message, 'Wymagane.');
    });

    it('skips fields with an empty message', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(form, { name: '' }, { name: 'name' });

        assert.equal(errors.size, 0);
    });

    it('skips fields with a non-string value', () => {
        const { form, errors } = makeMockForm();

        applyFieldErrors(
            form,
            { count: 42 } as unknown as Record<string, string>,
            { count: 'count' },
        );

        assert.equal(errors.size, 0);
    });
});
