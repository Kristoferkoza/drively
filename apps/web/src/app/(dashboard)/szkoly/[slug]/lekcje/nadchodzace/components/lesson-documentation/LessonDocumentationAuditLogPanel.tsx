'use client';

import { History, ShieldCheck } from 'lucide-react';

import { DetailItem, DetailList } from '@/components/detail-list';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';

import { formatDateTime } from '@/lib/formatters/date';
import { type LessonDocumentationAuditLogResponse } from '@/lib/lesson/schemas/documentation';
import { formatCountPl } from '@/utils/pluralize-pl';

import { Section } from './lesson-documentation-fields';
import {
    formatExportFormat,
    formatSignatureMethod,
    isServerFetchUserAgent,
} from './lesson-documentation-formatters';

// A plain read, and any action the backend gains before this table does, falls
// to the neutral variant. The badge text is the backend's own label, so an
// unrecognised action still reads correctly, only without its own colour.
const AUDIT_ACTION_VARIANTS = new Map<string, BadgeVariant>([
    ['official_entry_updated', 'pending'],
    ['teaching_note_updated', 'pending'],
    ['instructor_signed', 'success'],
    ['student_signature_confirmed', 'success'],
    ['locked', 'success'],
    ['amendment_requested', 'warning'],
    ['amendment_approved', 'success'],
    ['amendment_rejected', 'destructive'],
    ['official_entry_exported', 'success'],
    ['official_entry_destroyed', 'destructive'],
    ['lesson_scheduled_backdated', 'warning'],
]);

const getAuditActionVariant = (action: string): BadgeVariant =>
    AUDIT_ACTION_VARIANTS.get(action) ?? 'default';

// A key without a label is a backend detail with no meaning for the reader, so it is hidden.
const formatAuditMetadataKey = (key: string): string | null => {
    switch (key) {
        case 'fields':
            return 'Pola';
        case 'signatureMethod':
            return 'Metoda podpisu';
        case 'alreadySigned':
            return 'Wpis był już podpisany';
        case 'alreadyLocked':
            return 'Wpis był już zablokowany';
        case 'retentionMonths':
            return 'Okres przechowywania (mies.)';
        case 'teachingNoteVisible':
            return 'Notatka widoczna w odczycie';
        case 'officialEntryVisible':
            return 'Wpis oficjalny widoczny w odczycie';
        case 'amendmentUuid':
            return 'Identyfikator korekty';
        case 'fieldName':
            return 'Pole korekty';
        case 'source':
            return 'Źródło zdarzenia';
        case 'format':
            return 'Format';
        case 'containsTeachingNotes':
            return 'Zawiera notatki instruktorskie';
        case 'containsPrivateNotes':
            return 'Zawiera notatki prywatne';
        case 'amendmentCount':
            return 'Liczba korekt';
        // An approved correction may push the day over the § 11 cap. It is
        // approved anyway, because the card documents a drive that happened,
        // so these four keys are the trace it leaves instead.
        case 'dailyLimitExceeded':
            return 'Przekroczony dzienny limit jazd';
        case 'dailyLimitDate':
            return 'Dzień przekroczenia';
        case 'dailyLimitHours':
            return 'Dzienny limit';
        case 'dailyDocumentedHours':
            return 'Udokumentowane tego dnia';
        default:
            return null;
    }
};

const hasDevice = (userAgent: string): boolean =>
    Boolean(userAgent) && !isServerFetchUserAgent(userAgent);

const formatAuditMetadataValue = (key: string, value: unknown): string => {
    if (Array.isArray(value)) {
        return value.map((item) => String(item)).join(', ') || '-';
    }

    if (typeof value === 'boolean') return value ? 'tak' : 'nie';

    if (key === 'signatureMethod' && typeof value === 'string') {
        return formatSignatureMethod(value);
    }

    if (key === 'format' && typeof value === 'string') {
        return formatExportFormat(value);
    }

    if (value == null || value === '') return '-';

    if (typeof value === 'string' || typeof value === 'number') {
        return String(value);
    }

    return JSON.stringify(value);
};

