import {
    CheckCircle2,
    CircleDashed,
    ClipboardCheck,
    XCircle,
} from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { cn } from '@/lib/cn';
import type {
    CourseReadiness,
    CourseReadinessItemStatus,
} from '@/lib/course-readiness/schemas';
import {
    getDocumentStatusLabel,
    getDocumentStatusVariant,
} from '@/lib/status/documents';
import {
    getReadinessItemStatusLabel,
    getReadinessItemStatusVariant,
} from '@/lib/status/readiness';
import type { FormState } from '@/types/formState';

import { CourseDocumentUploadForm } from './CourseDocumentUploadForm';
import { CourseReadinessBadge } from './CourseReadinessBadge';

interface CourseReadinessCardProps {
    readiness: CourseReadiness;
    editable?: boolean;
    formAction?: (formData: FormData) => Promise<void>;
    uploadDocumentAction?: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

interface ReadinessCheckboxProps {
    id: string;
    name: string;
    label: string;
    defaultChecked: boolean;
    description?: string;
}

const ReadinessStatusIcon = ({
    status,
}: {
    status: CourseReadinessItemStatus;
}) => {
    if (status === 'COMPLETED') {
        return (
            <CheckCircle2
                className="size-4 shrink-0 text-green-600"
                aria-hidden="true"
            />
        );
    }

    if (status === 'NOT_REQUIRED') {
        return (
            <CircleDashed
                className="text-muted-foreground size-4 shrink-0"
                aria-hidden="true"
            />
        );
    }

    return (
        <XCircle
            className="size-4 shrink-0 text-amber-600"
            aria-hidden="true"
        />
    );
};

const ReadinessCheckbox = ({
    id,
    name,
    label,
    defaultChecked,
    description,
}: ReadinessCheckboxProps) => (
    <div className="rounded-lg border p-3">
        <div className="flex items-start gap-3">
            <input
                id={id}
                name={name}
                type="checkbox"
                defaultChecked={defaultChecked}
                className="border-input mt-1 size-4 rounded"
            />
            <div className="space-y-1">
                <Label htmlFor={id} className="leading-tight">
                    {label}
                </Label>
                {description ? (
                    <p className="text-muted-foreground text-xs">
                        {description}
                    </p>
                ) : null}
            </div>
        </div>
    </div>
);

export const CourseReadinessCard = ({
    readiness,
    editable = false,
    formAction,
    uploadDocumentAction,
}: CourseReadinessCardProps) => (
    <Card>
        <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <ClipboardCheck
                            className="size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <CardTitle>Wymagania formalne</CardTitle>
                    </div>
                    <p className="text-muted-foreground text-sm">
                        Checklistę można traktować jako praktyczny tracker
                        gotowości kursanta do egzaminów.
                    </p>
                </div>
                <CourseReadinessBadge
                    status={readiness.status}
                    label={readiness.badgeLabel}
                />
            </div>
            {readiness.updatedAt ? (
                <p className="text-muted-foreground text-xs">
                    Ostatnia aktualizacja:{' '}
                    <DateTime date={readiness.updatedAt} format="datetime" />
                </p>
            ) : null}
        </CardHeader>

        <CardContent className="space-y-5">
            <div className="grid gap-2">
                {readiness.items.map((item) => (
                    <div
                        key={item.key}
                        className={cn(
                            'flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between',
                            item.status === 'COMPLETED' && 'bg-green-50/70',
                            item.status === 'MISSING' && 'bg-amber-50/70',
                        )}
                    >
                        <div className="flex gap-3">
                            <ReadinessStatusIcon status={item.status} />
                            <div className="space-y-1">
                                <div className="text-sm font-bold">
                                    {item.label}
                                </div>
                                {item.description ? (
                                    <p className="text-muted-foreground text-xs">
                                        {item.description}
                                    </p>
                                ) : null}
                            </div>
                        </div>
                        <Badge
                            variant={getReadinessItemStatusVariant(item.status)}
                            showIcon={false}
                            className="w-fit"
                        >
                            {getReadinessItemStatusLabel(item.status)}
                        </Badge>
                    </div>
                ))}
            </div>

            {readiness.documents.length > 0 ? (
                <div className="space-y-3 rounded-xl border p-4">
                    <h3 className="text-sm font-bold">
                        Dokumenty do dostarczenia
                    </h3>
                    <div className="space-y-2">
                        {readiness.documents.map((document) => (
                            <div
                                key={document.uuid}
                                className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="space-y-1">
                                    <div className="text-sm font-bold">
                                        {document.typeLabel}
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        {document.typeDescription}
                                    </p>
                                    {document.latestAttachment ? (
                                        <p className="text-muted-foreground text-xs">
                                            Ostatni plik:{' '}
                                            <a
                                                href={
                                                    document.latestAttachment
                                                        .url
                                                }
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-bold underline-offset-4 hover:underline"
                                            >
                                                {
                                                    document.latestAttachment
                                                        .originalFilename
                                                }
                                            </a>
                                        </p>
                                    ) : null}
                                    {document.note ? (
                                        <p className="text-xs">
                                            Notatka: {document.note}
                                        </p>
                                    ) : null}
                                </div>
                                <div className="space-y-2 sm:min-w-56">
                                    <Badge
                                        variant={getDocumentStatusVariant(
                                            document.status,
                                        )}
                                        showIcon={false}
                                        className="w-fit"
                                    >
                                        {getDocumentStatusLabel(
                                            document.status,
                                        )}
                                    </Badge>
                                    {uploadDocumentAction &&
                                    document.status !== 'ACCEPTED' ? (
                                        <CourseDocumentUploadForm
                                            documentUuid={document.uuid}
                                            uploadAction={uploadDocumentAction}
                                            compact
                                        />
                                    ) : null}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            {readiness.notes ? (
                <div className="rounded-xl border p-4">
                    <h3 className="text-sm font-bold">Notatka szkoły</h3>
                    <p className="text-muted-foreground mt-2 text-sm">
                        {readiness.notes}
                    </p>
                </div>
            ) : null}

            {editable && formAction ? (
                <form
                    action={formAction}
                    className="space-y-4 rounded-xl border p-4"
                >
                    <div className="space-y-2">
                        <Label htmlFor="pkkNumber">Numer PKK</Label>
                        <Input
                            id="pkkNumber"
                            name="pkkNumber"
                            defaultValue={readiness.manual.pkkNumber}
                            placeholder="np. PKK-123456"
                        />
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                        <ReadinessCheckbox
                            id="pkkCompleted"
                            name="pkkCompleted"
                            label="PKK uzupełnione"
                            defaultChecked={readiness.manual.pkkCompleted}
                        />
                        <ReadinessCheckbox
                            id="medicalCertificateCompleted"
                            name="medicalCertificateCompleted"
                            label="Orzeczenie lekarskie dostarczone"
                            defaultChecked={
                                readiness.manual.medicalCertificateCompleted
                            }
                        />
                        <ReadinessCheckbox
                            id="guardianConsentCompleted"
                            name="guardianConsentCompleted"
                            label="Zgoda rodzica/opiekuna dostarczona"
                            defaultChecked={
                                readiness.manual.guardianConsentCompleted
                            }
                            description={
                                readiness.guardianConsentRequired
                                    ? 'Ten kursant jest niepełnoletni.'
                                    : 'Pole opcjonalne dla pełnoletniego kursanta.'
                            }
                        />
                        {readiness.psychologicalCertificateRequired ? (
                            <ReadinessCheckbox
                                id="psychologicalCertificateCompleted"
                                name="psychologicalCertificateCompleted"
                                label="Orzeczenie psychologiczne dostarczone"
                                defaultChecked={
                                    readiness.manual
                                        .psychologicalCertificateCompleted
                                }
                            />
                        ) : null}
                        <ReadinessCheckbox
                            id="theoryCompleted"
                            name="theoryCompleted"
                            label="Teoria ukończona w OSK"
                            defaultChecked={readiness.manual.theoryCompleted}
                        />
                        <ReadinessCheckbox
                            id="theoryPassedInWord"
                            name="theoryPassedInWord"
                            label="Teoria zdana samodzielnie w WORD"
                            defaultChecked={readiness.manual.theoryPassedInWord}
                        />
                        <ReadinessCheckbox
                            id="firstAidCompleted"
                            name="firstAidCompleted"
                            label="Pierwsza pomoc ukończona"
                            defaultChecked={readiness.manual.firstAidCompleted}
                        />
                        <ReadinessCheckbox
                            id="internalExamRequired"
                            name="internalExamRequired"
                            label="Szkoła wymaga egzaminu wewnętrznego"
                            defaultChecked={
                                readiness.manual.internalExamRequired
                            }
                        />
                        <ReadinessCheckbox
                            id="internalTheoryExamPassed"
                            name="internalTheoryExamPassed"
                            label="Egzamin wewnętrzny teoretyczny zdany"
                            defaultChecked={
                                readiness.manual.internalTheoryExamPassed
                            }
                        />
                        <ReadinessCheckbox
                            id="internalPracticalExamPassed"
                            name="internalPracticalExamPassed"
                            label="Egzamin wewnętrzny praktyczny zdany"
                            defaultChecked={
                                readiness.manual.internalPracticalExamPassed
                            }
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notatka szkoły</Label>
                        <Textarea
                            id="notes"
                            name="notes"
                            defaultValue={readiness.notes}
                            rows={4}
                            placeholder="Dodaj informację dla pracowników szkoły..."
                        />
                    </div>

                    <Button type="submit">Zapisz checklistę</Button>
                </form>
            ) : null}
        </CardContent>
    </Card>
);
