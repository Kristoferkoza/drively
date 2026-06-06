import { Phone, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { MyCourse } from '../lib/schemas';

interface CourseInstructorCardProps {
    instructor: MyCourse['instructor'];
}

export const CourseInstructorCard = ({
    instructor,
}: CourseInstructorCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Instruktor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            <IconText icon={User} className="gap-2 font-bold">
                {instructor.name}
            </IconText>

            {instructor.phone && (
                <Button variant="outline" className="w-full" asChild>
                    <a href={`tel:${instructor.phone.replace(/\s/g, '')}`}>
                        <Phone
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Zadzwoń do instruktora
                    </a>
                </Button>
            )}
        </CardContent>
    </Card>
);
