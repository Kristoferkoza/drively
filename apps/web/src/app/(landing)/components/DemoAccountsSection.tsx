import Link from 'next/link';

import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

import { BRAND_NAME, BRAND_SLUG } from '@/lib/brand';
import { authRoutes } from '@/lib/routes';

// Accounts created by `seed_demo_data`; the password is the seed's own and opens nothing else.
const ACCOUNTS = [
    {
        role: 'Kursantka',
        sees: 'Swój kurs, najbliższe jazdy, karty do podpisania i naukę teorii',
        email: `enrolled@${BRAND_SLUG}.com`,
    },
    {
        role: 'Instruktor',
        sees: 'Dzisiejsze jazdy, kursantów i wpisy, które czekają na podpis',
        email: `instructor@${BRAND_SLUG}.com`,
    },
    {
        role: 'Właścicielka szkoły',
        sees: 'Cały panel: kalendarz, dokumenty, płatności i statystyki',
        email: `owner@${BRAND_SLUG}.com`,
    },
];
const DEMO_PASSWORD = 'StrongPass123!';

export const DemoAccountsSection = () => (
    <section
        aria-labelledby="demo-title"
        className="px-5 py-16 sm:px-10 lg:pt-0 lg:pb-24 xl:px-16"
    >
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16 xl:px-16">
            <div className="space-y-5">
                <Heading
                    level={2}
                    size="lg"
                    id="demo-title"
                    className="leading-tight text-balance"
                >
                    Wejdź i zobacz szkołę od środka
                </Heading>
                <p className="text-muted-foreground max-w-md text-pretty">
                    {BRAND_NAME} to projekt demonstracyjny. Szkoła, kursanci i
                    jazdy są zmyślone, więc możesz klikać wszystko.
                </p>
                <Button asChild>
                    <Link href={authRoutes.login.format()}>Zaloguj się</Link>
                </Button>
            </div>

            <div>
                <ul className="divide-border border-border divide-y border-y">
                    {ACCOUNTS.map(({ role, sees, email }) => (
                        <li
                            key={email}
                            className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[minmax(0,1fr)_auto]"
                        >
                            <Heading level={3} size="md">
                                {role}
                            </Heading>
                            <p className="font-bold select-all sm:row-span-2 sm:self-center">
                                {email}
                            </p>
                            <p className="text-muted-foreground text-pretty">
                                {sees}
                            </p>
                        </li>
                    ))}
                </ul>
                <p className="text-muted-foreground pt-5">
                    Hasło do każdego konta:{' '}
                    <span className="text-foreground font-bold select-all">
                        {DEMO_PASSWORD}
                    </span>
                </p>
            </div>
        </div>
    </section>
);
