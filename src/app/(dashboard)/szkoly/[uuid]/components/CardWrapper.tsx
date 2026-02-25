import Link from 'next/link';

import { ChevronRightIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface CardWrapperProps {
    title: string;
    href?: string;
    schoolUuid: string;
    children: React.ReactNode;
    contentClassName?: string;
}

export const CardWrapper = ({
    title,
    href,
    schoolUuid,
    children,
    contentClassName,
}: CardWrapperProps) => (
    <Card>
        <CardHeader>
            <div className={href && 'flex items-center justify-between gap-2'}>
                <CardTitle>{title}</CardTitle>
                {href && (
                    <Button size="sm" variant="link" asChild>
                        <Link href={`/szkoly/${schoolUuid}/${href}`}>
                            Szczegóły{' '}
                            <ChevronRightIcon
                                className="size-4 shrink-0 text-inherit"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}
            </div>
        </CardHeader>

        <CardContent className={cn('pt-0', contentClassName)}>
            {children}
        </CardContent>
    </Card>
);
