import { ArrowRight, Check, Circle, Clock } from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';

const answers = [
    { id: 'a', text: 'Jechać prosto i zmienić pas', selected: false },
    { id: 'b', text: 'Skręcić w prawo (nakaz)', selected: true },
    { id: 'c', text: 'Zatrzymać się i oczekiwać', selected: false },
];

export const HeroExamCard = () => (
    <div className="animate-landing-in-d2 w-full max-w-90 overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_30px_60px_-20px_rgba(14,108,202,0.28),0_8px_24px_-12px_rgba(13,22,38,0.18)]">
        {/* Top bar — progress + timer */}
        <div className="border-b border-gray-100 px-5 py-3.5">
            <div className="flex items-center gap-3">
                <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200"
                    aria-hidden="true"
                >
                    <div className="h-full w-[22%] rounded-full bg-blue-600" />
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1">
                    <Clock
                        className="size-3 shrink-0 text-gray-500"
                        aria-hidden="true"
                    />
                    <span className="text-xs font-bold text-gray-900 tabular-nums">
                        24:12
                    </span>
                </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">
                Pytanie 7 z 32 · Znaki nakazu
            </p>
        </div>

        {/* Content */}
        <div className="px-5 py-5">
            {/* Road sign */}
            <div className="mb-4 flex justify-center">
                <div
                    className="flex size-18 items-center justify-center rounded-full border-4 border-white bg-blue-600 shadow-[0_10px_22px_-6px_rgba(14,108,202,0.55)]"
                    aria-hidden="true"
                >
                    <ArrowRight
                        className="size-9 text-white"
                        strokeWidth={2.5}
                    />
                </div>
            </div>

            {/* Question */}
            <p className="mb-4 text-center text-sm font-bold text-gray-900">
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
                                : 'border-gray-100 bg-gray-100/50'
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
                            <Circle className="size-5 shrink-0 text-gray-200" />
                        )}
                        <span
                            className={`text-sm ${selected ? 'font-bold text-blue-600' : 'text-gray-600'}`}
                        >
                            {text}
                        </span>
                    </div>
                ))}
            </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 bg-gray-100/50 px-5 py-3">
            <span className="text-xs text-gray-500">
                Egzamin próbny · {BRAND_NAME}
            </span>
            <span className="flex items-center gap-1 text-xs font-bold text-green-600">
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
