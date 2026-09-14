'use client';

import { History, ShieldCheck } from 'lucide-react';

import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { formatDateTime } from '@/lib/formatters/date';
import { type LessonDocumentationAuditLogResponse } from '@/lib/lesson/schemas/documentation';
import { formatCountPl } from '@/utils/pluralize-pl';

import { Section } from './lesson-documentation-fields';
import { formatSignatureMethod } from './lesson-documentation-formatters';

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

const formatAuditMetadataKey = (key: string): string => {
    switch (key) {
        case 'fields':
            return 'Pola';
        case 'signatureMethod':
            return 'Metoda podpisu';
        case 'alreadySigned':
            return 'Podpis istniał wcześniej';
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
            return key;
    }
};

const formatAuditMetadataValue = (key: string, value: unknown): string => {
    if (Array.isArray(value)) {
        return value.map((item) => String(item)).join(', ') || '-';
    }

    if (typeof value === 'boolean') return value ? 'tak' : 'nie';

    if (key === 'signatureMethod' && typeof value === 'string') {
        return formatSignatureMethod(value);
    }

    if (value == null || value === '') return '-';

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    return String(value);
};

const AuditMetadata = ({ metadata }: { metadata: Record<string, unknown> }) => {
    const entries = Object.entries(metadata);
    if (entries.length === 0) return null;

    return (
        <dl className="grid gap-2 sm:grid-cols-2">
            {entries.map(([key, value]) => (
                <div
                    key={key}
                    className="bg-muted/30 rounded-md border px-3 py-2"
                >
                    <dt className="text-muted-foreground text-xs font-normal">
                        {formatAuditMetadataKey(key)}
                    </dt>
                    <dd className="mt-1 text-sm font-bold break-words">
                        {formatAuditMetadataValue(key, value)}
                    </dd>
                </div>
            ))}
        </dl>
    );
};

export const LessonDocumentationAuditLogPanel = ({
    auditLog,
    pending,
    errorMessage,
    onRefresh,
}: {
    auditLog: LessonDocumentationAuditLogResponse | null;
    pending: boolean;
    errorMessage: string;
    onRefresh: () => void;
}) => {
    const items = auditLog?.items ?? [];

    return (
        <Section
            title="Historia zmian"
            description={[
                'Audyt pokazuje operacje na dokumentacji lekcji.',
                'Metadane nie zawierają treści prywatnych notatek ani danych wrażliwych.',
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
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={pending}
                        onClick={onRefresh}
                    >
                        Odśwież historię
                    </Button>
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
                        Brak wpisów audytu dla tej dokumentacji.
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
                                    {(item.ipAddress || item.userAgent) && (
                                        <p className="text-muted-foreground text-xs break-words">
                                            {item.ipAddress
                                                ? `IP: ${item.ipAddress}`
                                                : 'IP: -'}
                                            {item.userAgent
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
