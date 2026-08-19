'use client';

import { useEffect, useMemo } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { formatISO } from 'date-fns';
import { CalendarClock } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { IconText } from '@/components/IconText';
import {
    CheckboxFormField,
    DateFieldFormField,
} from '@/components/form-fields';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { formatDate } from '@/lib/formatters/date';

import { getProbationSchedule } from '../lib/probationSchedule';
import { probationCalculatorParams } from '../lib/searchParams';

const calculatorSchema = z
    .object({
        startDate: z.string(),
        hasTemporaryELicense: z.boolean(),
        isB17: z.boolean(),
        birthDate: z.string(),
    })
    .superRefine((value, ctx) => {
        if (
            value.isB17 &&
            value.birthDate !== '' &&
            value.startDate !== '' &&
            value.birthDate >= value.startDate
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['birthDate'],
                message:
                    'Data urodzenia musi być wcześniejsza niż podana data.',
            });
        }
    });

type CalculatorFormValues = z.infer<typeof calculatorSchema>;

interface ScheduleRow {
    label: string;
    date: string;
    description: string;
}

export const ProbationScheduleCalculator = () => {
    const [params, setParams] = useQueryStates(probationCalculatorParams);

    const form = useForm<CalculatorFormValues>({
        resolver: zodResolver(calculatorSchema),
        mode: 'onChange',
        defaultValues: {
            startDate: params.wydane,
            hasTemporaryELicense: params.tymczasowe,
            isB17: params.b17,
            birthDate: params.urodzony,
        },
    });

    const values = useWatch({ control: form.control });
    const startDate = values.startDate ?? '';
    const hasTemporaryELicense = values.hasTemporaryELicense ?? false;
    const isB17 = values.isB17 ?? false;
    const birthDate = values.birthDate ?? '';

    // Mirror state into the URL - nuqs omits default values, so an empty
    // calculator does not clutter the query string.
    useEffect(() => {
        void setParams({
            wydane: startDate || null,
            tymczasowe: hasTemporaryELicense || null,
            b17: isB17 || null,
            urodzony: (isB17 && birthDate) || null,
        });
    }, [setParams, startDate, hasTemporaryELicense, isB17, birthDate]);

    const schedule = useMemo(
        () =>
            getProbationSchedule({
                startDate,
                hasTemporaryELicense,
                isB17,
                birthDate,
            }),
        [startDate, hasTemporaryELicense, isB17, birthDate],
    );

    const todayIso = formatISO(new Date(), { representation: 'date' });

    const rows: ScheduleRow[] =
        schedule.status === 'COVERED'
            ? [
                  {
                      label: 'Start okresu próbnego',
                      date: schedule.probationStart,
                      description: hasTemporaryELicense
                          ? 'dzień zdania egzaminu państwowego (tymczasowe prawo jazdy w mObywatelu)'
                          : 'dzień wydania prawa jazdy',
                  },
                  ...(schedule.b17ChaperoneRequirementEnd
                      ? [
                            {
                                label: 'Koniec obowiązku pasażera-opiekuna (B17)',
                                date: schedule.b17ChaperoneRequirementEnd,
                                description:
                                    '6 miesięcy od uzyskania prawa jazdy: z przodu musi siedzieć pasażer spełniający warunki opiekuna (art. 8a ust. 1 pkt 2 i ust. 2)',
                            },
                        ]
                      : []),
                  ...(schedule.b17TerritorialRestrictionEnd
                      ? [
                            {
                                label: '18. urodziny - koniec ograniczenia terytorialnego (B17)',
                                date: schedule.b17TerritorialRestrictionEnd,
                                description:
                                    'do tego dnia jazda tylko na terytorium Polski (art. 8a ust. 1 pkt 1)',
                            },
                        ]
                      : []),
                  {
                      label: 'Koniec surowego okna punktowego',
                      date: schedule.pointsWindowEnd,
                      description: schedule.pointsWindowApproximated
                          ? 'pierwszy rok od wydania dokumentu, powyżej 20 punktów oznacza cofnięcie uprawnień - liczony tu od dnia egzaminu, bo dokument jeszcze nie ma daty wydania; po odbiorze dokumentu sprawdź go ponownie'
                          : 'pierwszy rok od wydania: powyżej 20 punktów oznacza cofnięcie uprawnień',
                  },
                  {
                      label: 'Koniec okresu próbnego',
                      date: schedule.probationEnd,
                      description: schedule.endCappedByBirthday
                          ? 'skrócony przez 20. urodziny'
                          : schedule.b17WithoutBirthDate
                            ? 'przy B17 podaj datę urodzenia, bo 20. urodziny mogą skrócić ten termin'
                            : 'jeśli nic go nie przedłuży',
                  },
              ]
            : [];

    // Sort ascending by date: validation deliberately sets no age threshold,
    // so the 18th birthday can fall after the end of the points window - the
    // array build order does not guarantee chronology. ISO dates compare
    // lexicographically in chronological order; the sort is stable.
    rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    return (
        <Card>
            <CardHeader className="space-y-2">
                <IconText icon={CalendarClock} iconTone="primary">
                    <CardTitle className="text-lg">
                        Policz swój okres próbny
                    </CardTitle>
                </IconText>
                <p className="text-muted-foreground text-sm">
                    Podaj datę wydania prawa jazdy (może być planowana), a
                    zobaczysz, do kiedy obowiązują Cię poszczególne
                    ograniczenia. Masz tymczasowe elektroniczne prawo jazdy w
                    mObywatelu? Podaj zamiast tego datę zdania egzaminu, bo od
                    niej liczy się Twój okres próbny.
                </p>
            </CardHeader>
            <CardContent className="space-y-6">
                <Form {...form}>
                    <form
                        method="post"
                        className="space-y-4"
                        onSubmit={(event) => event.preventDefault()}
                    >
                        <CheckboxFormField
                            control={form.control}
                            name="hasTemporaryELicense"
                            label="Mam tymczasowe elektroniczne prawo jazdy (mObywatel)"
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <DateFieldFormField
                                control={form.control}
                                name="startDate"
                                label={
                                    hasTemporaryELicense
                                        ? 'Data zdania egzaminu państwowego'
                                        : 'Data wydania prawa jazdy'
                                }
                                description={
                                    hasTemporaryELicense
                                        ? 'Okno punktowe (20 punktów) będzie mimo to liczone od faktycznej daty wydania dokumentu - sprawdź je ponownie, gdy je odbierzesz.'
                                        : undefined
                                }
                            />
                            {isB17 && (
                                <DateFieldFormField
                                    control={form.control}
                                    name="birthDate"
                                    label="Data urodzenia"
                                    description="Potrzebna, bo okres próbny B17 kończy się najpóźniej w 20. urodziny."
                                />
                            )}
                        </div>
                        <CheckboxFormField
                            control={form.control}
                            name="isB17"
                            label="Prawo jazdy uzyskane przed 18. urodzinami (B17)"
                        />
                    </form>
                </Form>

                {schedule.status === 'EMPTY' && (
                    <p className="text-muted-foreground text-sm">
                        {hasTemporaryELicense
                            ? 'Uzupełnij datę zdania egzaminu, żeby zobaczyć swój harmonogram.'
                            : 'Uzupełnij datę wydania prawa jazdy, żeby zobaczyć swój harmonogram.'}
                    </p>
                )}

                {schedule.status === 'NOT_COVERED' && (
                    <div className="rounded-md border p-4">
                        <p className="text-sm font-bold">
                            Okres próbny Cię nie obejmuje
                        </p>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Nowe przepisy dotyczą praw jazdy kat. B wydanych po
                            raz pierwszy od 3 września 2026 r. Twoje prawo jazdy
                            jest wcześniejsze, więc jeździsz na dotychczasowych
                            zasadach.
                        </p>
                    </div>
                )}

                {schedule.status === 'COVERED' && (
                    <>
                        <ol className="space-y-3">
                            {rows.map((row) => (
                                <li
                                    key={row.label}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-none border p-4"
                                >
                                    <div>
                                        <p className="text-sm font-bold">
                                            {row.label}
                                        </p>
                                        <p className="text-muted-foreground text-sm">
                                            {row.description}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold tabular-nums">
                                            {formatDate(row.date)}
                                        </span>
                                        <Badge
                                            variant={
                                                row.date < todayIso
                                                    ? 'secondary'
                                                    : 'default'
                                            }
                                        >
                                            {row.date < todayIso
                                                ? 'za Tobą'
                                                : 'przed Tobą'}
                                        </Badge>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <p className="text-muted-foreground text-sm">
                            Wyliczone daty zakładają czystą kartotekę: dwa
                            wykroczenia przeciwko bezpieczeństwu ruchu drogowego
                            w okresie próbnym przedłużają go o kolejne 2 lata
                            (art. 92).
                        </p>
                    </>
                )}
            </CardContent>
        </Card>
    );
};
