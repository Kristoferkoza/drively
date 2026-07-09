import Link from 'next/link';

import { ArrowRight, BookOpen, Home } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { myCourseRoutes, theoryRoutes } from '@/lib/routes';

export const SuccessActions = () => (
    <div className="w-full space-y-3">
        <Button className="w-full" asChild>
            <Link href={myCourseRoutes.list.format()}>
                Moje kursy
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
        </Button>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button variant="outline" className="w-full" asChild>
                <Link href={theoryRoutes.dashboard.format()}>
                    <BookOpen className="size-4 shrink-0" aria-hidden="true" />
                    Zacznij naukę teorii
                </Link>
            </Button>

            <Button variant="ghost" className="w-full" asChild>
                <Link href="/strona-glowna">
                    <Home className="size-4 shrink-0" aria-hidden="true" />
                    Wróć do ekranu głównego
                </Link>
            </Button>
        </div>
    </div>
);
