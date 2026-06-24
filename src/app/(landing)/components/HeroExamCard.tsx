import { ArrowRight, CheckCircle2, Circle, Clock } from 'lucide-react';

const answers = [
    {
        id: 'a',
        text: 'Jechać prosto i zmienić pas',
        correct: false,
        selected: false,
    },
    { id: 'b', text: 'Skręcić w prawo (nakaz)', correct: true, selected: true },
    {
        id: 'c',
        text: 'Zatrzymać się i oczekiwać',
        correct: false,
        selected: false,
    },
];

export const HeroExamCard = () => (
    <div className="animate-landing-in-d2 w-full max-w-[340px] overflow-hidden rounded-2xl bg-white shadow-[0_24px_64px_-12px_rgba(14,108,202,0.18),0_8px_24px_-6px_rgba(0,0,0,0.08)]">
        {/* Top bar */}
        <div className="border-b border-gray-100 px-5 py-3.5">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="flex gap-1" aria-hidden="true">
                        {Array.from({ length: 32 }).map((_, i) => (
                            <div
                                key={i}
                                className={`h-1 w-1.5 rounded-full ${i < 6 ? 'bg-blue-600' : i === 6 ? 'bg-blue-600' : 'bg-gray-200'}`}
                            />
                        ))}
                    </div>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1">
                    <Clock
                        className="size-3 shrink-0 text-gray-500"
                        aria-hidden="true"
                    />
                    <span className="text-xs font-bold text-gray-700 tabular-nums">
                        24:12
                    </span>
                </div>
            </div>
            <p className="mt-1.5 text-xs text-gray-400">
                Pytanie 7 z 32 · Znaki nakazu
            </p>
        </div>

        {/* Content */}
        <div className="px-5 py-4">
            {/* Road sign */}
            <div className="mb-4 flex justify-center">
                <div
                    className="flex size-[72px] items-center justify-center rounded-full border-[3px] border-white bg-blue-600 shadow-md"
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
                Kierujący pojazdem zbliżający się do skrzyżowania oznaczonego
                tym znakiem jest zobowiązany:
            </p>

            {/* Answers */}
            <div className="space-y-2">
                {answers.map(({ id, text, selected }) => (
                    <div
                        key={id}
                        className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                            selected
                                ? 'border-blue-600 bg-blue-50'
                                : 'border-gray-100 bg-gray-50'
                        }`}
                        aria-hidden="true"
                    >
                        {selected ? (
                            <CheckCircle2 className="size-4 shrink-0 text-blue-600" />
                        ) : (
                            <Circle className="size-4 shrink-0 text-gray-300" />
                        )}
                        <span
                            className={`text-sm ${selected ? 'font-bold text-blue-700' : 'text-gray-600'}`}
                        >
                            {text}
                        </span>
                    </div>
                ))}
            </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-3">
            <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                    Egzamin próbny · Traksa
                </span>
                <div className="flex items-center gap-1 text-xs font-bold text-green-600">
                    <CheckCircle2
                        className="size-3 shrink-0"
                        aria-hidden="true"
                    />
                    Prawidłowo
                </div>
            </div>
        </div>
    </div>
);
