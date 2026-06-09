'use client';

import { useMemo, useState } from 'react';

import {
    Calculator,
    ClipboardList,
    HelpCircle,
    ListChecks,
    Route,
    Sparkles,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';

const currencyFormatter = new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'PLN',
    maximumFractionDigits: 0,
});

interface CostInput {
    id: string;
    label: string;
    value: number;
}

interface ChecklistItem {
    id: string;
    label: string;
    description: string;
}

interface ReadinessInput {
    id: string;
    label: string;
    value: number;
    suffix: string;
    max: number;
}

interface PracticeTopic {
    id: string;
    label: string;
    plan: string[];
    questions: string[];
}

const courseCostDefaults: CostInput[] = [
    { id: 'course', label: 'Kurs podstawowy', value: 3600 },
    { id: 'medical', label: 'Badanie lekarskie', value: 200 },
    { id: 'photo', label: 'Zdjęcie do dokumentu', value: 50 },
    { id: 'theoryExam', label: 'Egzamin teoretyczny', value: 50 },
    { id: 'practicalExam', label: 'Egzamin praktyczny', value: 200 },
    { id: 'document', label: 'Wydanie prawa jazdy', value: 100 },
];

const retakeCostDefaults: CostInput[] = [
    { id: 'retakeExam', label: 'Ponowny egzamin praktyczny', value: 200 },
    { id: 'extraLessons', label: 'Jazdy dodatkowe', value: 360 },
    { id: 'transport', label: 'Dojazd / dzień wolny / rezerwa', value: 80 },
];

const checklistItems: ChecklistItem[] = [
    {
        id: 'pkk',
        label: 'PKK i dokumenty startowe',
        description:
            'Profil kandydata, zdjęcie, badanie i dane do szkoły jazdy.',
    },
    {
        id: 'theory',
        label: 'Teoria i testy',
        description:
            'Plan powtórek, znaki, pierwszeństwo i błędy z próbnych testów.',
    },
    {
        id: 'drives',
        label: 'Jazdy praktyczne',
        description:
            'Manewry, miasto, ronda, parkowanie i jazda w trudniejszych warunkach.',
    },
    {
        id: 'examDay',
        label: 'Dzień egzaminu',
        description:
            'Dokument tożsamości, okulary, dojazd, zapas czasu i spokojna rutyna.',
    },
    {
        id: 'afterExam',
        label: 'Po wyniku egzaminu',
        description:
            'Analiza błędów albo formalności po zdaniu i plan pierwszych jazd.',
    },
];

const readinessDefaults: ReadinessInput[] = [
    {
        id: 'hours',
        label: 'Zrealizowane godziny jazd',
        value: 24,
        suffix: 'h',
        max: 30,
    },
    {
        id: 'maneuvers',
        label: 'Pewność manewrów',
        value: 7,
        suffix: '/10',
        max: 10,
    },
    { id: 'city', label: 'Jazda po mieście', value: 7, suffix: '/10', max: 10 },
    { id: 'theory', label: 'Teoria i znaki', value: 8, suffix: '/10', max: 10 },
    {
        id: 'stress',
        label: 'Opanowanie stresu',
        value: 6,
        suffix: '/10',
        max: 10,
    },
];

