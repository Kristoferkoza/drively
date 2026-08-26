import Link from 'next/link';

import {
    CalendarPlus,
    Car,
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

import { safeGet } from '@/utils/safeGet';

import type { OperationsInboxItem } from '../lib/operationsInboxSchemas';
import {
    getOperationsInboxActionLabel,
    getOperationsInboxBadgeVariant,
    getOperationsInboxEventTypeLabel,
    getOperationsInboxItemHref,
} from '../lib/operationsInboxSchemas';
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
    INSTRUCTOR_PROPOSAL_PENDING: UserRoundCog,
    LESSON_REQUIRES_SETTLEMENT: Wallet,
    EXAM_UPCOMING: GraduationCap,
    VEHICLE_DOCUMENT_EXPIRING: Car,
    STUDENT_WAITING_FOR_INSTRUCTOR: UserRoundCheck,
    STUDENT_WITHOUT_FIRST_LESSON: CalendarPlus,
    STAFF_CERTIFICATE_EXPIRING: IdCard,
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING: Stethoscope,
};

/**
 * One inbox row, shared by the dashboard card and the full list.
 *
 * The row follows the approved mockup: a square type icon on a wash, the title,
 * one meta line joining the people with the deadline, and exactly one call to
 * action naming the effect. A missed deadline promotes that action to the
 * primary button; everything else stays outlined, so red and weight both mean
 * "this one is actually late".
 */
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

    // A vehicle-document item has no student, instructor or owner (it is not
    // a person's row), so without this a school with several vehicles due on
    // the same date sees identical, indistinguishable rows (QA-MOBILE-019).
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
                                {item.dueAt ? (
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
                    {/* Urgency used to live only in the badge tint, and the
                        glyph that came with it is aria-hidden, so a screen
                        reader heard nothing and a colour-blind user saw one
                        chip. It gets a word (DESIGN.md §5). */}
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
