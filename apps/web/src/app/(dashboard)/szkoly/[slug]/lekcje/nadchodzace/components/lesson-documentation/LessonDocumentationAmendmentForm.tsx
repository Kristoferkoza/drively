'use client';

import { useId, useState } from 'react';

import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import {
    lessonEntryAmendmentCreatePayloadSchema,
    type LessonEntryAmendmentCreatePayload,
    type LessonEntryAmendmentFieldName,
} from '@/lib/lesson/schemas/documentation-amendments';

import { getAmendmentFieldDescription } from './lesson-documentation-amendment-fields';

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
    // Derived rather than synchronised: the list arrives after the first render,
    // and this self-heals if the server stops offering the chosen field, which a
    // name compiled into the client never could.
    const fieldName =
        chosenField && Object.hasOwn(fields, chosenField)
            ? chosenField
            : (fieldEntries[0]?.[0] ?? '');
    const isStatusField = fieldName === 'status';
    const [newValue, setNewValue] = useState('');
    const [reason, setReason] = useState('');
    const [formError, setFormError] = useState('');
    const valueId = useId();
    const reasonId = useId();
    const formErrorId = useId();
    const selectedField = getAmendmentFieldDescription(fieldName);

    // A value typed for a free-text field must not survive a switch to a
    // constrained one like `status`: the select would either
    // start on an option that is not among its choices, or submit one.
    const selectFieldName = (value: LessonEntryAmendmentFieldName) => {
        setFieldName(value);
        setNewValue('');
    };

    const submit = () => {
        const parsed = lessonEntryAmendmentCreatePayloadSchema.safeParse({
            fieldName,
            newValue,
            reason,
        });

        if (!parsed.success) {
            setFormError('Uzupełnij pole korekty, nową wartość i powód.');
            return;
        }

        setFormError('');
        onSubmit(parsed.data);
    };

    return (
        <div className="bg-muted/20 space-y-3 rounded-md border p-3">
            {/* The list arrives with the corrections, so until it does there is
                nothing honest to preselect; the placeholder says so. */}
            <SingleSelect
                label="Pole do korekty"
                labelClassName="text-sm"
                placeholder={
                    pending
                        ? 'Wczytuję pola do korekty…'
                        : 'Brak pól do korekty'
                }
                options={fieldOptions}
                showClearOption={false}
                value={fieldName}
                onValueChange={selectFieldName}
                disabled={fieldEntries.length === 0}
            />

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
                            onValueChange={setNewValue}
                            disabled={statusOptions.length === 0}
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
                                onChange={(event) =>
                                    setNewValue(event.target.value)
                                }
                                aria-describedby={
                                    formError ? formErrorId : undefined
                                }
                                aria-invalid={Boolean(formError)}
                            />
                        </>
                    )}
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
                        onChange={(event) => setReason(event.target.value)}
                        aria-describedby={formError ? formErrorId : undefined}
                        aria-invalid={Boolean(formError)}
                    />
                    <p className="text-muted-foreground text-xs">
                        Powód jest częścią historii korekty i powinien być
                        konkretny.
                    </p>
                </div>
            </div>

            {formError && (
                <p
                    id={formErrorId}
                    className="text-danger-text text-xs"
                    role="alert"
                >
                    {formError}
                </p>
            )}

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
