import { BookOpen, Car, CheckCircle } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { StepRow } from './components/StepRow';
import { SuccessActions } from './components/SuccessActions';

export default async function CoursePaymentSuccessPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { payment } = await searchParams;
    const paymentReference = Array.isArray(payment) ? payment[0] : payment;

    return (
        <div className="mx-auto flex w-full flex-col items-center justify-center gap-6 px-4 py-6">
            <BgIcon
                icon={CheckCircle}
                color="green"
                iconClassName="size-10"
                className="size-20 rounded-full"
            />

            <div className="space-y-2">
                <h1 className="text-center text-2xl font-bold">
                    Gratulacje! 🎉
                </h1>
                <p className="text-muted-foreground text-center">
                    Twój zapis na kurs został przyjęty. Szkoła jazdy może teraz
                    rozpocząć dalszą obsługę zgłoszenia.
                </p>
            </div>


            {paymentReference && (
                <Card className="w-full">
                    <CardHeader>
                        <CardTitle>Mock płatności</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 pt-4">
                        <p className="text-muted-foreground text-sm">
                            Backend zasymulował poprawną płatność i zapisał jej
                            referencję.
                        </p>
                        <p className="text-sm font-bold">{paymentReference}</p>
                    </CardContent>
                </Card>
            )}

            {/* Next steps */}
            <Card className="w-full">
                <CardHeader>
                    <CardTitle>Co dalej?</CardTitle>
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                    <StepRow
                        icon={BookOpen}
                        title="Rozpocznij naukę teorii"
                        description="Przejdź do sekcji Teoria i zacznij przerabiać materiał."
                        color="blue"
                    />
                    <StepRow
                        icon={Car}
                        title="Umów pierwszą jazdę"
                        description="Sprawdź dostępne terminy i zarezerwuj lekcję."
                        color="green"
                    />
                </CardContent>
            </Card>

            <SuccessActions />
        </div>
    );
}
