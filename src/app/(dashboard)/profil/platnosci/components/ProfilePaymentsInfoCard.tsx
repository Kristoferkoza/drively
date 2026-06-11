import { CreditCard } from 'lucide-react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

export const ProfilePaymentsInfoCard = () => (
    <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <CreditCard
                    className="text-primary size-5 shrink-0"
                    aria-hidden="true"
                />
                Co obejmuje ten widok?
            </CardTitle>
            <CardDescription>
                Podsumowanie płatności, dostępów, kodów promocyjnych i
                subskrypcji.
            </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground space-y-2 text-sm">
            <p>
                Dane obejmują teorię, Premium, płatne materiały i zapisy na
                kursy, dzięki czemu historię zakupów sprawdzisz w jednym
                miejscu.
            </p>
            <p>
                Anulowanie subskrypcji zatrzymuje kolejne odnowienie. Dostęp
                pozostaje aktywny do końca opłaconego okresu, chyba że w danej
                sprawie zostanie utworzony osobny zwrot.
            </p>
        </CardContent>
    </Card>
);
