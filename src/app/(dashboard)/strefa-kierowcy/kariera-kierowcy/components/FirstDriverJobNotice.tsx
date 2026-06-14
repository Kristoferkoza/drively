import { BriefcaseBusiness } from 'lucide-react';

import { IconText } from '@/components/IconText';

export const FirstDriverJobNotice = () => (
    <section className="rounded-xl border p-4">
        <IconText
            icon={BriefcaseBusiness}
            align="start"
            iconTone="primary"
            className="gap-3"
            iconClassName="mt-1"
        >
            <div className="space-y-1">
                <h2 className="font-bold">Pierwsza praca jako kierowca</h2>
                <p className="text-muted-foreground text-sm">
                    Przed aplikowaniem przygotuj dokumenty, sprawdź typ umowy,
                    system pracy, sposób rozliczania tras, wymagane badania oraz
                    to, czy firma jasno opisuje wdrożenie na stanowisku.
                </p>
            </div>
        </IconText>
    </section>
);
