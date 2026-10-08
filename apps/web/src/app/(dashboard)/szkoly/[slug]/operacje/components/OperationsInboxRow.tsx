import Link from 'next/link';

import {
    CalendarPlus,
    Car,
    FilePenLine,
    FileText,
    GraduationCap,
    IdCard,
    Inbox,
    PenLine,
    Stethoscope,
    UserRoundCheck,
    UserRoundCog,
    Wallet,
    type LucideIcon,
} from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatCountPl } from '@/utils/pluralize-pl';
import { safeGet } from '@/utils/safe-get';

import { getDocumentationCaseTiming } from '../lib/operations-inbox-params';
import type { OperationsInboxItem } from '../lib/schemas';
import {
    getOperationsInboxActionLabel,
    getOperationsInboxBadgeVariant,
    getOperationsInboxEventTypeLabel,
    getOperationsInboxItemHref,
} from '../lib/schemas';
import { OperationsInboxAssignAction } from './OperationsInboxAssignAction';

/** Square wash tile holding the case-type glyph. */
const OperationsInboxTypeIcon = ({ icon: Icon }: { icon: LucideIcon }) => (
    <span
        className="text-info-text flex size-8 shrink-0 items-center justify-center rounded-md bg-blue-600/10"
        aria-hidden="true"
    >
        <Icon className="size-4" />
    </span>
);

const OPERATIONS_INBOX_EVENT_TYPE_ICONS: Record<string, LucideIcon> = {
    LESSON_DOCUMENTATION_MISSING: FileText,
    LESSON_SIGNATURE_MISSING: PenLine,
    LESSON_AMENDMENT_PENDING: FilePenLine,
    INSTRUCTOR_PROPOSAL_PENDING: UserRoundCog,
    LESSON_REQUIRES_SETTLEMENT: Wallet,
    EXAM_UPCOMING: GraduationCap,
    VEHICLE_DOCUMENT_EXPIRING: Car,
    STUDENT_WAITING_FOR_INSTRUCTOR: UserRoundCheck,
    STUDENT_WITHOUT_FIRST_LESSON: CalendarPlus,
    STAFF_CERTIFICATE_EXPIRING: IdCard,
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: Stethoscope,
};

// A missed deadline promotes the call to action to the primary button, so red
// and weight both mean this one is actually late.
export const OperationsInboxRow = ({
    item,
    schoolSlug,
}: {
    item: OperationsInboxItem;
    schoolSlug: string;
}) => {
    const href = getOperationsInboxItemHref(item, schoolSlug);
    const isOverdue = item.bucket === 'OVERDUE';
    const typeIcon =
        safeGet(OPERATIONS_INBOX_EVENT_TYPE_ICONS, item.eventType) ?? Inbox;
    const hasAssignAction =
        item.eventType === 'STUDENT_WAITING_FOR_INSTRUCTOR' ||
        item.eventType === 'STUDENT_WITHOUT_FIRST_LESSON';
    const documentation =
        item.eventType === 'LESSON_DOCUMENTATION_MISSING' ||
        item.eventType === 'LESSON_SIGNATURE_MISSING'
            ? getDocumentationCaseTiming(item, new Date())
            : null;

    // A vehicle-document item has no student, instructor or owner (it is not
    // a person's row), so without this a school with several vehicles due on
    // the same date sees identical, indistinguishable rows.
    const vehicleLabel = item.vehicle
        ? [item.vehicle.brand, item.vehicle.model].filter(Boolean).join(' ') +
          (item.vehicle.registrationNumber
              ? ` (${item.vehicle.registrationNumber})`
              : '')
        : null;

    const people = [
        item.student && `Kursant: ${item.student.name}`,
        item.instructor &&
            `${
                item.eventType === 'STUDENT_WAITING_FOR_INSTRUCTOR'
                    ? 'Preferowany'
                    : 'Instruktor'
            }: ${item.instructor.name}`,
        item.owner && `Odpowiedzialny: ${item.owner.name}`,
        vehicleLabel && `Pojazd: ${vehicleLabel}`,
    ].filter(Boolean) as string[];

    return (
        <div className="bg-muted/50 space-y-3 rounded-md px-4 py-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                    <OperationsInboxTypeIcon icon={typeIcon} />
                    <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-bold">
                            {item.title}
                        </p>
                        <p className="text-muted-foreground text-xs">
                            {people.length > 0 && (
                                <span className="wrap-break-word">
                                    {people.join(' · ')}
                                    {' · '}
                                </span>
                            )}
                            <span className="tabular-nums">
                                {documentation?.lessonDay ? (
                                    <>
                                        Jazda z{' '}
                                        <DateTime
                                            date={documentation.lessonDay}
                                            format="date"
                                        />
                                        {documentation.daysLate > 0 &&
                                            ` · ${formatCountPl(documentation.daysLate, { one: 'dzień', few: 'dni', many: 'dni' })} po terminie`}
                                    </>
                                ) : item.dueAt ? (
                                    <DateTime
                                        date={item.dueAt}
                                        format="datetime"
                                    />
                                ) : (
                                    'Bez terminu'
                                )}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <Badge
                        variant={getOperationsInboxBadgeVariant(item)}
                        className="w-fit"
                    >
                        {getOperationsInboxEventTypeLabel(item.eventType)}
                    </Badge>
                    {/* Urgency gets a word, not only a tint and an aria-hidden glyph (DESIGN.md §5). */}
                    {item.urgent && (
                        <Badge variant="destructive" className="w-fit">
                            Pilne
                        </Badge>
                    )}
                </div>
            </div>

            {hasAssignAction ? (
                <OperationsInboxAssignAction
                    item={item}
                    schoolSlug={schoolSlug}
                />
            ) : href ? (
                <Button
                    asChild
                    size="sm"
                    variant={isOverdue ? 'default' : 'outline'}
                    className="w-full sm:w-auto"
                >
                    <Link href={href}>
                        {getOperationsInboxActionLabel(item.eventType)}
                    </Link>
                </Button>
            ) : null}
        </div>
    );
};
