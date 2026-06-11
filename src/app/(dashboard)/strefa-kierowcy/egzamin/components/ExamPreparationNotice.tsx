import { ClipboardList } from 'lucide-react';

export const ExamPreparationNotice = () => (
    <section className="rounded-xl border p-4">
        <div className="flex items-start gap-3">
            <ClipboardList
                className="text-primary mt-1 size-5 shrink-0"
                aria-hidden="true"
            />
            <div className="space-y-1">
                <h2 className="font-bold">Jak korzystać z tej strony?</h2>
                <p className="text-muted-foreground text-sm">
                    Zacznij od checklisty, a później wybierz materiały do teorii
                    lub praktyki według tego, co sprawia Ci najwięcej trudności.
                    Po egzaminie wróć do sekcji z analizą wyniku i kolejnymi
                    krokami.
                </p>
            </div>
        </div>
    </section>
);
