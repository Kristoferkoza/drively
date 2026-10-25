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
            <CardTitle>Kiedy płatność wymaga uwagi</CardTitle>
            <CardDescription>
                Po {staleCheckoutMinutes} minutach oczekiwania na potwierdzenie.
                Odrzucone płatności są liczone z ostatnich {recentFailureDays}{' '}
                dni.
            </CardDescription>
        </CardHeader>
    </Card>
);
