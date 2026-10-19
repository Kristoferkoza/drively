import type { Metadata } from 'next';
import Link from 'next/link';

import { Hourglass } from 'lucide-react';

import { Footer } from '@/components/Footer';
import { Heading } from '@/components/Heading';
import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { BRAND_NAME } from '@/lib/brand';
import {
    describeWait,
    parseWaitSeconds,
    resolveReturnPath,
} from '@/lib/rate-limit-copy';
import { getRefreshToken } from '@/server';

export const metadata: Metadata = {
    title: 'Za dużo zapytań',
    description: `Osiągnąłeś chwilowy limit zapytań do ${BRAND_NAME}. Odczekaj moment i wróć do pracy.`,
    robots: {
        index: false,
        follow: false,
    },
};

const RateLimitNotice = async ({
    searchParams,
}: {
    searchParams: Promise<{ za?: string; wroc?: string }>;
}) => {
    const { za, wroc } = await searchParams;
    const wait = describeWait(parseWaitSeconds(za));
    // The cookie, not `/me`: asking the throttled backend who is signed in
    // would earn another 429 and send the reader here again.
    const signedIn = (await getRefreshToken()) !== null;
    const back = resolveReturnPath(wroc, signedIn);

    return (
        <div className="bg-background flex min-h-dvh w-full flex-col items-center overflow-hidden pt-8 md:pt-16">
            <header className="flex justify-center">
                <LogoLink />
            </header>

            <main
                id="main-content"
                tabIndex={-1}
                className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center"
            >
                <div className="bg-warning flex size-20 items-center justify-center rounded-lg">
                    <Hourglass
                        className="text-warning-text size-8"
                        aria-hidden="true"
                    />
                </div>

                <Heading level={1}>Za dużo zapytań</Heading>

                <p className="text-muted-foreground max-w-prose text-sm text-balance">
                    Aplikacja wysłała w krótkim czasie więcej zapytań, niż
                    pozwala chwilowy limit. Nic się nie zepsuło i nic nie
                    zginęło. {wait}
                </p>

                <p className="text-muted-foreground max-w-prose text-sm text-balance">
                    Jeśli wraca to często przy zwykłej pracy, napisz do nas,
                    limit jest wtedy ustawiony za nisko i to my mamy go
                    poprawić, nie Ty.
                </p>

                <Button asChild className="mt-2">
                    {/* A prefetch runs while the limit still holds, and the
                        click would replay its redirect back to this notice. */}
                    <Link href={back} prefetch={false}>
                        {signedIn ? 'Wróć do pracy' : 'Wróć do strony'}
                    </Link>
                </Button>
            </main>

            <Footer />
        </div>
    );
};

export default RateLimitNotice;
