'use client';

import { useId, type ReactNode } from 'react';

import { DetailItem } from '@/components/detail-list';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import { PROGRESS_EMPTY_VALUE } from './lesson-documentation-formatters';

type TextInputType = 'text' | 'number';

const visibilityOptions = [
    { value: 'staff_only', label: 'Tylko zespół szkoły' },
    { value: 'visible_to_student', label: 'Widoczna dla kursanta' },
    { value: 'manager_only', label: 'Tylko managerowie' },
] as const;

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
                <h3 id={headingId} className="text-sm font-bold">
                    {title}
                </h3>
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
}) => {
    const id = useId();
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label htmlFor={id} className="text-sm">
                {label}
            </Label>
            <Input
                id={id}
                type={type}
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error ? errorId : description ? descriptionId : undefined
                }
            />
            {description && (
                <p id={descriptionId} className="text-muted-foreground text-xs">
                    {description}
                </p>
            )}
            <FieldError id={errorId} message={error} />
        </div>
    );
};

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
}) => {
    const id = useId();
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label htmlFor={id} className="text-sm">
                {label}
            </Label>
            <Textarea
                id={id}
                value={value}
                rows={rows}
                onChange={(event) => onChange(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error ? errorId : description ? descriptionId : undefined
                }
            />
            {description && (
                <p id={descriptionId} className="text-muted-foreground text-xs">
                    {description}
                </p>
            )}
            <FieldError id={errorId} message={error} />
        </div>
    );
};

export const VisibilitySelectField = ({
    value,
    onChange,
    error,
}: {
    value: string;
    onChange: (value: string) => void;
    error?: string;
}) => {
    const id = useId();
    const labelId = `${id}-label`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label id={labelId} className="text-sm">
                Widoczność notatki
            </Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger
                    className="w-full"
                    aria-labelledby={labelId}
                    aria-describedby={error ? errorId : undefined}
                    aria-invalid={Boolean(error)}
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {visibilityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <FieldError id={errorId} message={error} />
        </div>
    );
};

export const ProgressRatingSelectField = ({
    value,
    onChange,
    error,
}: {
    value: string;
    onChange: (value: string) => void;
    error?: string;
}) => {
    const id = useId();
    const labelId = `${id}-label`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label id={labelId} className="text-sm">
                Ocena postępu
            </Label>
            <Select
                value={value || PROGRESS_EMPTY_VALUE}
                onValueChange={(nextValue) =>
                    onChange(
                        nextValue === PROGRESS_EMPTY_VALUE ? '' : nextValue,
                    )
                }
            >
                <SelectTrigger
                    className="w-full"
                    aria-labelledby={labelId}
                    aria-describedby={error ? errorId : undefined}
                    aria-invalid={Boolean(error)}
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={PROGRESS_EMPTY_VALUE}>
                        Bez oceny
                    </SelectItem>
                    {[1, 2, 3, 4, 5].map((rating) => (
                        <SelectItem key={rating} value={String(rating)}>
                            {rating}/5
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <FieldError id={errorId} message={error} />
        </div>
    );
};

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
