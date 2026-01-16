import { Info } from 'lucide-react';

export const StepStudentInfo = () => (
    <div className="space-y-4">
        <div className="text-center">
            <h1 className="text-foreground mb-2 text-2xl font-bold">
                Prawie gotowe!
            </h1>
            <p className="text-muted-foreground">
                Oto co będzie dalej po rejestracji
            </p>
        </div>

        <div className="bg-primary/5 border-primary/20 space-y-4 rounded-2xl border p-6">
            {[
                {
                    n: 1,
                    title: 'Zapisz się na kurs',
                    desc: 'Wybierz kategorię prawa jazdy i znajdź szkołę w Twojej okolicy.',
                },
                {
                    n: 2,
                    title: 'Ucz się teorii',
                    desc: 'Rozwiązuj testy, śledź postępy i przygotuj się do egzaminu.',
                },
                {
                    n: 3,
                    title: 'Umów jazdę',
                    desc: 'Rezerwuj terminy jazd i komunikuj się z instruktorem.',
                },
            ].map((item) => (
                <div key={item.n} className="flex items-start gap-3">
                    <div className="bg-primary/10 mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full">
                        <span className="text-primary text-sm font-semibold">
                            {item.n}
                        </span>
                    </div>
                    <div>
                        <h3 className="text-foreground font-medium">
                            {item.title}
                        </h3>
                        <p className="text-muted-foreground text-sm">
                            {item.desc}
                        </p>
                    </div>
                </div>
            ))}
        </div>

        <div className="bg-muted/50 flex items-start gap-3 rounded-xl p-4">
            <Info
                className="text-muted-foreground mt-0.5 size-5 shrink-0"
                aria-hidden="true"
            />
            <p className="text-muted-foreground text-sm">
                Po utworzeniu konta będziesz mógł od razu rozpocząć naukę
                teorii, nawet bez zapisania się na kurs.
            </p>
        </div>
    </div>
);
