import { Phone, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { toTelHref } from '@/lib/phone';

import type { MyCourse } from '../lib/schemas';

interface CourseInstructorCardProps {
    instructor: MyCourse['instructor'];
}

export const CourseInstructorCard = ({
    instructor,
}: CourseInstructorCardProps) => (
    <Card>
        <CardHeader>
            <IconText icon={User} iconTone="primary">
                <CardTitle>Instruktor</CardTitle>
            </IconText>
        </CardHeader>
        <CardContent className="space-y-3">
            <p className="font-bold">{instructor.name}</p>

            {instructor.phone && (
                <Button
                    variant="outline"
                    className="w-full"
                    asChild
                    icon={Phone}
                >
                    <a href={toTelHref(instructor.phone)}>
                        Zadzwoń do instruktora
                    </a>
                </Button>
            )}
        </CardContent>
    </Card>
);
