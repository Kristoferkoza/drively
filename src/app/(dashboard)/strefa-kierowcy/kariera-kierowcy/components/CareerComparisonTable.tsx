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
        <div className="overflow-x-auto rounded-xl border">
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
    </section>
);