const AuditMetadata = ({ metadata }: { metadata: Record<string, unknown> }) => {
    const entries = Object.entries(metadata).flatMap(([key, value]) => {
        const label = formatAuditMetadataKey(key);
        return label ? [{ key, label, value }] : [];
    });
    if (entries.length === 0) return null;

    return (
        <DetailList columns={2}>
            {entries.map(({ key, label, value }) => (
                <DetailItem
                    key={key}
                    label={label}
                    className="bg-muted/30 rounded-md border px-3 py-2"
                    labelClassName="font-normal"
                    valueClassName="mt-1 text-sm font-bold break-words"
                >
                    {formatAuditMetadataValue(key, value)}
                </DetailItem>
            ))}
        </DetailList>
    );
};

export const LessonDocumentationAuditLogPanel = ({
    auditLog,
    pending,
    errorMessage,
}: {
    auditLog: LessonDocumentationAuditLogResponse | null;
    pending: boolean;
    errorMessage: string;
}) => {
    const items = auditLog?.items ?? [];

    return (
        <Section
            title="Historia zmian"
            description={[
                'Historia zmian pokazuje, kto i kiedy zmieniał dokumentację lekcji.',
                'Nie zawiera treści prywatnych notatek ani danych wrażliwych.',
            ].join(' ')}
        >
            <div className="bg-card rounded-md border p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold">
                        <History className="size-4" aria-hidden="true" />
                        {auditLog
                            ? `${formatCountPl(auditLog.totalCount, {
                                  one: 'wpis',
                                  few: 'wpisy',
                                  many: 'wpisów',
                              })} w historii`
                            : 'Historia zmian'}
                    </div>
                </div>

                {pending && (
                    <div className="text-muted-foreground mt-3 flex items-center gap-2 text-sm">
                        <Spinner />
                        Pobieranie historii zmian...
                    </div>
                )}

                {errorMessage && (
                    <p
                        className="text-muted-foreground mt-3 text-sm"
                        role="status"
                    >
                        {errorMessage}
                    </p>
                )}

                {!pending && !errorMessage && items.length === 0 && (
                    <p className="text-muted-foreground mt-3 text-sm">
                        Historia zmian tej dokumentacji jest pusta.
                    </p>
                )}

                {items.length > 0 && (
                    <ol className="mt-4 space-y-3">
                        {items.map((item) => (
                            <li
                                key={item.uuid}
                                className="bg-muted/20 rounded-md border p-3"
                            >
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="space-y-1">
                                        <Badge
                                            variant={getAuditActionVariant(
                                                item.action,
                                            )}
                                            icon={ShieldCheck}
                                        >
                                            {item.actionLabel}
                                        </Badge>
                                        <p className="text-sm font-bold">
                                            {item.actorName || 'System'}
                                        </p>
                                        {item.membershipPosition && (
                                            <p className="text-muted-foreground text-xs">
                                                {item.membershipPosition}
                                            </p>
                                        )}
                                    </div>
                                    <time
                                        className="text-muted-foreground text-xs"
                                        dateTime={item.createdAt.toISOString()}
                                    >
                                        {formatDateTime(item.createdAt)}
                                    </time>
                                </div>
                                <div className="mt-3 space-y-3">
                                    <AuditMetadata metadata={item.metadata} />
                                    {(item.ipAddress ||
                                        hasDevice(item.userAgent)) && (
                                        <p className="text-muted-foreground text-xs break-words">
                                            {item.ipAddress
                                                ? `IP: ${item.ipAddress}`
                                                : 'IP: -'}
                                            {hasDevice(item.userAgent)
                                                ? ` · Urządzenie: ${item.userAgent}`
                                                : ''}
                                        </p>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </Section>
    );
};
