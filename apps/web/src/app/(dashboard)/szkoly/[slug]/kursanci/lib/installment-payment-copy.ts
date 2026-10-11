import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';

/** Recording a payment names the amount and the instalment before it happens. */
export const getRecordPaymentCopy = (installment: {
    amount: number;
    dueOn: Date;
    note: string;
}) => {
    const due = `z terminem ${formatDate(installment.dueOn)}`;
    const which = installment.note.trim()
        ? `„${installment.note.trim()}” ${due}`
        : due;

    return {
        title: `Odnotować wpłatę ${formatMoney(installment.amount)}?`,
        description: `Rata ${which} zostanie oznaczona jako opłacona dzisiaj. Gdyby wpłata była odnotowana przez pomyłkę, można ją cofnąć.`,
    };
};
