import { ClipboardList } from 'lucide-react';

export const FormalityUsageNotice = () => (
    <section className="rounded-xl border p-4">
        <div className="flex items-start gap-3">
            <ClipboardList
                className="text-primary mt-1 size-5 shrink-0"
                aria-hidden="true"
            />
            <div className="space-y-1">
                <h2 className="font-bold">Jak korzystać z formalności?</h2>
                <p className="text-muted-foreground text-sm">
                    Zacznij od PKK i dokumentów startowych, a później przejdź do
                    checklist przed egzaminem. Po ogłoszeniu wyniku wróć do
                    sekcji z kolejnymi krokami, żeby uporządkować termin, opłaty
                    i odbiór dokumentu.
                </p>
            </div>
        </div>
    </section>
);
