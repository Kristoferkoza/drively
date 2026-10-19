import Link from 'next/link';

import { BookOpenCheck, LockKeyhole } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { SectionBand, SectionIntro } from '@/components/marketing';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { createNextPathHref } from '@/lib/auth/next-path';
import { isModuleEnabled } from '@/lib/feature-flags';
import { authRoutes, getTheoryUnlockPath } from '@/lib/routes';

import { CheckItem } from './CheckItem';

const theoryUnlockPath = getTheoryUnlockPath();
// Without the price list nobody unlocks anything by signing up: in the pilot
// the school opens the full theory, so the button promises the account only.
const unlockLabel = isModuleEnabled('marketplace')
    ? 'Odblokuj pełną naukę teorii'
    : 'Załóż konto i zapisuj wyniki';

export const TheoryExamTopicsSection = () => (
    <SectionBand
        background="muted"
        labelledBy="exam-topics-heading"
        className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,380px)] lg:items-start"
    >
        <div className="space-y-4">
            <SectionIntro
                align="left"
                eyebrow="Zakres teorii"
                titleId="exam-topics-heading"
                title="Egzamin sprawdza nie tylko znaki, ale też decyzje na drodze"
                description="Dobre przygotowanie powinno obejmować zasady ruchu, pierwszeństwo, bezpieczeństwo, sytuacje awaryjne i pytania specjalistyczne dla wybranej kategorii."
            />

            <ul className="grid gap-3 pt-2 text-sm sm:grid-cols-2">
                <CheckItem>Znaki i sygnały drogowe</CheckItem>
                <CheckItem>Pierwszeństwo i skrzyżowania</CheckItem>
                <CheckItem>Bezpieczeństwo pieszych i rowerzystów</CheckItem>
                <CheckItem>Technika jazdy i sytuacje awaryjne</CheckItem>
                <CheckItem>Dokumenty, formalności i odpowiedzialność</CheckItem>
                <CheckItem>Pytania specjalistyczne dla kategorii</CheckItem>
            </ul>
        </div>

        <Card className="bg-sky border-blue-600/15">
            <CardContent className="space-y-5 p-6">
                <div className="flex items-start gap-4">
                    <span
                        className="flex size-11 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white"
                        aria-hidden="true"
                    >
                        <BookOpenCheck className="size-5" />
                    </span>
                    <div>
                        <Heading level={3} size="md">
                            Po teście warto uczyć się z błędów
                        </Heading>
                        <p className="text-muted-foreground mt-1 text-sm text-pretty">
                            Sam wynik mówi, czy test został zaliczony. Pełna
                            nauka powinna dodatkowo pokazać, dlaczego dana
                            odpowiedź była poprawna.
                        </p>
                    </div>
                </div>
                <Button
                    asChild
                    icon={LockKeyhole}
                    iconPosition="end"
                    className="w-full sm:w-fit"
                >
                    <Link
                        href={createNextPathHref(
                            authRoutes.register.format(),
                            theoryUnlockPath,
                        )}
                    >
                        {unlockLabel}
                    </Link>
                </Button>
            </CardContent>
        </Card>
    </SectionBand>
);
