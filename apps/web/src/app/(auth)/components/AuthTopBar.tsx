import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { authRoutes } from '@/lib/routes';

interface AuthTopBarProps {
    loginHref?: string;
}

// Screens with a computed login target pass `loginHref`. The theme toggle floats
// in the viewport corner and below `lg` sits over this bar, so the right slot
// keeps clear of it.
export const AuthTopBar = ({
    loginHref = authRoutes.login.format(),
}: AuthTopBarProps) => (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 pr-16 lg:pr-0">
        <LogoLink />

        <Button
            variant="link"
            asChild
            icon={ArrowLeft}
            className="whitespace-nowrap"
        >
            <Link href={loginHref}>Powrót do logowania</Link>
        </Button>
    </div>
);
