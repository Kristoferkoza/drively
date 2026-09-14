import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

import { searchRoutes } from '@/lib/routes';

interface CheckoutHeaderProps {
    courseUuid: string;
}

export const CheckoutHeader = ({ courseUuid }: CheckoutHeaderProps) => {
    const href = searchRoutes.course.format({ courseUuid });

    return (
        <div className="flex items-start gap-3">
            <Button
                variant="ghost"
                size="circle"
                className="shrink-0"
                aria-label="Wróć"
                asChild
                icon={ArrowLeft}
                iconClassName="size-5 shrink-0"
            >
                <Link href={href}></Link>
            </Button>

            <div>
                <Heading level={1} size="md">
                    Potwierdzenie zapisu
                </Heading>
                <p className="text-muted-foreground text-sm">
                    Ostatni krok przed zapisem
                </p>
            </div>
        </div>
    );
};
