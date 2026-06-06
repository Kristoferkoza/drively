import Link from 'next/link';

import { Mail, Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { searchRoutes } from '@/lib/routes';

import type { MyCourse } from '../lib/schemas';

interface CourseSchoolContactCardProps {
    school: MyCourse['school'];
}

export const CourseSchoolContactCard = ({
    school,
}: CourseSchoolContactCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Szkoła</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            <p className="font-bold">{school.name}</p>
            <p className="text-muted-foreground text-sm">{school.city}</p>

            {school.email ? (
                <Button variant="outline" className="w-full" asChild>
                    <a href={`mailto:${school.email}`}>
                        <Mail
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Napisz do szkoły
                    </a>
                </Button>
            ) : school.phone ? (
                <Button variant="outline" className="w-full" asChild>
                    <a href={`tel:${school.phone.replace(/\s/g, '')}`}>
                        <Phone
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Zadzwoń do szkoły
                    </a>
                </Button>
            ) : null}

            <Button variant="ghost" className="w-full" asChild>
                <Link href={searchRoutes.categoryPicker.format()}>
                    Znajdź kolejny kurs
                </Link>
            </Button>
        </CardContent>
    </Card>
);
