import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const CheckoutHeader = ({ courseUuid }: { courseUuid: string }) => (
    <div className="flex items-start gap-3">
        <Button
            variant="ghost"
            size="circle"
            className="shrink-0"
            aria-label="Wróć"
            asChild
        >
            <Link href={`/wyszukiwarka/kursy/${courseUuid}`}>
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
