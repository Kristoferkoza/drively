import { ChevronRightIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CardWrapperProps {
    title: string;
    children: React.ReactNode;
}

export const CardWrapper = ({ title, children }: CardWrapperProps) => (
    <Card>
        <CardHeader>
            <div className="flex items-center justify-between gap-2">
                <CardTitle>{title}</CardTitle>
                <Button size="sm" variant="link">
                    Szczegóły{' '}
                    <ChevronRightIcon
                        className="size-4 shrink-0 text-inherit"
                        aria-hidden="true"
                    />
                </Button>
            </div>
        </CardHeader>

        <CardContent className='pt-0'>{children}</CardContent>
    </Card>
);
