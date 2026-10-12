import Link from 'next/link';

import {
    Mail,
    MessageSquare,
    Phone,
    School,
    type LucideIcon,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { isModuleEnabled } from '@/lib/feature-flags';
import { searchRoutes } from '@/lib/routes';
import { safeGet } from '@/utils/safe-get';

import type { MyCourse } from '../lib/schemas';
import { getSchoolContact, type SchoolContactKind } from '../lib/utils';

const CONTACT_ACTIONS: Record<
    SchoolContactKind,
    { label: string; icon: LucideIcon }
> = {
    thread: { label: 'Napisz do szkoły', icon: MessageSquare },
    email: { label: 'Napisz e-mail', icon: Mail },
    phone: { label: 'Zadzwoń do szkoły', icon: Phone },
};

interface CourseSchoolContactCardProps {
    course: Pick<MyCourse, 'uuid' | 'chatCanSend' | 'school'>;
}

export const CourseSchoolContactCard = ({
    course,
}: CourseSchoolContactCardProps) => {
    const contact = getSchoolContact(course);
    const action = contact && safeGet(CONTACT_ACTIONS, contact.kind);

    return (
        <Card>
            <CardHeader>
                <IconText icon={School} iconTone="primary">
                    <CardTitle>Szkoła</CardTitle>
                </IconText>
            </CardHeader>
            <CardContent className="space-y-3">
                <p className="font-bold">{course.school.name}</p>
                <p className="text-muted-foreground text-sm">
                    {course.school.city}
                </p>

                {contact && action && (
                    <Button
                        variant="outline"
                        className="w-full"
                        asChild
                        icon={action.icon}
                    >
                        {contact.kind === 'thread' ? (
                            <Link href={contact.href}>{action.label}</Link>
                        ) : (
                            <a href={contact.href}>{action.label}</a>
                        )}
                    </Button>
                )}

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
};
