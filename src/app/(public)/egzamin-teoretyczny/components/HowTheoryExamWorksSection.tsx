import { SectionEyebrow } from '@/components/brand';
import { Card, CardContent } from '@/components/ui/card';

import { learningSteps } from '../lib/content';

export const HowTheoryExamWorksSection = () => (
    <section
        id="jak-dziala-egzamin"
        aria-labelledby="how-it-works-heading"
        className="space-y-8 scroll-mt-24"
    >
        <div className="max-w-2xl space-y-4">
            <SectionEyebrow>Jak to działa</SectionEyebrow>
            <h2
                id="how-it-works-heading"
                className="font-archivo text-3xl font-bold tracking-tight text-balance"
            >
                Jeden test ma dać Ci jasną odpowiedź: uczysz się dalej czy
                jesteś już blisko zdania?
            </h2>
            <p className="text-muted-foreground text-pretty">
                Publiczny egzamin próbny powinien działać jak szybki onboarding:
                najpierw pokazuje wartość aplikacji, a dopiero potem zaprasza do
                rejestracji i pełnej nauki.
            </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
            {learningSteps.map(({ title, description }, index) => (
                <Card key={title} className="h-full">
                    <CardContent className="space-y-4 p-6">
                        <span
                            className="bg-blue-600 text-white flex size-10 items-center justify-center rounded-full font-bold"
                            aria-hidden="true"
                        >
                            {index + 1}
                        </span>
                        <div className="space-y-2">
                            <h3 className="font-archivo text-xl font-bold tracking-tight">
                                {title}
                            </h3>
                            <p className="text-muted-foreground text-sm text-pretty">
                                {description}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    </section>
);