const practiceTopics: PracticeTopic[] = [
    {
        id: 'parking',
        label: 'Parkowanie',
        plan: [
            '10 minut: powtórka punktów obserwacyjnych i ustawienia auta.',
            '25 minut: parkowanie równoległe i prostopadłe z korektą po każdym błędzie.',
            '10 minut: omówienie, który moment manewru wymaga największej kontroli.',
        ],
        questions: [
            'Po czym mam poznać, że zaczynam skręt za wcześnie albo za późno?',
            'Które punkty obserwacyjne są dla mnie najważniejsze w tym manewrze?',
            'Jak bezpiecznie przerwać manewr, jeśli widzę, że tor jazdy jest zły?',
        ],
    },
    {
        id: 'roundabouts',
        label: 'Ronda i skrzyżowania',
        plan: [
            '15 minut: analiza znaków, pasów i decyzji przed wjazdem.',
            '25 minut: przejazd przez różne typy rond i skrzyżowań w mieście.',
            '10 minut: zapisanie dwóch zasad, które mają działać na egzaminie.',
        ],
        questions: [
            'Kiedy mam zdecydować o pasie ruchu, zanim wjadę na skrzyżowanie?',
            'Jak odróżnić błąd sygnalizacji od błędu wyboru pasa?',
            'Które skrzyżowania w mieście egzaminacyjnym warto powtórzyć?',
        ],
    },
    {
        id: 'observation',
        label: 'Obserwacja i martwe pole',
        plan: [
            '10 minut: przypomnienie sekwencji lusterko, kierunkowskaz, martwe pole.',
            '25 minut: zmiana pasa, omijanie i włączanie się do ruchu.',
            '10 minut: omówienie momentów, w których obserwacja była spóźniona.',
        ],
        questions: [
            'W których sytuacjach najczęściej patrzę za późno?',
            'Jak mam trenować martwe pole bez mechanicznego odwracania głowy?',
            'Co egzaminator najłatwiej uzna za brak obserwacji?',
        ],
    },
    {
        id: 'stress',
        label: 'Stres egzaminacyjny',
        plan: [
            '10 minut: ustalenie rutyny startowej i kolejności kontroli auta.',
            '25 minut: symulacja egzaminu bez podpowiedzi instruktora.',
            '10 minut: spokojna analiza błędów bez dokładania nowych tematów.',
        ],
        questions: [
            'Które błędy wynikają z braku umiejętności, a które ze stresu?',
            'Co powinienem zrobić po pierwszym drobnym błędzie na egzaminie?',
            'Jaką krótką rutynę mogę powtarzać przed ruszeniem?',
        ],
    },
];

const parseAmount = (value: string) => {
    const parsed = Number(value.replace(',', '.'));

    if (Number.isNaN(parsed) || parsed < 0) return 0;

    return Math.round(parsed);
};

const getReadinessSummary = (score: number) => {
    if (score >= 80) {
        return {
            label: 'Wysoka gotowość',
            description:
                'Wynik wygląda dobrze. Warto utrzymać rytm, zrobić jedną spokojną symulację i nie dokładać chaotycznie nowych tematów.',
            variant: 'success' as const,
        };
    }

    if (score >= 55) {
        return {
            label: 'Średnia gotowość',
            description:
                'Masz solidną bazę, ale przed terminem wybierz dwa największe ryzyka i przećwicz je z instruktorem.',
            variant: 'warning' as const,
        };
    }

    return {
        label: 'Niska gotowość',
        description:
            'Lepiej zaplanować dodatkową jazdę, uporządkować teorię i przełożyć nacisk z terminu egzaminu na konkretne braki.',
        variant: 'destructive' as const,
    };
};

const DriverZoneAmountInput = ({
    item,
    onChange,
}: {
    item: CostInput;
    onChange: (id: string, value: number) => void;
}) => (
    <div className="space-y-2">
        <Label htmlFor={item.id}>{item.label}</Label>
        <Input
            id={item.id}
            min={0}
            inputMode="numeric"
            type="number"
            value={item.value}
            onChange={(event) =>
                onChange(item.id, parseAmount(event.target.value))
            }
        />
    </div>
);

const DriverZoneChecklistRow = ({
    item,
    checked,
    onChange,
}: {
    item: ChecklistItem;
    checked: boolean;
    onChange: (id: string, checked: boolean) => void;
}) => {
    const checkboxId = `driver-zone-checklist-${item.id}`;

    return (
        <Label
            htmlFor={checkboxId}
            className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"
        >
            <Checkbox
                id={checkboxId}
                checked={checked}
                onCheckedChange={(value) => onChange(item.id, value === true)}
                className="mt-1"
            />
            <span className="space-y-1">
                <span className="block font-bold">{item.label}</span>
                <span className="block text-muted-foreground text-sm">
                    {item.description}
                </span>
            </span>
        </Label>
    );
};

