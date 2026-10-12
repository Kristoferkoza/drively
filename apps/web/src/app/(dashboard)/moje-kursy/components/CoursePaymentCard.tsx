import { CreditCard } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { NoticeBox } from '@/components/NoticeBox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { myCourseRoutes } from '@/lib/routes';
import { getCoursePaymentStatusLabel } from '@/lib/status/payments';

import { COURSE_PAYMENT_ANCHOR } from '../lib/course-paths';
import {
    getCoursePaymentNote,
    getOverdueInstallmentNote,
} from '../lib/payment-note';
import { getCoursePaymentSections } from '../lib/payment-sections';
import type { MyCourse } from '../lib/schemas';
import { CourseInfoStat } from './CourseInfoStat';

interface CoursePaymentCardProps {
    courseUuid: string;
    payment: MyCourse['payment'];
    installments: MyCourse['installments'];
}

const PaymentBlock = ({
    title,
    rows,
    children,
}: {
    title: string;
    rows: { label: string; value: string }[];
    children?: React.ReactNode;
}) => (
    <section className="space-y-2 rounded-md border p-3">
        <Heading level={3} size="label">
            {title}
        </Heading>
        {rows.map((row) => (
            <CourseInfoStat
                key={row.label}
                icon={CreditCard}
                label={row.label}
                value={row.value}
            />
        ))}
        {children}
    </section>
);

// The course's only place for payment: the header and the list card show the
// course status alone.
export const CoursePaymentCard = ({
    courseUuid,
    payment,
    installments,
}: CoursePaymentCardProps) => {
    const { initial, schedule } = getCoursePaymentSections(
        payment,
        installments,
    );
    // A refused payment says it first; otherwise an overdue instalment does.
    const note =
        (payment ? getCoursePaymentNote(payment.status) : null) ??
        getOverdueInstallmentNote(installments);

    return (
        <Card id={COURSE_PAYMENT_ANCHOR} className="scroll-mt-6">
            <CardHeader>
                <IconText icon={CreditCard} iconTone="primary">
                    <CardTitle>Płatność</CardTitle>
                </IconText>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
                {note && (
                    <NoticeBox
                        variant="warning"
                        size="sm"
                        title={note.title}
                        description={note.description}
                        actionText="Napisz do szkoły"
                        actionHref={myCourseRoutes.detailsMessages.format({
                            courseUuid,
                        })}
                    />
                )}

                {initial && (
                    <PaymentBlock title="Płatność początkowa" rows={initial} />
                )}

                {schedule && (
                    <PaymentBlock title="Raty" rows={schedule}>
                        <ul className="space-y-1 border-t pt-3">
                            {installments.installments.map((installment) => (
                                <li
                                    key={installment.uuid}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <span className="text-muted-foreground">
                                        {formatDate(installment.dueOn)}
                                    </span>
                                    <span className="tabular-nums">
                                        {formatMoney(installment.amount)}
                                    </span>
                                    <span
                                        className={
                                            installment.isOverdue
                                                ? 'text-danger-text'
                                                : 'text-muted-foreground'
                                        }
                                    >
                                        {installment.isPaid
                                            ? 'wpłacono'
                                            : installment.isOverdue
                                              ? 'po terminie'
                                              : 'do zapłaty'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </PaymentBlock>
                )}

                {!initial && !schedule && (
                    <CourseInfoStat
                        icon={CreditCard}
                        label="Status"
                        value={getCoursePaymentStatusLabel('MISSING')}
                    />
                )}
            </CardContent>
        </Card>
    );
};
