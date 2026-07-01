import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { careerComparisonRows } from './careerGuideData';

export const CareerComparisonTable = () => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">Porównanie ścieżek zawodowych</h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                To szybkie zestawienie pomaga ocenić, czy użytkownik potrzebuje
                kolejnej kategorii, kwalifikacji albo dodatkowego przygotowania
                przed aplikowaniem.
            </p>
        </div>
        {/* Tabela na duzych ekranach */}
        <div className="hidden overflow-x-auto rounded-xl border lg:block">
            <Table className="min-w-[920px]">
                <TableHeader>
                    <TableRow>
                        <TableHead>Ścieżka</TableHead>
                        <TableHead>Wymagania</TableHead>
                        <TableHead>Koszt wejścia</TableHead>
                        <TableHead>Czas wejścia</TableHead>
                        <TableHead>Typ pracy</TableHead>
                        <TableHead>Plus</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {careerComparisonRows.map((row) => (
                        <TableRow key={row.path}>
                            <TableCell className="font-bold">
                                {row.path}
                            </TableCell>
                            <TableCell>{row.requirements}</TableCell>
                            <TableCell>{row.entryCost}</TableCell>
                            <TableCell>{row.timeline}</TableCell>
                            <TableCell>{row.workType}</TableCell>
                            <TableCell>{row.strengths}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>

        {/* Karty na mniejszych ekranach - tabela 920px nie miesci sie na mobile */}
        <ul className="space-y-3 lg:hidden">
            {careerComparisonRows.map((row) => (
                <li key={row.path} className="rounded-xl border p-4">
                    <h3 className="font-bold">{row.path}</h3>
                    <dl className="mt-3 grid gap-2 text-sm">
                        {[
                            { label: 'Wymagania', value: row.requirements },
                            { label: 'Koszt wejścia', value: row.entryCost },
                            { label: 'Czas wejścia', value: row.timeline },
                            { label: 'Typ pracy', value: row.workType },
                            { label: 'Plus', value: row.strengths },
                        ].map(({ label, value }) => (
                            <div key={label}>
                                <dt className="text-muted-foreground">
                                    {label}
                                </dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </li>
            ))}
        </ul>
    </section>
);
