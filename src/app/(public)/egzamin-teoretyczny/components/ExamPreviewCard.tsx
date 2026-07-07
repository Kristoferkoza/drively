import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { examFacts } from '../lib/content';

const previewAnswers = ['Tak', 'Nie', 'Tylko poza obszarem zabudowanym'];

export const ExamPreviewCard = () => (
    <Card className="shadow-card dark:bg-card/95 relative overflow-hidden border-blue-600/15 bg-white/90">
        <div
            className="absolute inset-x-0 top-0 h-1 bg-blue-600"
            aria-hidden="true"
        />
        <CardContent className="space-y-6 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <Badge variant="pending" showIcon={false}>
                        Przykładowy ekran egzaminu
                    </Badge>
                    <h2 className="font-archivo text-xl font-bold tracking-tight">
                        Egzamin teoretyczny kat. B
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Pytanie 7 z 32 · część specjalistyczna
                    </p>
                </div>
                <div className="bg-muted text-foreground w-fit rounded-lg px-3 py-2 text-sm font-bold">
                    18:42
                </div>
            </div>

            <div className="bg-sky rounded-xl border p-4">
                <p className="text-sm font-bold">Pytanie przykładowe</p>
                <p className="mt-2 text-pretty">
                    Czy kierujący pojazdem powinien zachować szczególną
                    ostrożność podczas zbliżania się do przejścia dla pieszych?
                </p>
            </div>

            <div
                className="grid gap-3"
                role="list"
                aria-label="Przykładowe odpowiedzi"
            >
                {previewAnswers.map((answer, index) => (
                    <div
                        key={answer}
                        className="border-border bg-background flex items-center gap-3 rounded-lg border px-4 py-3"
                        role="listitem"
                    >
                        <span
                            className="border-border bg-surface flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-bold"
                            aria-hidden="true"
                        >
                            {String.fromCharCode(65 + index)}
                        </span>
                        <span className="text-sm">{answer}</span>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-3 gap-3 border-t pt-5">
                {examFacts.map(({ label, value }) => (
                    <div key={label} className="min-w-0">
                        <p className="font-archivo text-lg font-bold">
                            {value}
                        </p>
                        <p className="text-muted-foreground text-xs text-pretty">
                            {label}
                        </p>
                    </div>
                ))}
            </div>
        </CardContent>
    </Card>
);