const DriverZoneToolsPanel = () => {
    const [courseCosts, setCourseCosts] = useState(courseCostDefaults);
    const [retakeCosts, setRetakeCosts] = useState(retakeCostDefaults);
    const [checkedItems, setCheckedItems] = useState<string[]>([
        'pkk',
        'theory',
    ]);
    const [readinessInputs, setReadinessInputs] = useState(readinessDefaults);
    const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([
        'parking',
        'observation',
    ]);

    const courseCostTotal = useMemo(
        () => courseCosts.reduce((sum, item) => sum + item.value, 0),
        [courseCosts],
    );
    const retakeCostTotal = useMemo(
        () => retakeCosts.reduce((sum, item) => sum + item.value, 0),
        [retakeCosts],
    );
    const checklistProgress = Math.round(
        (checkedItems.length / checklistItems.length) * 100,
    );
    const readinessScore = useMemo(() => {
        const normalized = readinessInputs.map((item) => item.value / item.max);
        const average =
            normalized.reduce((sum, value) => sum + value, 0) /
            normalized.length;

        return Math.round(average * 100);
    }, [readinessInputs]);
    const readinessSummary = getReadinessSummary(readinessScore);
    const selectedTopics = practiceTopics.filter((topic) =>
        selectedTopicIds.includes(topic.id),
    );

    const updateCourseCost = (id: string, value: number) => {
        setCourseCosts((items) =>
            items.map((item) => (item.id === id ? { ...item, value } : item)),
        );
    };

    const updateRetakeCost = (id: string, value: number) => {
        setRetakeCosts((items) =>
            items.map((item) => (item.id === id ? { ...item, value } : item)),
        );
    };

    const updateChecklistItem = (id: string, checked: boolean) => {
        setCheckedItems((items) => {
            if (checked) return [...new Set([...items, id])];

            return items.filter((item) => item !== id);
        });
    };

    const updateReadinessInput = (id: string, value: number) => {
        setReadinessInputs((items) =>
            items.map((item) => {
                if (item.id !== id) return item;

                return {
                    ...item,
                    value: Math.min(item.max, Math.max(0, value)),
                };
            }),
        );
    };

    const updateSelectedTopic = (id: string, checked: boolean) => {
        setSelectedTopicIds((items) => {
            if (checked) return [...new Set([...items, id])];

            return items.filter((item) => item !== id);
        });
    };

    return (
        <div className="space-y-6">
            <section className="grid gap-4 xl:grid-cols-2">
                <Card>
                    <CardHeader className="space-y-3">
                        <BgIcon icon={Calculator} color="green" />
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold">
                                Kalkulator kosztów prawa jazdy
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                Szybkie oszacowanie podstawowego budżetu przed
                                kursem i egzaminem.
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            {courseCosts.map((item) => (
                                <DriverZoneAmountInput
                                    key={item.id}
                                    item={item}
                                    onChange={updateCourseCost}
                                />
                            ))}
                        </div>
                        <div className="bg-muted/50 rounded-xl p-4">
                            <p className="text-muted-foreground text-sm">
                                Szacowany koszt startowy
                            </p>
                            <p className="text-3xl font-bold">
                                {currencyFormatter.format(courseCostTotal)}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="space-y-3">
                        <BgIcon icon={Calculator} color="yellow" />
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold">
                                Kalkulator kosztów poprawki
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                Pomaga zobaczyć, ile może kosztować ponowny
                                termin razem z jazdami dodatkowymi.
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                            {retakeCosts.map((item) => (
                                <DriverZoneAmountInput
                                    key={item.id}
                                    item={item}
                                    onChange={updateRetakeCost}
                                />
                            ))}
                        </div>
                        <div className="bg-muted/50 rounded-xl p-4">
                            <p className="text-muted-foreground text-sm">
                                Szacowany koszt kolejnego podejścia
                            </p>
                            <p className="text-3xl font-bold">
                                {currencyFormatter.format(retakeCostTotal)}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </section>

            <section className="grid gap-4 xl:grid-cols-2">
                <Card>
                    <CardHeader className="space-y-3">
                        <BgIcon icon={ClipboardList} color="blue" />
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold">
                                Interaktywna checklista kursanta
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                Tymczasowa lista w przeglądarce. Docelowo może
                                zostać połączona z profilem kursanta.
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                                <span className="font-bold">
                                    Postęp: {checklistProgress}%
                                </span>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setCheckedItems([])}
                                >
                                    Wyczyść
                                </Button>
                            </div>
                            <Progress value={checklistProgress} />
                        </div>
                        <div className="space-y-3">
                            {checklistItems.map((item) => (
                                <DriverZoneChecklistRow
                                    key={item.id}
                                    item={item}
                                    checked={checkedItems.includes(item.id)}
                                    onChange={updateChecklistItem}
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="space-y-3">
                        <BgIcon icon={Sparkles} color="purple" />
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold">
                                Symulacja: czy jestem gotowy?
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                Prosty wynik orientacyjny na podstawie godzin,
                                pewności jazdy, teorii i stresu.
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            {readinessInputs.map((item) => (
                                <div key={item.id} className="space-y-2">
                                    <Label htmlFor={item.id}>
                                        {item.label}
                                    </Label>
                                    <Input
                                        id={item.id}
                                        min={0}
                                        max={item.max}
                                        inputMode="numeric"
                                        type="number"
                                        value={item.value}
                                        onChange={(event) =>
                                            updateReadinessInput(
                                                item.id,
                                                parseAmount(event.target.value),
                                            )
                                        }
                                    />
                                    <p className="text-muted-foreground text-xs">
                                        Maksymalnie {item.max}
                                        {item.suffix === 'h' ? ' h' : ' pkt'}
                                    </p>
                                </div>
                            ))}
                        </div>
                        <div className="rounded-xl border p-4">
                            <div className="mb-3 flex items-center justify-between gap-3">
                                <Badge variant={readinessSummary.variant}>
                                    {readinessSummary.label}
                                </Badge>
                                <span className="text-2xl font-bold">
                                    {readinessScore}%
                                </span>
                            </div>
                            <Progress value={readinessScore} />
                            <p className="text-muted-foreground mt-3 text-sm">
                                {readinessSummary.description}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </section>

            <section className="grid gap-4 xl:grid-cols-2">
                <Card>
                    <CardHeader className="space-y-3">
                        <BgIcon icon={Route} color="green" />
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold">
                                Plan jazd przed egzaminem
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                Wybierz problem, a lista podpowie strukturę
                                najbliższej jazdy kontrolnej.
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-3 md:grid-cols-2">
                            {practiceTopics.map((topic) => {
                                const checkboxId =
                                    `driver-zone-topic-${topic.id}`;

                                return (
                                    <Label
                                        key={topic.id}
                                        htmlFor={checkboxId}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg border p-3"
                                    >
                                        <Checkbox
                                            id={checkboxId}
                                            checked={selectedTopicIds.includes(
                                                topic.id,
                                            )}
                                            onCheckedChange={(value) =>
                                                updateSelectedTopic(
                                                    topic.id,
                                                    value === true,
                                                )
                                            }
                                        />
                                        <span className="font-bold">
                                            {topic.label}
                                        </span>
                                    </Label>
                                );
                            })}
                        </div>
                        <div className="space-y-4">
                            {selectedTopics.map((topic) => (
                                <div
                                    key={topic.id}
                                    className="rounded-xl border p-4"
                                >
                                    <h3 className="font-bold">{topic.label}</h3>
                                    <ol className="text-muted-foreground mt-3 list-decimal space-y-2 pl-5 text-sm">
                                        {topic.plan.map((item) => (
                                            <li key={item}>{item}</li>
                                        ))}
                                    </ol>
                                </div>
                            ))}
                            {selectedTopics.length === 0 && (
                                <p className="text-muted-foreground rounded-xl border p-4 text-sm">
                                    Zaznacz minimum jeden temat, żeby zobaczyć
                                    propozycję jazdy kontrolnej.
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="space-y-3">
                        <BgIcon icon={HelpCircle} color="blue" />
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold">
                                Generator pytań do instruktora
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                Pytania są tworzone z tych samych tematów, które
                                wybierasz do planu jazd.
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {selectedTopics.map((topic) => (
                            <div
                                key={topic.id}
                                className="rounded-xl border p-4"
                            >
                                <div className="mb-3 flex items-center gap-2">
                                    <ListChecks
                                        className="text-primary size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <h3 className="font-bold">{topic.label}</h3>
                                </div>
                                <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm">
                                    {topic.questions.map((question) => (
                                        <li key={question}>{question}</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                        {selectedTopics.length === 0 && (
                            <p className="text-muted-foreground rounded-xl border p-4 text-sm">
                                Pytania pojawią się po wybraniu tematów w planie
                                jazd.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </section>
        </div>
    );
};

export { DriverZoneToolsPanel };
