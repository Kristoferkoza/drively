import { ArrowRight, Check, Circle, Clock } from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';

const answers = [
    { id: 'a', text: 'Jechać prosto i zmienić pas', selected: false },
    { id: 'b', text: 'Skręcić w prawo (nakaz)', selected: true },
    { id: 'c', text: 'Zatrzymać się i oczekiwać', selected: false },
];

export const HeroExamCard = () => (
    <div className="animate-landing-in-d2 border-border bg-card w-full max-w-90 overflow-hidden rounded-2xl border shadow-[0_30px_60px_-20px_rgba(14,108,202,0.28),0_8px_24px_-12px_rgba(13,22,38,0.18)]">
        {/* Top bar — progress + timer */}
        <div className="border-border border-b px-5 py-3.5">
            <div className="flex items-center gap-3">
                <div
                    className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full"
                    aria-hidden="true"
                >
                    <div className="h-full w-[22%] rounded-full bg-blue-600" />
                </div>
                <div className="bg-muted flex items-center gap-1.5 rounded-full px-2.5 py-1">
                    <Clock
                        className="text-muted-foreground size-3 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="text-foreground text-xs font-bold tabular-nums">
                        24:12
                    </span>
                </div>
            </div>
            <p className="text-muted-foreground mt-2 text-xs">
                Pytanie 7 z 32 · Znaki nakazu
            </p>
        </div>

        {/* Content */}
        <div className="px-5 py-5">
            {/* Road sign */}
            <div className="mb-4 flex justify-center">
                <div
                    className="border-card flex size-18 items-center justify-center rounded-full border-4 bg-blue-600 shadow-[0_10px_22px_-6px_rgba(14,108,202,0.55)]"
                    aria-hidden="true"
                >
                    <ArrowRight
                        className="size-9 text-white"
                        strokeWidth={2.5}
                    />
                </div>
            </div>

            {/* Question */}
            <p className="text-foreground mb-4 text-center text-sm font-bold">
                Kierujący zbliżający się do skrzyżowania oznaczonego tym znakiem
                jest zobowiązany:
            </p>

            {/* Answers */}
            <div className="space-y-2">
                {answers.map(({ id, text, selected }) => (
                    <div
                        key={id}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                            selected
                                ? 'border-blue-600 bg-blue-600/5'
                                : 'border-border bg-muted/40'
                        }`}
                        aria-hidden="true"
                    >
                        {selected ? (
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600">
                                <Check
                                    className="size-3 text-white"
                                    strokeWidth={3}
                                />
                            </span>
                        ) : (
                            <Circle className="text-muted-foreground/30 size-5 shrink-0" />
                        )}
                        <span
                            className={`text-sm ${selected ? 'text-info-text font-bold' : 'text-muted-foreground'}`}
                        >
                            {text}
                        </span>
                    </div>
                ))}
            </div>
        </div>

        {/* Footer */}
        <div className="border-border bg-muted/40 flex items-center justify-between border-t px-5 py-3">
            <span className="text-muted-foreground text-xs">
                Egzamin próbny · {BRAND_NAME}
            </span>
            <span className="text-success-text flex items-center gap-1 text-xs font-bold">
                <Check
                    className="size-3 shrink-0"
                    strokeWidth={3}
                    aria-hidden="true"
                />
                Prawidłowo
            </span>
        </div>
    </div>
);
