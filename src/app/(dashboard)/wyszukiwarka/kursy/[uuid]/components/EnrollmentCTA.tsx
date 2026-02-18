import Link from 'next/link';

import { CreditCard } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const EnrollmentCTA = ({ href }: { href: string }) => {
    return (
        <div className="bg-background/80 sticky bottom-0 -mx-4 border-t px-4 py-4 backdrop-blur">
            <Button className="w-full" asChild>
                <Link href={href}>
                    <CreditCard
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    Przejdź do płatności
                </Link>
            </Button>
        </div>
    );
};
