import { CreditCard } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatMoney } from '@/lib/formatters/money';
import {
    getCoursePaymentStatusLabel,
    type PaymentStatus,
} from '@/lib/status/payments';

import type { MyCourse } from '../lib/schemas';
import { CourseInfoStat } from './CourseInfoStat';

interface CoursePaymentCardProps {
    payment: MyCourse['payment'];
    paymentStatus: PaymentStatus;
}

export const CoursePaymentCard = ({
    payment,
    paymentStatus,
}: CoursePaymentCardProps) => (
    <Card>
        <CardHeader>
            <IconText icon={CreditCard} iconTone="primary">
                <CardTitle>Płatność</CardTitle>
            </IconText>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
            <CourseInfoStat
                icon={CreditCard}
                label="Status"
                value={getCoursePaymentStatusLabel(paymentStatus)}
            />
            <CourseInfoStat
                icon={CreditCard}
                label="Kwota"
                value={payment ? formatMoney(payment.amount) : '-'}
            />
            {payment && payment.refundedAmount > 0 && (
                <CourseInfoStat
                    icon={CreditCard}
                    label="Zwrócono"
                    value={formatMoney(payment.refundedAmount)}
                />
            )}
        </CardContent>
    </Card>
);
