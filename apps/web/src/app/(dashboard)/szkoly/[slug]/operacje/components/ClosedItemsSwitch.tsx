import Link from 'next/link';

import { Button } from '@/components/ui/button';

interface ClosedItemsSwitchProps {
    ariaLabel: string;
    openHref: string;
    closedHref: string;
    showClosed: boolean;
    openLabel: string;
    closedLabel: string;
}

// Closed rows stay reachable: a board offers "Przywróć", and without this
// switch there is no way to see the rows it applies to.
export const ClosedItemsSwitch = ({
    ariaLabel,
    openHref,
    closedHref,
    showClosed,
    openLabel,
    closedLabel,
}: ClosedItemsSwitchProps) => (
    <nav aria-label={ariaLabel} className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant={showClosed ? 'outline' : 'default'}>
            <Link
                href={openHref}
                aria-current={showClosed ? undefined : 'page'}
            >
                {openLabel}
            </Link>
        </Button>
        <Button asChild size="sm" variant={showClosed ? 'default' : 'outline'}>
            <Link
                href={closedHref}
                aria-current={showClosed ? 'page' : undefined}
            >
                {closedLabel}
            </Link>
        </Button>
    </nav>
);
