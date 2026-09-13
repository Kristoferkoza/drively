import Link from 'next/link';

import { ArrowRight, BookOpen, Home } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { dashboardRoutes, myCourseRoutes, theoryRoutes } from '@/lib/routes';

export const SuccessActions = () => (
    <div className="w-full space-y-3">
        <Button className="w-full" asChild icon={ArrowRight} iconPosition="end">
            <Link href={myCourseRoutes.list.format()}>Moje kursy</Link>
        </Button>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
                variant="outline"
                className="w-full"
                asChild
                icon={BookOpen}
            >
                <Link href={theoryRoutes.dashboard.format()}>
                    Zacznij naukę teorii
                </Link>
            </Button>

            <Button variant="ghost" className="w-full" asChild icon={Home}>
                <Link href={dashboardRoutes.home.format()}>
                    Wróć do ekranu głównego
                </Link>
            </Button>
        </div>
    </div>
);
