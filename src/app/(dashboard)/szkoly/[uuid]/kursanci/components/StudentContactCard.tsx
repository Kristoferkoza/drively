import { Mail, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentContactCardProps {
    student: Pick<SchoolStudentDetail, 'email' | 'phoneNumber'>;
}

export const StudentContactCard = ({ student }: StudentContactCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Dane kursanta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            <IconText icon={Mail} className="gap-2">
                {student.email}
            </IconText>
            {student.phoneNumber && (
                <Button variant="outline" className="w-full" asChild>
                    <a href={`tel:${student.phoneNumber.replace(/\s/g, '')}`}>
                        <Phone className="size-4 shrink-0" aria-hidden="true" />
                        Zadzwoń do kursanta
                    </a>
                </Button>
            )}
        </CardContent>
    </Card>
);
