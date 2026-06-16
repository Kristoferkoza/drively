import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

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
            >
                <Link href={href}>
                    <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
                </Link>
            </Button>

            <div>
                <h1 className="text-xl font-bold">Potwierdzenie zapisu</h1>
                <p className="text-muted-foreground text-sm">
                    Ostatni krok przed zapisem
                </p>
            </div>
        </div>
    );
};
