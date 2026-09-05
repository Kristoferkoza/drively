import { CircleAlert, ExternalLink, MapPin } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import {
    ODTJ_COLLECTED_ON,
    VOIVODESHIP_NAMES,
    getOdtjCoverage,
    getOdtjMapPoints,
    type OdtjVoivodeshipGroup,
} from '../lib/odtjCenters';
import { OdtjMap, type OdtjMapPoint } from './OdtjMap';

const publishedGroupNote = (group: OdtjVoivodeshipGroup): string =>
    group.register.asOf
        ? `Rejestr wojewody, stan na ${formatDate(group.register.asOf)}.`
        : 'Rejestr wojewody, bez podanej daty stanu.';

const VoivodeshipCard = ({ group }: { group: OdtjVoivodeshipGroup }) => {
    const notPublished = group.register.status === 'NOT_PUBLISHED';

    return (
        <Card variant="compact" className="h-full">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
                <h3 className="text-base font-bold">{group.name}</h3>
                <Badge variant={notPublished ? 'warning' : 'secondary'}>
                    {notPublished
                        ? 'brak rejestru'
                        : `${group.centerCount} w rejestrze`}
                </Badge>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-6">
                {notPublished ? (
                    <p className="text-muted-foreground">
                        Wojewoda prowadzi ten rejestr, ale go nie publikuje,
                        więc nie wiemy, ile ośrodków tu działa. To nie znaczy,
                        że nie ma żadnego. Zapytaj w urzędzie wojewódzkim albo
                        sprawdź ośrodki w sąsiednim województwie.
                    </p>
                ) : (
                    <ul className="space-y-3">
                        {group.towns.map(({ town, centers }) => (
                            <li key={town.key}>
                                <p className="flex items-center gap-2 font-bold">
                                    <MapPin
                                        className="text-primary-text size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    {town.name}
                                </p>
                                <ul className="text-muted-foreground mt-1 space-y-1 pl-6">
                                    {centers.map((center) => (
                                        <li key={center.registerNumber}>
                                            {center.name}{' '}
                                            <span className="whitespace-nowrap">
                                                (nr {center.registerNumber})
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                )}

                <p className="text-muted-foreground text-xs">
                    {notPublished
                        ? 'Wykaz rejestrów urzędu:'
                        : publishedGroupNote(group)}{' '}
                    <a
                        href={group.register.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary-text inline-flex items-center gap-1 underline"
                    >
                        źródło
                        <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                </p>
            </CardContent>
        </Card>
    );
};

/**
 * The map is the illustration, the list is the content. Everything a marker
 * shows appears below it in text, so the section reads the same with the map
 * skipped, which is how a screen reader and a search engine will take it.
 */
export const OdtjCoverageSection = () => {
    const coverage = getOdtjCoverage();
    const points: OdtjMapPoint[] = getOdtjMapPoints().map(
        ({ town, centers }) => ({
            key: town.key,
            name: town.name,
            voivodeship: VOIVODESHIP_NAMES[town.voivodeship],
            position: town.position,
            centerNames: centers.map((center) => center.name),
        }),
    );

    const published = coverage.filter(
        (group) => group.register.status === 'PUBLISHED',
    );
    const missing = coverage.filter(
        (group) => group.register.status === 'NOT_PUBLISHED',
    );
    const centerTotal = published.reduce(
        (total, group) => total + group.centerCount,
        0,
    );

    return (
        <section className="space-y-4">
            <div className="space-y-2">
                <h2 className="text-xl font-bold">
                    Gdzie w Polsce są ośrodki doskonalenia techniki jazdy
                </h2>
                <p className="text-muted-foreground max-w-3xl text-sm leading-6">
                    W {published.length} województwach, które publikują swój
                    rejestr, jest {centerTotal} czynnych ośrodków w{' '}
                    {points.length} miejscowościach. Kilka firm potrafi dzielić
                    jeden tor, więc obiektów jest wyraźnie mniej niż wpisów.
                </p>
            </div>

            <div className="rounded-md border p-4">
                <p className="flex gap-2 text-sm leading-6">
                    <CircleAlert
                        className="text-primary-text mt-1 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <span>
                        <span className="font-bold">
                            Pozostałych {missing.length} wojewodów nie publikuje
                            rejestru.
                        </span>{' '}
                        Rejestr prowadzi każdy z nich, bo tak każe ustawa, ale
                        treści nie udostępniają:{' '}
                        {missing.map((group) => group.name).join(', ')}. Dla
                        tych województw nie da się z publicznych źródeł
                        powiedzieć, czy ośrodek tam jest. Nie zgadujemy za
                        urząd.
                    </span>
                </p>
            </div>

            <OdtjMap points={points} />

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {coverage.map((group) => (
                    <VoivodeshipCard key={group.voivodeship} group={group} />
                ))}
            </div>

            <p className="text-muted-foreground text-xs">
                Zestawienie powstało {formatDate(ODTJ_COLLECTED_ON)} z rejestrów
                szesnastu wojewodów. Nie podajemy adresów ośrodków, bo starzeją
                się najszybciej, a przed przyjazdem i tak trzeba zadzwonić.
                Wiążący jest rejestr wojewody, nie ta strona.
            </p>
        </section>
    );
};
