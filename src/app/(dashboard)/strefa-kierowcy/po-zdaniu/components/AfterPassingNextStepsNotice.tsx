import { Gauge } from 'lucide-react';

export const AfterPassingNextStepsNotice = () => (
    <section className="rounded-xl border p-4">
        <div className="flex items-start gap-3">
            <Gauge
                className="text-primary mt-1 size-5 shrink-0"
                aria-hidden="true"
            />
            <div className="space-y-1">
                <h2 className="font-bold">Co dalej po zdaniu?</h2>
                <p className="text-muted-foreground text-sm">
                    Uporządkuj odbiór dokumentu, wybierz pierwsze trasy bez
                    presji i zapisz najważniejsze terminy związane z autem,
                    ubezpieczeniem, przeglądem oraz sezonową wymianą opon.
                </p>
            </div>
        </div>
    </section>
);
