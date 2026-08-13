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
        issueDate: z.string(),
        isB17: z.boolean(),
        birthDate: z.string(),
    })
    .superRefine((value, ctx) => {
        if (
            value.isB17 &&
            value.birthDate !== '' &&
            value.issueDate !== '' &&
            value.birthDate >= value.issueDate
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['birthDate'],
                message:
                    'Data urodzenia musi być wcześniejsza niż data wydania prawa jazdy.',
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
            issueDate: params.wydane,
            isB17: params.b17,
            birthDate: params.urodzony,
        },
    });

    const values = useWatch({ control: form.control });
    const issueDate = values.issueDate ?? '';
    const isB17 = values.isB17 ?? false;
    const birthDate = values.birthDate ?? '';

    // Mirror state into the URL - nuqs omits default values, so an empty
    // calculator does not clutter the query string.
    useEffect(() => {
        void setParams({
            wydane: issueDate || null,
            b17: isB17 || null,
            urodzony: (isB17 && birthDate) || null,
        });
    }, [setParams, issueDate, isB17, birthDate]);

    const schedule = useMemo(
        () =>
            getProbationSchedule({
                issueDate,
                isB17,
                birthDate,
            }),
        [issueDate, isB17, birthDate],
    );

    const todayIso = formatISO(new Date(), { representation: 'date' });

    const rows: ScheduleRow[] =
        schedule.status === 'COVERED'
            ? [
                  {
                      label: 'Start okresu próbnego',
                      date: schedule.probationStart,
                      description: 'dzień wydania prawa jazdy',
                  },
                  ...(schedule.b17RestrictionsEnd
                      ? [
                            {
                                label: '18. urodziny - koniec ograniczeń B17',
                                date: schedule.b17RestrictionsEnd,
                                description:
                                    'do tego dnia m.in. jazda tylko po Polsce i ograniczenia przewozowe',
                            },
                        ]
                      : []),
                  {
                      label: 'Koniec surowego okna punktowego',
                      date: schedule.pointsWindowEnd,
                      description:
                          'pierwszy rok od wydania: powyżej 20 punktów oznacza cofnięcie uprawnień',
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
                    ograniczenia.
                </p>
            </CardHeader>
            <CardContent className="space-y-6">
                <Form {...form}>
                    <form
                        method="post"
                        className="space-y-4"
                        onSubmit={(event) => event.preventDefault()}
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <DateFieldFormField
                                control={form.control}
                                name="issueDate"
                                label="Data wydania prawa jazdy"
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
                        Uzupełnij datę wydania prawa jazdy, żeby zobaczyć swój
                        harmonogram.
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
