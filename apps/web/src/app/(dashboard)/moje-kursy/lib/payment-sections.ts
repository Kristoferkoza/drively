import { BRAND_NAME } from '@/lib/brand';
import { formatMoney } from '@/lib/formatters/money';
import { getCoursePaymentStatusLabel } from '@/lib/status/payments';

import type { MyCourse } from './schemas';

interface PaymentRow {
    label: string;
    value: string;
}

interface CoursePaymentSections {
    /** The checkout paid through the platform, null for a course the school entered itself. */
    initial: PaymentRow[] | null;
    /** What the office agreed and ticked off as it arrived. */
    schedule: PaymentRow[] | null;
}

// Two records, two labelled blocks: a refund of the first payment must not read
// as part of an instalment that is overdue today.
export const getCoursePaymentSections = (
    payment: MyCourse['payment'],
    installments: MyCourse['installments'],
): CoursePaymentSections => ({
    initial: payment
        ? [
              {
                  label: 'Status',
                  value: getCoursePaymentStatusLabel(payment.status),
              },
              {
                  label: `Zapłacono w ${BRAND_NAME}`,
                  value: formatMoney(payment.amount),
              },
              ...(payment.refundedAmount > 0
                  ? [
                        {
                            label: 'Zwrócono',
                            value: formatMoney(payment.refundedAmount),
                        },
                    ]
                  : []),
          ]
        : null,
    schedule:
        installments.installments.length > 0
            ? [
                  {
                      label: 'Uzgodniono',
                      value: formatMoney(installments.totalAmount),
                  },
                  {
                      label: 'Wpłacono',
                      value: formatMoney(installments.paidAmount),
                  },
                  {
                      label: 'Pozostało',
                      value: formatMoney(installments.outstandingAmount),
                  },
              ]
            : null,
});
