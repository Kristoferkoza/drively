import { Sparkles } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { benefits } from '../lib/content';

export const TheoryExamBenefitsSection = () => (
    <section
        aria-labelledby="included-heading"
        className="bg-ink text-ink-foreground -mx-4 rounded-none px-4 py-12 sm:-mx-10 sm:rounded-3xl sm:px-10 lg:mx-0 lg:px-12"
    >
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:items-center">
            <div className="space-y-4">
                <Badge className="bg-white/10 text-white" showIcon={false}>
                    Bezpieczny pierwszy krok
                </Badge>
                <h2
                    id="included-heading"
                    className="font-archivo text-3xl font-bold tracking-tight text-balance"
                >
                    Co dostajesz przed rejestracją?
                </h2>
                <p className="text-ink-foreground/80 text-pretty">
                    Pierwsze podejście testowe pomaga sprawdzić, czy taki sposób
                    nauki Ci odpowiada. Pełna teoria, powtórki, historia błędów
                    i kolejne tryby nauki mogą być dostępne w subskrypcji.
                </p>
            </div>

            <ul className="grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-1">
                {benefits.map((benefit) => (
                    <li
                        key={benefit}
                        className="flex gap-3 rounded-2xl bg-white/10 p-4"
                    >
                        <Sparkles
                            className="mt-0.5 size-5 shrink-0 text-white"
                            aria-hidden="true"
                        />
                        <span>{benefit}</span>
                    </li>
                ))}
            </ul>
        </div>
    </section>
);
