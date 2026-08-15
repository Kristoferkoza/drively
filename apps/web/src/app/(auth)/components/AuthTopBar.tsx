import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

interface AuthTopBarProps {
    loginHref?: string;
}

// Logo plus a back-to-login link, shared by the reset, forgot, check-email and
// confirm-email screens. Screens with a computed login target pass loginHref;
// the two literal-href screens use the default.
// The theme toggle floats in the top-right corner of the viewport (auth
// layout). Below lg it sits over this bar, so the right slot keeps clear of it.
export const AuthTopBar = ({ loginHref = '/logowanie' }: AuthTopBarProps) => (
    <div className="flex w-full items-center justify-between pr-16 lg:pr-0">
        <LogoLink />

        <Button variant="link" asChild icon={ArrowLeft}>
            <Link href={loginHref}>Powrót do logowania</Link>
        </Button>
    </div>
);
