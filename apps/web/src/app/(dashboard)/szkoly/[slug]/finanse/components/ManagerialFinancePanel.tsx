import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatMoney } from '@/lib/formatters/money';
import { formatCountPl } from '@/utils/pluralize-pl';

import {
    describeAverageEnrollmentBase,
    type ManagerialFinance,
} from '../lib/schemas/managerial';

// Deliberately unfiltered, unlike everything above it, and the heading says so:
// two numbers with one name and different filters is the confusion this panel
// exists to avoid.
const Figure = ({
    label,
    value,
    hint,
}: {
    label: string;
    value: string;
    hint?: string;
}) => (
    <div className="space-y-0.5">
        <p className="font-heading text-label text-muted-foreground uppercase">
            {label}
        </p>
        <p className="font-bold tabular-nums">{value}</p>
        {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
);

export const ManagerialFinancePanel = ({
    managerial,
}: {
    managerial: ManagerialFinance;
}) => {
    const { refunds, complaints, economics, services, settlements } =
        managerial;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Obraz zarządczy</CardTitle>
                <CardDescription>
                    Cała szkoła, bez filtrów z paska powyżej. Zwroty i
                    reklamacje są osobno, bo reklamacja odrzucona nie kończy się
                    zwrotem, a i tak jest sygnałem.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Figure
                        label="Średnia wartość zapisu"
                        value={
                            economics.averageEnrollmentValue === null
                                ? 'brak danych'
                                : formatMoney(economics.averageEnrollmentValue)
                        }
                        hint={describeAverageEnrollmentBase(economics)}
                    />
                    <Figure
                        label="Udział rat"
                        value={
                            economics.installmentShare === null
                                ? 'brak danych'
                                : `${economics.installmentShare}%`
                        }
                        hint={`${formatCountPl(
                            economics.installmentEnrollmentCount,
                            {
                                one: 'kurs',
                                few: 'kursy',
                                many: 'kursów',
                            },
                        )} z harmonogramem`}
                    />
                    <Figure
                        label="Zwroty"
                        value={formatMoney(refunds.amount)}
                        hint={formatCountPl(refunds.count, {
                            one: 'płatność',
                            few: 'płatności',
                            many: 'płatności',
                        })}
                    />
                    <Figure
                        label="Reklamacje"
                        value={`${complaints.total}`}
                        hint={`otwarte ${complaints.open}, rozwiązane ${complaints.resolved}, odrzucone ${complaints.rejected}`}
                    />
                    <Figure
                        label="Jazdy dodatkowe"
                        value={formatMoney(services.extraLessonsAmount)}
                        hint={formatCountPl(services.extraLessonsCount, {
                            one: 'zamówienie',
                            few: 'zamówienia',
                            many: 'zamówień',
                        })}
                    />
                    <Figure
                        label="Pozostałe usługi"
                        value={formatMoney(services.otherServicesAmount)}
                        hint={formatCountPl(services.otherServicesCount, {
                            one: 'zamówienie',
                            few: 'zamówienia',
                            many: 'zamówień',
                        })}
                    />
                    {/* The backend sends no settlements with the marketplace off. */}
                    {settlements && (
                        <>
                            <Figure
                                label="Rozliczenia w toku"
                                value={formatMoney(
                                    settlements.inProgressAmount,
                                )}
                                hint={formatCountPl(
                                    settlements.inProgressCount,
                                    {
                                        one: 'wypłata',
                                        few: 'wypłaty',
                                        many: 'wypłat',
                                    },
                                )}
                            />
                            <Figure
                                label="Rozliczenia wypłacone"
                                value={formatMoney(settlements.paidAmount)}
                                hint={formatCountPl(settlements.paidCount, {
                                    one: 'wypłata',
                                    few: 'wypłaty',
                                    many: 'wypłat',
                                })}
                            />
                        </>
                    )}
                </div>

                <div className="space-y-2 border-t pt-3">
                    <p className="text-sm font-bold">Przychód według oferty</p>
                    {managerial.revenueByOffer.length === 0 ? (
                        <p className="text-muted-foreground text-xs">
                            Żaden opłacony kurs nie jest jeszcze powiązany z
                            ofertą. Zapisy założone ręcznie przez biuro nie mają
                            oferty i nie wchodzą do tego zestawienia.
                        </p>
                    ) : (
                        <ul className="space-y-1">
                            {managerial.revenueByOffer.map((offer) => (
                                <li
                                    key={offer.offerUuid}
                                    className="flex items-baseline justify-between gap-3 text-sm"
                                >
                                    <span>{offer.title}</span>
                                    <span className="flex items-baseline gap-2">
                                        <span className="font-bold tabular-nums">
                                            {formatMoney(offer.revenue)}
                                        </span>
                                        <span className="text-muted-foreground text-xs tabular-nums">
                                            {offer.paymentsCount} płatn.
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
