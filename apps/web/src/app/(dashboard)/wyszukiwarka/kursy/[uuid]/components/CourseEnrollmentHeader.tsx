import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

import { searchRoutes } from '@/lib/routes';

export const CourseEnrollmentHeader = ({
    courseName,
    schoolUuid,
}: {
    courseName: string;
    schoolUuid: string;
}) => (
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
            <Link href={searchRoutes.school.format({ schoolUuid })}></Link>
        </Button>

        <div>
            <Heading level={1} size="md">
                Konfiguracja kursu
            </Heading>
            <p className="text-muted-foreground text-sm">{courseName}</p>
        </div>
    </div>
);
