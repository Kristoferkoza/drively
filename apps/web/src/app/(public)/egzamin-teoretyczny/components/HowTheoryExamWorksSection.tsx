import {
    SectionBand,
    SectionIntro,
    StepSequence,
} from '@/components/marketing';

import { learningSteps } from '../lib/content';

export const HowTheoryExamWorksSection = () => (
    <SectionBand
        background="surface"
        labelledBy="how-it-works-heading"
        className="space-y-8"
    >
        <SectionIntro
            align="left"
            className="max-w-2xl"
            eyebrow="Jak to działa"
            titleId="how-it-works-heading"
            title="Trzy kroki: rozwiąż, sprawdź wynik, ucz się dalej"
            description="Zacznij od darmowego testu. Wynik podpowie, czy jesteś blisko zdania, czy warto jeszcze poćwiczyć teorię."
        />

        <StepSequence steps={learningSteps} />
    </SectionBand>
);
