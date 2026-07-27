import Link from 'next/link';

import {
    BookOpen,
    Car,
    CheckCircle,
    Clock,
    RefreshCw,
    XCircle,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { myCourseRoutes, searchRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getMyCourse } from '../../../../../moje-kursy/lib/api';
import { StepRow } from './components/StepRow';
import { SuccessActions } from './components/SuccessActions';

export const metadata = privatePageMetadata(
    'Status płatności',
    'Sprawdź prawdziwy status płatności i kolejne kroki po zapisaniu się na kurs.',
);

// L26-UX-04 (P0 from the UX-01 audit): the redirect back from the payment
// gateway does NOT confirm payment, only the state saved after the webhook is
// trustworthy. The page reads the real course state and shows one of four
// states: paid, processing, failed, accepted without online payment.
const CoursePaymentSuccessPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
    const { uuid: offerUuid } = await params;
    const query = await searchParams;
    const enrollmentUuid =
        typeof query.enrollment === 'string' ? query.enrollment : undefined;
    const paymentReference =
        typeof query.payment === 'string' ? query.payment : undefined;

    const course = enrollmentUuid ? await getMyCourse(enrollmentUuid) : null;
    const paymentStatus = course?.payment?.status ?? null;

    // A payment reference without a confirmed state means the operator has not
    // confirmed yet (webhook in transit), so this is "processing", not
    // success. Refund statuses mean the original payment did go through.
    const state: 'succeeded' | 'processing' | 'failed' | 'enrolled' =
        paymentStatus === 'SUCCEEDED' ||
        paymentStatus === 'PARTIALLY_REFUNDED' ||
        paymentStatus === 'REFUNDED'
            ? 'succeeded'
            : paymentStatus === 'FAILED'
              ? 'failed'
              : paymentReference
                ? 'processing'
                : 'enrolled';

    // eslint-disable-next-line security/detect-object-injection -- state is a closed literal union computed above, not user input
    const heading = {
        succeeded: 'Płatność potwierdzona 🎉',
        processing: 'Płatność w przetwarzaniu',
        failed: 'Płatność nie powiodła się',
        enrolled: 'Zgłoszenie przyjęte',
    }[state];

    // eslint-disable-next-line security/detect-object-injection -- state is a closed literal union computed above, not user input
    const description = {
        succeeded:
            'Twój zapis na kurs jest opłacony. Szkoła jazdy może teraz rozpocząć dalszą obsługę zgłoszenia.',
        processing:
            'Operator płatności potwierdza wpłatę. Zapis jest przyjęty, a status zaktualizuje się automatycznie — zwykle trwa to do kilku minut. Nie musisz płacić ponownie.',
        failed: 'Operator odrzucił płatność albo została przerwana. Zapis czeka — możesz bezpiecznie spróbować zapłacić jeszcze raz.',
        enrolled:
            'Twój zapis na kurs został przyjęty. Szkoła jazdy skontaktuje się w sprawie dalszych kroków i płatności.',
    }[state];

    return (
        <div className="mx-auto flex w-full flex-col items-center justify-center gap-6 px-4 py-6">
            {state === 'succeeded' && (
                <BgIcon
                    icon={CheckCircle}
                    color="green"
                    iconClassName="size-10"
                    className="size-20 rounded-full"
                />
            )}
            {state === 'processing' && (
                <BgIcon
                    icon={Clock}
                    color="blue"
                    iconClassName="size-10"
                    className="size-20 rounded-full"
                />
            )}
            {state === 'failed' && (
                <BgIcon
                    icon={XCircle}
                    color="red"
                    iconClassName="size-10"
                    className="size-20 rounded-full"
                />
            )}
            {state === 'enrolled' && (
                <BgIcon
                    icon={CheckCircle}
                    color="blue"
                    iconClassName="size-10"
                    className="size-20 rounded-full"
                />
            )}

            <div className="space-y-3">
                <h1 className="font-heading text-center text-2xl font-bold">
                    {heading}
                </h1>
                <p className="text-muted-foreground mx-auto max-w-prose text-center">
                    {description}
                </p>
                <div className="flex justify-center">
                    {state === 'succeeded' && (
                        <Badge variant="success">Opłacona</Badge>
                    )}
                    {state === 'processing' && (
                        <Badge variant="pending">Oczekuje</Badge>
                    )}
                    {state === 'failed' && (
                        <Badge variant="destructive">Odrzucona</Badge>
                    )}
                </div>
            </div>

            {state === 'processing' && (
                <Button variant="outline" asChild>
                    <Link
                        href={`${searchRoutes.courseCheckoutSuccess.format({ courseUuid: offerUuid })}?enrollment=${enrollmentUuid ?? ''}&payment=${paymentReference ?? ''}`}
                    >
                        <RefreshCw
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Odśwież status
                    </Link>
                </Button>
            )}

            {state === 'failed' && (
                <Button asChild>
                    <Link
                        href={searchRoutes.courseCheckout.format({
                            courseUuid: offerUuid,
                        })}
                    >
                        Spróbuj zapłacić ponownie
                    </Link>
                </Button>
            )}

            {(state === 'succeeded' || state === 'enrolled') && (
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
            )}

            {state === 'processing' && (
                <p className="text-muted-foreground max-w-prose text-center text-sm">
                    Aktualny status znajdziesz zawsze w{' '}
                    <Link
                        href={myCourseRoutes.list.format()}
                        className="text-primary-text font-bold"
                    >
                        Moich kursach
                    </Link>
                    .
                </p>
            )}

            <SuccessActions />
        </div>
    );
};

export default CoursePaymentSuccessPage;
