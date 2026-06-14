import { ClipboardList } from 'lucide-react';

import { IconText } from '@/components/IconText';

export const FormalityUsageNotice = () => (
    <section className="rounded-xl border p-4">
        <IconText
            icon={ClipboardList}
            align="start"
            iconTone="primary"
            className="gap-3"
            iconClassName="mt-1"
        >
            <div className="space-y-1">
                <h2 className="font-bold">Jak korzystać z formalności?</h2>
                <p className="text-muted-foreground text-sm">
                    Zacznij od PKK i dokumentów startowych, a później przejdź do
                    checklist przed egzaminem. Po ogłoszeniu wyniku wróć do
                    sekcji z kolejnymi krokami, żeby uporządkować termin, opłaty
                    i odbiór dokumentu.
                </p>
            </div>
        </IconText>
    </section>
);
