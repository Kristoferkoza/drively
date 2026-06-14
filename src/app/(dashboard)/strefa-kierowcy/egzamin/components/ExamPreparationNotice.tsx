import { ClipboardList } from 'lucide-react';

import { IconText } from '@/components/IconText';

export const ExamPreparationNotice = () => (
    <section className="rounded-xl border p-4">
        <IconText
            icon={ClipboardList}
            align="start"
            iconTone="primary"
            className="gap-3"
            iconClassName="mt-1"
        >
            <div className="space-y-1">
                <h2 className="font-bold">Jak korzystać z tej strony?</h2>
                <p className="text-muted-foreground text-sm">
                    Zacznij od checklisty, a później wybierz materiały do teorii
                    lub praktyki według tego, co sprawia Ci najwięcej trudności.
                    Po egzaminie wróć do sekcji z analizą wyniku i kolejnymi
                    krokami.
                </p>
            </div>
        </IconText>
    </section>
);
