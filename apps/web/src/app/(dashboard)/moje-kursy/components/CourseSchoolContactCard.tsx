import Link from 'next/link';

import { Mail, Phone, School } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { isModuleEnabled } from '@/lib/feature-flags';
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
            <IconText icon={School} iconTone="primary">
                <CardTitle>Szkoła</CardTitle>
            </IconText>
        </CardHeader>
        <CardContent className="space-y-3">
            <p className="font-bold">{school.name}</p>
            <p className="text-muted-foreground text-sm">{school.city}</p>

            {school.email ? (
                <Button
                    variant="outline"
                    className="w-full"
                    asChild
                    icon={Mail}
                >
                    <a href={`mailto:${school.email}`}>Napisz do szkoły</a>
                </Button>
            ) : school.phone ? (
                <Button
                    variant="outline"
                    className="w-full"
                    asChild
                    icon={Phone}
                >
                    <a href={`tel:${school.phone.replace(/\s/g, '')}`}>
                        Zadzwoń do szkoły
                    </a>
                </Button>
            ) : null}

            {isModuleEnabled('marketplace') && (
                <Button variant="ghost" className="w-full" asChild>
                    <Link href={searchRoutes.categoryPicker.format()}>
                        Znajdź kolejny kurs
                    </Link>
                </Button>
            )}
        </CardContent>
    </Card>
);
