import { Linking, Pressable, View, type TextStyle } from 'react-native';
import { router } from 'expo-router';

import { ChevronDown, ChevronUp } from 'lucide-react-native';

import { Badge, Button, Card, Heading, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { paymentRoutes, profileRoutes } from '@/lib/routes';
import { useThemeColors } from '@/theme/useThemeColors';

import { type Payment } from './api';
import {
    canComplain,
    formatPaymentAmount,
    getComplaintStatusLabel,
    getPaymentDetail,
    getPaymentStatus,
} from './presentation';

// Amounts and dates are scanned down a column rather than read (DESIGN.md §5
// point 4). React Native takes this as a style, never as a class.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/** Whether opening a row would show anything at all. */
function hasDetails(payment: Payment): boolean {
    return (
        payment.sourceLabel !== '' ||
        payment.complaints.length > 0 ||
        canComplain(payment) ||
        payment.billingDocuments.some((document) => document.downloadUrl)
    );
}

// A decision rather than a record: only the server can say whether the money
// went through (`checkoutState.ts`), so the card's one action is to go and ask.
export function UnsettledPayment({
    payment,
    marker,
}: {
    payment: Payment;
    marker: boolean;
}) {
    const status = getPaymentStatus(payment.status);
    const detail = getPaymentDetail(payment);

    return (
        <Card
            weight={marker ? 'hero' : 'plain'}
            marker={marker}
            className="gap-2"
        >
            <Badge variant={status.variant}>{status.label}</Badge>
            <Text weight="bold">{payment.productName}</Text>
            <Heading className="text-title" style={TABULAR}>
                {formatPaymentAmount(payment, payment.amount)}
            </Heading>
            <Text
                className="text-caption text-muted-foreground"
                style={TABULAR}
            >
                {formatDateTime(payment.completedAt ?? payment.createdAt)}
            </Text>
            {detail !== '' && (
                <Text className="text-dense text-muted-foreground">
                    {detail}
                </Text>
            )}

            <PaymentDetails payment={payment} />

            <Button
                className="mt-1"
                onPress={() =>
                    router.push(
                        paymentRoutes.detail.format({ uuid: payment.uuid }),
                    )
                }
            >
                Sprawdź stan płatności
            </Button>
        </Card>
    );
}

// The badge marks the exceptions only, so a failed charge is visible from
// across the list. Documents and complaints open on tap rather than adding a
// button to every row.
export function PaymentRow({
    payment,
    expanded,
    onToggle,
    last,
}: {
    payment: Payment;
    expanded: boolean;
    onToggle: () => void;
    last: boolean;
}) {
    const colors = useThemeColors();
    const status = getPaymentStatus(payment.status);
    const refunded = payment.refundedAmount > 0;
    // The rule of this list, and therefore the thing that says nothing: a chip
    // on every row carries no information.
    const settled = status.variant === 'success' && !refunded;
    // A refund keeps the session's own "Opłacone" badge, on web as well, so a
    // badge here would contradict the line under it. Words carry that case.
    const badged = !settled && !refunded;
    const detail = getPaymentDetail(payment);
    // `getPaymentDetail` falls back to the source label when nothing went
    // wrong. That is context and waits in the panel; a failure reason or a
    // refund belongs on the row itself.
    const note = detail === payment.sourceLabel ? '' : detail;
    // Money that never left the account does not join the column of money that did.
    // The badge says so in words, so tone is never the only signal. Named statuses
    // only: an unknown one keeps the normal treatment rather than a guess.
    const moved =
        payment.status !== 'FAILED' &&
        payment.status !== 'CANCELLED' &&
        payment.status !== 'EXPIRED';
    const openable = hasDetails(payment);

    const when = formatDateTime(payment.completedAt ?? payment.createdAt);
    const amount = formatPaymentAmount(payment, payment.amount);
    const readAs = [
        payment.productName,
        when,
        amount,
        settled ? '' : status.label,
        note,
    ]
        .filter(Boolean)
        .join('. ');

    const body = (
        <View className="flex-row items-start gap-3 px-5 py-3">
            <View className="flex-1 gap-1">
                <Text>{payment.productName}</Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {when}
                </Text>
                {badged && (
                    <Badge variant={status.variant}>{status.label}</Badge>
                )}
                {note !== '' && (
                    <Text
                        className={cn(
                            'text-dense',
                            payment.status === 'FAILED'
                                ? 'text-destructive'
                                : 'text-muted-foreground',
                        )}
                    >
                        {note}
                    </Text>
                )}
            </View>

            <View className="flex-row items-center gap-2">
                <Text
                    weight="bold"
                    className={cn(!moved && 'text-muted-foreground')}
                    style={TABULAR}
                >
                    {amount}
                </Text>
                {openable &&
                    (expanded ? (
                        <ChevronUp
                            size={18}
                            color={colors['muted-foreground']}
                        />
                    ) : (
                        <ChevronDown
                            size={18}
                            color={colors['muted-foreground']}
                        />
                    ))}
            </View>
        </View>
    );

    return (
        <View className={cn(!last && 'border-b border-border')}>
            {openable ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    accessibilityLabel={readAs}
                    accessibilityHint="Otwiera szczegóły płatności"
                    onPress={onToggle}
                    className="active:bg-muted"
                >
                    {body}
                </Pressable>
            ) : (
                // One target for the screen reader instead of four fragments.
                <View accessible accessibilityLabel={readAs}>
                    {body}
                </View>
            )}

            {openable && expanded && (
                <View className="gap-2 border-t border-border bg-muted px-5 py-4">
                    {payment.sourceLabel !== '' && (
                        <Text className="text-dense text-muted-foreground">
                            {payment.sourceLabel}
                        </Text>
                    )}
                    <PaymentDetails payment={payment} />
                </View>
            )}
        </View>
    );
}

// Both arrays are the full history, newest first. A session can carry several sale
// documents and several complaints, so reading only the first erases an earlier
// resolution note and its refund.
function PaymentDetails({ payment }: { payment: Payment }) {
    const documents = payment.billingDocuments.filter(
        (billingDocument) => billingDocument.downloadUrl,
    );

    return (
        <>
            {payment.complaints.map((complaint) => (
                <Text
                    key={complaint.uuid}
                    className="text-dense text-muted-foreground"
                >
                    {`Reklamacja: ${getComplaintStatusLabel(complaint.status)}${
                        complaint.resolutionNote
                            ? ` · ${complaint.resolutionNote}`
                            : ''
                    }`}
                </Text>
            ))}

            {documents.map((document) => (
                <Button
                    key={document.uuid}
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onPress={() => void Linking.openURL(document.downloadUrl)}
                >
                    {`Dokument ${document.number}`}
                </Button>
            ))}

            {canComplain(payment) && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onPress={() =>
                        router.push(
                            profileRoutes.complaint.format({
                                uuid: payment.uuid,
                            }),
                        )
                    }
                >
                    Zgłoś reklamację
                </Button>
            )}
        </>
    );
}
