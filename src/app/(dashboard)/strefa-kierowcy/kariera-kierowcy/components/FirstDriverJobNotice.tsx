import { BriefcaseBusiness } from 'lucide-react';

export const FirstDriverJobNotice = () => (
    <section className="rounded-xl border p-4">
        <div className="flex items-start gap-3">
            <BriefcaseBusiness
                className="text-primary mt-1 size-5 shrink-0"
                aria-hidden="true"
            />
            <div className="space-y-1">
                <h2 className="font-bold">Pierwsza praca jako kierowca</h2>
                <p className="text-muted-foreground text-sm">
                    Przed aplikowaniem przygotuj dokumenty, sprawdź typ umowy,
                    system pracy, sposób rozliczania tras, wymagane badania oraz
                    to, czy firma jasno opisuje wdrożenie na stanowisku.
                </p>
            </div>
        </div>
    </section>
);
