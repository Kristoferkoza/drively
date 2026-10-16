'use client';

import { useEffect, useId, useState } from 'react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import {
    lessonEntryAmendmentCreatePayloadSchema,
    type LessonEntryAmendmentCreatePayload,
    type LessonEntryAmendmentFieldName,
} from '@/lib/lesson/schemas/documentation-amendments';

import {
    getAmendmentFieldDescription,
    getAmendmentFieldName,
} from './lesson-documentation-amendment-fields';

interface LessonDocumentationAmendmentFormProps {
    amendmentsCount: number | null;
    /** Correctable fields as {fieldName: label}, straight from the response. */
    fields: Record<string, string>;
    /** Valid `status` targets; only used when the chosen field is `status`. */
    statusOptions: { status: string; label: string }[];
    pending: boolean;
    submitting: boolean;
    onSubmit: (payload: LessonEntryAmendmentCreatePayload) => void;
}

export const LessonDocumentationAmendmentForm = (
    props: LessonDocumentationAmendmentFormProps,
) => (
    <LessonDocumentationAmendmentFormFields
        key={props.amendmentsCount ?? 'none'}
        {...props}
    />
);

const LessonDocumentationAmendmentFormFields = ({
    fields,
    statusOptions,
    pending,
    submitting,
    onSubmit,
}: LessonDocumentationAmendmentFormProps) => {
    const fieldEntries = Object.entries(fields);
    const fieldOptions = fieldEntries.map(([value, label]) => ({
        value,
        label,
    }));
    const [chosenField, setFieldName] =
        useState<LessonEntryAmendmentFieldName>('');
    // Derived rather than synchronised: the list arrives after the first render.
    const fieldName = getAmendmentFieldName(fields, chosenField);
    const isStatusField = fieldName === 'status';
    const [newValue, setNewValue] = useState('');
    const [reason, setReason] = useState('');
    const [fieldError, setFieldError] = useState<{
        id: string;
        message: string;
    } | null>(null);
    const fieldNameId = useId();
    const valueId = useId();
    const reasonId = useId();
    const selectedField = getAmendmentFieldDescription(fieldName);

    // A new object per refusal, so submitting the same mistake twice still moves focus to the field.
    useEffect(() => {
        if (fieldError) document.getElementById(fieldError.id)?.focus();
    }, [fieldError]);

    const errorProps = (id: string) =>
        fieldError?.id === id
            ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` }
            : {};
    const errorLine = (id: string) => (
        <FieldErrorMessage
            id={`${id}-error`}
            message={fieldError?.id === id ? fieldError.message : undefined}
        />
    );

    // A value typed for a free-text field must not survive a switch to a
    // constrained one like `status`: the select would either
    // start on an option that is not among its choices, or submit one.
    const selectFieldName = (value: LessonEntryAmendmentFieldName) => {
        setFieldName(value);
        setNewValue('');
        setFieldError(null);
    };

    const submit = () => {
        if (!fieldName) {
            setFieldError({
                id: fieldNameId,
                message: 'Wybierz pole do korekty.',
            });
            return;
        }

        const parsed = lessonEntryAmendmentCreatePayloadSchema.safeParse({
            fieldName,
            newValue,
            reason,
        });

        if (!parsed.success) {
            const issue = parsed.error.issues[0];
            setFieldError({
                id: issue?.path[0] === 'reason' ? reasonId : valueId,
                message: issue?.message ?? 'Podaj nową wartość korekty.',
            });
            return;
        }

        setFieldError(null);
        onSubmit(parsed.data);
    };

    return (
        <div className="bg-muted/20 space-y-3 rounded-md border p-3">
            {/* Starts empty even with the list loaded: the placeholder asks for a choice. */}
            <div className="space-y-2">
                <SingleSelect
                    id={fieldNameId}
                    label="Pole do korekty"
                    labelClassName="text-sm"
                    placeholder={
                        pending
                            ? 'Wczytuję pola do korekty…'
                            : fieldEntries.length === 0
                              ? 'Brak pól do korekty'
                              : 'Wybierz pole do korekty'
                    }
                    options={fieldOptions}
                    showClearOption={false}
                    value={fieldName}
                    onValueChange={selectFieldName}
                    disabled={fieldEntries.length === 0}
                    {...errorProps(fieldNameId)}
                />
                {errorLine(fieldNameId)}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    {isStatusField ? (
                        <SingleSelect
                            id={valueId}
                            label="Nowa wartość"
                            labelClassName="text-sm"
                            placeholder="Wybierz docelowy status"
                            options={statusOptions.map(({ status, label }) => ({
                                value: status,
                                label,
                            }))}
                            showClearOption={false}
                            value={newValue}
                            onValueChange={(value) => {
                                setNewValue(value);
                                setFieldError(null);
                            }}
                            disabled={statusOptions.length === 0}
                            {...errorProps(valueId)}
                        />
                    ) : (
                        <>
                            <Label htmlFor={valueId} className="text-sm">
                                Nowa wartość
                            </Label>
                            <Textarea
                                id={valueId}
                                value={newValue}
                                rows={3}
                                placeholder={selectedField.placeholder}
                                onChange={(event) => {
                                    setNewValue(event.target.value);
                                    setFieldError(null);
                                }}
                                {...errorProps(valueId)}
                            />
                        </>
                    )}
                    {errorLine(valueId)}
                    <p className="text-muted-foreground text-xs">
                        {selectedField.helper}
                    </p>
                </div>
                <div className="space-y-2">
                    <Label htmlFor={reasonId} className="text-sm">
                        Powód korekty
                    </Label>
                    <Textarea
                        id={reasonId}
                        value={reason}
                        rows={3}
                        placeholder="Opisz, dlaczego korekta jest potrzebna."
                        onChange={(event) => {
                            setReason(event.target.value);
                            setFieldError(null);
                        }}
                        {...errorProps(reasonId)}
                    />
                    {errorLine(reasonId)}
                    <p className="text-muted-foreground text-xs">
                        Powód jest częścią historii korekty i powinien być
                        konkretny.
                    </p>
                </div>
            </div>

            <div className="flex justify-end">
                <Button
                    type="button"
                    disabled={pending}
                    loading={submitting}
                    onClick={submit}
                >
                    Zgłoś korektę
                </Button>
            </div>
        </div>
    );
};
