import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { paymentRoutes, theoryRoutes } from '@/lib/routes';

export const TheoryAccessActions = () => (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
        >
            <Link href={theoryRoutes.plans.format()}>Porównaj plany</Link>
        </Button>
        <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
        >
            <Link href={paymentRoutes.premium.format()}>Zobacz Premium</Link>
        </Button>
    </div>
);
