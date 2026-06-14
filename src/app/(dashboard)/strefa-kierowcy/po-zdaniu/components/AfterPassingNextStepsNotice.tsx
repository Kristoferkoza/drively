import { Gauge } from 'lucide-react';

import { IconText } from '@/components/IconText';

export const AfterPassingNextStepsNotice = () => (
    <section className="rounded-xl border p-4">
        <IconText icon={Gauge} iconTone="primary" align="start">
            <div className="space-y-1">
                <h2 className="font-bold">Co dalej po zdaniu?</h2>
                <p className="text-muted-foreground text-sm">
                    Uporządkuj odbiór dokumentu, wybierz pierwsze trasy bez
                    presji i zapisz najważniejsze terminy związane z autem,
                    ubezpieczeniem, przeglądem oraz sezonową wymianą opon.
                </p>
            </div>
        </IconText>
    </section>
);
