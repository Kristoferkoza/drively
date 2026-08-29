import { Linking, View } from 'react-native';
import { router } from 'expo-router';

import { Badge, Button, Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';

import { type Payment } from './api';
import {
    canComplain,
    formatPaymentAmount,
    getComplaintStatusLabel,
    getPaymentDetail,
    getPaymentStatus,
} from './presentation';

/**
 * One payment, as a receipt reads: what, when, how much, did it work.
 *
 * The sales document is a link out rather than an in-app viewer: it is a PDF
 * issued by the provider, and the phone's own reader handles it better than
 * anything worth building here.
 */
export function PaymentCard({
    payment,
    onComplain,
}: {
    payment: Payment;
    onComplain: (payment: Payment) => void;
}) {
    const status = getPaymentStatus(payment.status);
    const detail = getPaymentDetail(payment);
    // Both arrays are the full history the backend keeps for this payment,
    // newest first - a session can legally carry more than one sale document
    // (receipt and invoice) and more than one complaint (a second ticket is a
    // supported path once the first is no longer open, `canComplain` above).
    // Reading only the first element used to erase an earlier complaint's
    // resolution note and granted refund the moment a second one was filed.
    const documents = payment.billingDocuments.filter(
        (billingDocument) => billingDocument.downloadUrl,
    );
    const complaints = payment.complaints;

    return (
        <Card className="gap-2">
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-0.5">
                    <Text weight="bold">{payment.productName}</Text>
                    <Text className="text-caption text-muted-foreground">
                        {formatDateTime(
                            payment.completedAt ?? payment.createdAt,
                        )}
                    </Text>
                </View>
                <Text weight="bold">
                    {formatPaymentAmount(payment, payment.amount)}
                </Text>
            </View>

            <Badge variant={status.variant}>{status.label}</Badge>

            {detail && (
                <Text className="text-dense text-muted-foreground">
                    {detail}
                </Text>
            )}

            {complaints.map((complaint) => (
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

            <View className="gap-2 pt-1">
                {/* An unsettled payment is the one the learner came here about,
                    so it gets the way back to the provider - the others are
                    finished and only need their document. */}
                {(status.variant === 'pending' ||
                    status.variant === 'warning') && (
                    <Button
                        size="sm"
                        onPress={() => router.push(`/platnosc/${payment.uuid}`)}
                    >
                        Sprawdź stan płatności
                    </Button>
                )}

                {documents.map((document) => (
                    <Button
                        key={document.uuid}
                        variant="outline"
                        size="sm"
                        onPress={() =>
                            void Linking.openURL(document.downloadUrl)
                        }
                    >
                        {`Dokument ${document.number}`}
                    </Button>
                ))}

                {canComplain(payment) && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onPress={() => onComplain(payment)}
                    >
                        Zgłoś reklamację
                    </Button>
                )}
            </View>
        </Card>
    );
}
