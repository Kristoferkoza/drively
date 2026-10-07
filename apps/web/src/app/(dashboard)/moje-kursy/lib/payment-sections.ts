import { BRAND_NAME } from '@/lib/brand';
import { formatInstallmentCoverage } from '@/lib/course-installments';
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

// Two labelled blocks: the checkout keeps its own status and refund, and the schedule
// block states the course's totals, so a refund never reads as an overdue instalment.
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
                  ...(installments.totalAmount > 0
                      ? [
                            {
                                label: 'Raty pokrywają',
                                value: formatInstallmentCoverage(installments),
                            },
                        ]
                      : []),
              ]
            : null,
});
