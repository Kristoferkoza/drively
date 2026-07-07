import { Card, CardContent } from '@/components/ui/card';

import { featureCards } from '../lib/content';

export const TheoryExamFeatureSection = () => (
    <section
        aria-labelledby="exam-features-heading"
        className="space-y-6"
    >
        <h2 id="exam-features-heading" className="sr-only">
            Dlaczego warto sprawdzić egzamin próbny
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
            {featureCards.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="h-full">
                    <CardContent className="space-y-4 p-6">
                        <span
                            className="bg-blue-600/10 text-info-text flex size-11 items-center justify-center rounded-xl"
                            aria-hidden="true"
                        >
                            <Icon className="size-5" />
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
