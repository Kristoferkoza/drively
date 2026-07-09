import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

interface PaymentOperationsThresholdsCardProps {
    staleCheckoutMinutes: number;
    recentFailureDays: number;
}

export const PaymentOperationsThresholdsCard = ({
    staleCheckoutMinutes,
    recentFailureDays,
}: PaymentOperationsThresholdsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Progi monitoringu</CardTitle>
            <CardDescription>
                Checkout jest traktowany jako zbyt długo oczekujący po{' '}
                {staleCheckoutMinutes} minutach. Odrzucone płatności są liczone
                z ostatnich {recentFailureDays} dni.
            </CardDescription>
        </CardHeader>
    </Card>
);
