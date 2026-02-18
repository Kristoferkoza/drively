import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const SuccessActions = () => (
    <div className="w-full space-y-3">
        <Button className="w-full" asChild>
            <Link href="/moje-kursy">
                Moje kursy
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
        </Button>

        <Button variant="outline" className="w-full" asChild>
            <Link href="/teoria">Zacznij naukę teorii</Link>
        </Button>

        <Button variant="ghost" className="w-full" asChild>
            <Link href="/strona-glowna">Wróć do ekranu głównego</Link>
        </Button>
    </div>
);
