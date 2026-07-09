'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import {
    lessonEntryAmendmentCreatePayloadSchema,
    type LessonEntryAmendmentCreatePayload,
    type LessonEntryAmendmentFieldName,
} from '@/lib/lesson/documentation-schemas';

import {
    amendmentFields,
    getAmendmentFieldDescription,
} from './lesson-documentation-amendment-fields';

interface LessonDocumentationAmendmentFormProps {
    amendmentsCount: number | null;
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
    pending,
    submitting,
    onSubmit,
}: LessonDocumentationAmendmentFormProps) => {
    const [fieldName, setFieldName] =
        useState<LessonEntryAmendmentFieldName>('kilometers');
    const [newValue, setNewValue] = useState('');
    const [reason, setReason] = useState('');
    const [formError, setFormError] = useState('');
    const fieldLabelId = useId();
    const valueId = useId();
    const reasonId = useId();
    const formErrorId = useId();
    const selectedField = getAmendmentFieldDescription(fieldName);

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
            <div className="space-y-2">
                <Label id={fieldLabelId} className="text-sm">
                    Pole do korekty
                </Label>
                <Select
                    value={fieldName}
                    onValueChange={(value) =>
                        setFieldName(value as LessonEntryAmendmentFieldName)
                    }
                >
                    <SelectTrigger
                        className="w-full"
                        aria-labelledby={fieldLabelId}
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {amendmentFields.map((field) => (
                            <SelectItem key={field.value} value={field.value}>
                                {field.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor={valueId} className="text-sm">
                        Nowa wartość
                    </Label>
                    <Textarea
                        id={valueId}
                        value={newValue}
                        rows={3}
                        placeholder={selectedField.placeholder}
                        onChange={(event) => setNewValue(event.target.value)}
                        aria-describedby={formError ? formErrorId : undefined}
                        aria-invalid={Boolean(formError)}
                    />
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

            {formError ? (
                <p
                    id={formErrorId}
                    className="text-destructive text-xs"
                    role="alert"
                >
                    {formError}
                </p>
            ) : null}

            <div className="flex justify-end">
                <Button
                    type="button"
                    disabled={pending || submitting}
                    onClick={submit}
                >
                    {submitting ? <Spinner /> : null}
                    Zgłoś korektę
                </Button>
            </div>
        </div>
    );
};
