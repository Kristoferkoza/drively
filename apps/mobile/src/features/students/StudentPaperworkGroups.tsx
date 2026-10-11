import { View } from 'react-native';

import { Badge, Group, Row, Text, mapRows } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';

import { type StudentDetail as Student } from './api';
import {
    countBlockingFormalities,
    documentStatus,
    isMoneyWithheld,
    paymentStatus,
    sortFormalities,
} from './formalities';

type Document = Student['documents'][number];

type Tone = 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';

// The count covers required documents only, so an absent optional document does
// not read as an incomplete file. A row turns red exactly when it belongs to that
// count, so the header cannot report something outstanding that no row shows.
export function FormalitiesGroup({ documents }: { documents: Document[] }) {
    if (documents.length === 0) {
        return (
            <Group title="Formalności">
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Ten kurs nie ma jeszcze żadnych dokumentów.
                    </Text>
                </View>
            </Group>
        );
    }

    const sorted = sortFormalities(documents);
    const blocking = countBlockingFormalities(documents);

    return (
        <>
            <Group title="Formalności">
                <StatusRow
                    label="Status"
                    tone={blocking > 0 ? 'warning' : 'success'}
                    value={
                        blocking > 0 ? `${blocking} do załatwienia` : 'Komplet'
                    }
                />

                {mapRows(sorted, (doc, { last }) => {
                    const status = documentStatus(doc.status);
                    return (
                        <Row
                            key={doc.uuid}
                            label={
                                doc.required
                                    ? doc.typeLabel
                                    : `${doc.typeLabel} (opcjonalny)`
                            }
                            value={status.label}
                            hint={doc.note || undefined}
                            danger={
                                doc.required &&
                                status.tone !== 'success' &&
                                status.tone !== 'pending'
                            }
                            last={last}
                        />
                    );
                })}
            </Group>

            <Text className="px-5 pt-2 text-caption text-muted-foreground">
                Skany i akceptację dokumentów prowadzi się w panelu na
                komputerze.
            </Text>
        </>
    );
}

// One line, so the web card's test finds the sentence the panel uses word for word.
const WITHHELD_NOTICE =
    'Płatności online widzi osoba z dostępem do finansów szkoły.';

// Without the finance capability the amounts are withheld, and the group says
// so: a blank reads as a broken screen and a zero would misstate the books.
export function PaymentGroup({ payment }: { payment: Student['payment'] }) {
    if (!payment) {
        return (
            <Group title="Płatność">
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Ten kurs nie ma powiązanej płatności.
                    </Text>
                </View>
            </Group>
        );
    }

    const status = paymentStatus(payment.status);
    const withheld = isMoneyWithheld(payment);
    const rows: { label: string; value: string }[] = [];

    if (!withheld) {
        // This roster row is always a course payment: whole zloty, not the minor
        // units the payments module uses elsewhere, so it goes through
        // `formatPlnAmount` directly instead of `formatAmount`.
        rows.push({
            label: 'Kwota',
            value: formatPlnAmount(payment.amount ?? 0, 'PLN', {
                grosze: 'always',
            }),
        });

        if (payment.refundedAmount) {
            rows.push({
                label: 'Zwrócone',
                value: formatPlnAmount(payment.refundedAmount, 'PLN', {
                    grosze: 'always',
                }),
            });
        }
    }

    if (payment.paidAt) {
        // 'Zapłacono' rather than 'Opłacone': the status badge two rows up
        // already says OPŁACONE for a settled course, and the same word twice
        // in one group reads as a bug rather than as a date.
        rows.push({ label: 'Zapłacono', value: formatDate(payment.paidAt) });
    }

    return (
        <Group title="Płatność">
            <StatusRow label="Status" tone={status.tone} value={status.label} />

            {withheld && (
                <View
                    className={cn(
                        'px-5 py-3',
                        rows.length > 0 && 'border-b border-border',
                    )}
                >
                    <Text className="text-dense text-muted-foreground">
                        {WITHHELD_NOTICE}
                    </Text>
                </View>
            )}

            {mapRows(rows, (row, { last }) => (
                <Row key={row.label} {...row} last={last} />
            ))}
        </Group>
    );
}

// `Row` takes a string, and a status is not one: its label, tone and glyph
// travel together and have to match the panel, so a `Badge` sits here instead.
function StatusRow({
    label,
    tone,
    value,
}: {
    label: string;
    tone: Tone;
    value: string;
}) {
    return (
        <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-3">
            <Text className="shrink text-dense text-muted-foreground">
                {label}
            </Text>
            <Badge variant={tone}>{value}</Badge>
        </View>
    );
}
