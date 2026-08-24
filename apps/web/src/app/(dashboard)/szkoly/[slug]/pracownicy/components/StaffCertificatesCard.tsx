'use client';

import { useState, useTransition } from 'react';

import { CalendarClock, Save } from 'lucide-react';
import { toast } from 'sonner';

import { DatePicker } from '@/components/date-picker';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';

import { formatDaysPl } from '@/utils/pluralizePl';

import { updateStaffCertificatesAction } from '../lib/certificateActions';

const EXPIRY_WARNING_DAYS = 30;

type CertificateKey =
    | 'medicalExamValidUntil'
    | 'psychologicalExamValidUntil'
    | 'instructorLicenceValidUntil';

type CertificateRow = {
    key: CertificateKey;
    label: string;
    validUntil: Date | null;
};

const daysUntil = (date: Date) =>
    Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

const statusFor = (validUntil: Date | null) => {
    if (!validUntil) {
        return { label: 'Nieprowadzone', variant: 'secondary' as const };
    }
    const days = daysUntil(validUntil);
    if (days < 0)
        return { label: 'Po terminie', variant: 'destructive' as const };
    if (days === 0) return { label: 'Dziś', variant: 'warning' as const };
    if (days <= EXPIRY_WARNING_DAYS) {
        return {
            label: `Za ${formatDaysPl(days)}`,
            variant: 'warning' as const,
        };
    }
    return { label: 'Ważne', variant: 'success' as const };
};

// `dateSchema` (`@/lib/schemas/transforms`) parses the backend's ISO date as
// UTC midnight (`new Date('2027-01-15')`), so round-tripping through the
// DatePicker's `yyyy-MM-dd` wire format has to read the UTC calendar date
// back, not the browser's local one: a visitor west of UTC reading local time
// would otherwise see, and resave, the day before.
const toDateInputValue = (date: Date | null): string =>
    date ? date.toISOString().slice(0, 10) : '';

const parseDateInputValue = (value: string): Date | null =>
    value ? new Date(`${value}T00:00:00Z`) : null;

interface StaffCertificatesCardProps {
    schoolSlug: string;
    staffUuid: string;
    medicalExamValidUntil: Date | null;
    psychologicalExamValidUntil: Date | null;
    instructorLicenceValidUntil: Date | null;
    canEdit: boolean;
}

/**
 * Instructor certificate expiry dates (L26-KAD-01).
 *
 * An instructor stops being allowed to teach the day one of these lapses, so
 * the card states the deadline and how close it is. A school that does not
 * track a date sees "not tracked" rather than a false alarm.
 *
 * Recording your own medical exam date cannot escalate your own access, so
 * unlike the permission and branch editors on this same page (QA-WEB-044)
 * there is no self-edit guard here: a solo owner-instructor school can keep
 * its own deadlines current without a second admin.
 *
 * Takes the three dates directly rather than the whole staff record: this is
 * a client component, and everything it receives is serialized into the
 * page's flight payload and reaches the browser, including fields (lesson
 * notes, student contact details) this card never renders.
 */
export const StaffCertificatesCard = ({
    schoolSlug,
    staffUuid,
    medicalExamValidUntil,
    psychologicalExamValidUntil,
    instructorLicenceValidUntil,
    canEdit,
}: StaffCertificatesCardProps) => {
    const rows: CertificateRow[] = [
        {
            key: 'medicalExamValidUntil',
            label: 'Badania lekarskie',
            validUntil: medicalExamValidUntil,
        },
        {
            key: 'psychologicalExamValidUntil',
            label: 'Badania psychologiczne',
            validUntil: psychologicalExamValidUntil,
        },
        {
            key: 'instructorLicenceValidUntil',
            label: 'Legitymacja instruktora',
            validUntil: instructorLicenceValidUntil,
        },
    ];

    const initialDraft: Record<CertificateKey, string> = {
        medicalExamValidUntil: toDateInputValue(medicalExamValidUntil),
        psychologicalExamValidUntil: toDateInputValue(
            psychologicalExamValidUntil,
        ),
        instructorLicenceValidUntil: toDateInputValue(
            instructorLicenceValidUntil,
        ),
    };

    const [draft, setDraft] =
        useState<Record<CertificateKey, string>>(initialDraft);
    const [saving, startSaving] = useTransition();

    const dirty = rows.some((row) => draft[row.key] !== initialDraft[row.key]);

    const handleSave = () => {
        startSaving(async () => {
            const result = await updateStaffCertificatesAction(
                schoolSlug,
                staffUuid,
                {
                    medicalExamValidUntil: draft.medicalExamValidUntil || null,
                    psychologicalExamValidUntil:
                        draft.psychologicalExamValidUntil || null,
                    instructorLicenceValidUntil:
                        draft.instructorLicenceValidUntil || null,
                },
            );
            if (result.success) toast.success(result.message);
            else
                toast.error(
                    result.message ??
                        'Nie udało się zapisać terminów ważności.',
                );
        });
    };

    if (!canEdit) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Uprawnienia i ważności</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {rows.map((row) => {
                        const status = statusFor(row.validUntil);
                        return (
                            <div
                                key={row.key}
                                className="flex flex-wrap items-center justify-between gap-2"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm">
                                        {row.label}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        {row.validUntil ? (
                                            <>
                                                ważne do{' '}
                                                <DateTime
                                                    date={row.validUntil}
                                                    format="date"
                                                />
                                            </>
                                        ) : (
                                            'termin nieodnotowany'
                                        )}
                                    </p>
                                </div>
                                <Badge variant={status.variant}>
                                    {status.label}
                                </Badge>
                            </div>
                        );
                    })}
                    <p className="text-muted-foreground flex items-start gap-2 text-xs">
                        <CalendarClock
                            className="mt-0.5 size-3 shrink-0"
                            aria-hidden="true"
                        />
                        Kończące się terminy trafiają do skrzynki spraw
                        operacyjnych.
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Uprawnienia i ważności</CardTitle>
                <CardDescription>
                    Zmiana obowiązuje od razu. Termin bez daty pokazuje się jako
                    nieprowadzony i nie trafia do skrzynki spraw operacyjnych.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {rows.map((row) => {
                    const status = statusFor(
                        parseDateInputValue(draft[row.key]),
                    );
                    return (
                        <div key={row.key} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <Label
                                    htmlFor={`certificate-${row.key}`}
                                    className="font-normal"
                                >
                                    {row.label}
                                </Label>
                                <Badge variant={status.variant}>
                                    {status.label}
                                </Badge>
                            </div>
                            <DatePicker
                                id={`certificate-${row.key}`}
                                mode="single"
                                value={draft[row.key]}
                                onValueChange={(value) =>
                                    setDraft((current) => ({
                                        ...current,
                                        [row.key]: value,
                                    }))
                                }
                                disabled={saving}
                                placeholder="Wybierz datę"
                            />
                        </div>
                    );
                })}

                <Button
                    type="button"
                    className="w-full"
                    icon={Save}
                    loading={saving}
                    disabled={!dirty}
                    onClick={handleSave}
                >
                    Zapisz terminy ważności
                </Button>
            </CardContent>
        </Card>
    );
};
