'use client';

import { useId, type ReactNode } from 'react';

import { Heading } from '@/components/Heading';
import { DetailItem } from '@/components/detail-list';
import { SingleSelect } from '@/components/select';
import type { SingleSelectBaseProps } from '@/components/select/single-select/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type TextInputType = 'text' | 'number';

const visibilityOptions = [
    { value: 'staff_only', label: 'Tylko zespół szkoły' },
    { value: 'visible_to_student', label: 'Widoczna dla kursanta' },
    { value: 'manager_only', label: 'Tylko kierownictwo' },
] as const;

const progressRatingOptions = [1, 2, 3, 4, 5].map((rating) => ({
    value: String(rating),
    label: `${rating}/5`,
}));

export const DataField = ({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) => (
    <DetailItem
        label={label}
        // Sixteen of these make up the official entry, and the window they sit
        // in has to close where it opened, so the record reads as a list rather
        // than as sixteen bordered cards.
        className="min-w-0"
        labelClassName="font-heading text-label text-muted-foreground uppercase"
        valueClassName="text-sm font-bold wrap-break-word"
        unstyled
    >
        {children}
    </DetailItem>
);

export const Section = ({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) => {
    const headingId = useId();

    return (
        <section className="space-y-3" aria-labelledby={headingId}>
            <div className="space-y-1">
                <Heading level={3} id={headingId}>
                    {title}
                </Heading>
                {description && (
                    <p className="text-muted-foreground text-xs">
                        {description}
                    </p>
                )}
            </div>
            {children}
        </section>
    );
};

const FieldError = ({ id, message }: { id: string; message?: string }) => {
    if (!message) return null;

    return (
        <p id={id} className="text-danger-text text-xs" role="alert">
            {message}
        </p>
    );
};

// One labelled control of the entry, with its hint and the error the backend gave it.
const DocumentationField = ({
    label,
    description,
    error,
    children,
}: {
    label: string;
    description?: string;
    error?: string;
    children: (control: {
        id: string;
        'aria-invalid': boolean;
        'aria-describedby'?: string;
    }) => ReactNode;
}) => {
    const id = useId();
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label htmlFor={id} className="text-sm">
                {label}
            </Label>
            {children({
                id,
                'aria-invalid': Boolean(error),
                'aria-describedby': error
                    ? errorId
                    : description
                      ? descriptionId
                      : undefined,
            })}
            {description && (
                <p id={descriptionId} className="text-muted-foreground text-xs">
                    {description}
                </p>
            )}
            <FieldError id={errorId} message={error} />
        </div>
    );
};

export const EditTextField = ({
    label,
    value,
    onChange,
    error,
    description,
    type = 'text',
    min,
    max,
    step,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    description?: string;
    type?: TextInputType;
    min?: number;
    max?: number;
    step?: number;
}) => (
    <DocumentationField label={label} description={description} error={error}>
        {(control) => (
            <Input
                {...control}
                type={type}
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
        )}
    </DocumentationField>
);

export const EditTextareaField = ({
    label,
    value,
    onChange,
    error,
    description,
    rows = 3,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    description?: string;
    rows?: number;
}) => (
    <DocumentationField label={label} description={description} error={error}>
        {(control) => (
            <Textarea
                {...control}
                value={value}
                rows={rows}
                onChange={(event) => onChange(event.target.value)}
            />
        )}
    </DocumentationField>
);

interface SelectFieldProps {
    value: string;
    onChange: (value: string) => void;
    error?: string;
}

const DocumentationSelectField = ({
    value,
    onChange,
    error,
    ...select
}: SelectFieldProps &
    Pick<
        SingleSelectBaseProps,
        | 'label'
        | 'options'
        | 'placeholder'
        | 'clearOptionText'
        | 'showClearOption'
    >) => {
    const id = useId();
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <SingleSelect
                id={id}
                labelClassName="text-sm"
                {...select}
                value={value}
                onValueChange={onChange}
                aria-describedby={error ? errorId : undefined}
                aria-invalid={Boolean(error)}
            />
            <FieldError id={errorId} message={error} />
        </div>
    );
};

export const VisibilitySelectField = (props: SelectFieldProps) => (
    <DocumentationSelectField
        {...props}
        label="Widoczność notatki"
        options={visibilityOptions}
        showClearOption={false}
    />
);

export const ProgressRatingSelectField = (props: SelectFieldProps) => (
    <DocumentationSelectField
        {...props}
        label="Ocena postępu"
        placeholder="Bez oceny"
        clearOptionText="Bez oceny"
        options={progressRatingOptions}
    />
);

export const NoteBlock = ({
    label,
    value,
}: {
    label: string;
    value?: string;
}) => {
    const content = value?.trim();
    if (!content) return null;

    return (
        <div className="bg-card rounded-md border p-3">
            <p className="font-heading text-label text-muted-foreground uppercase">
                {label}
            </p>
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">
                {content}
            </p>
        </div>
    );
};
