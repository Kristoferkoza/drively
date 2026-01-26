import { Star, Users } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DrivingSchoolDetails } from '@/lib/school/schemas';

export const SchoolInstructorsCard = ({
    instructors,
}: {
    instructors: DrivingSchoolDetails['instructors'];
}) => {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                    <Users className="size-4 shrink-0" aria-hidden="true" />
                    Instruktorzy
                </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                {instructors.map((instructor) => (
                    <div
                        key={instructor.uuid}
                        className="bg-muted/50 flex items-center gap-3 rounded-xl p-3"
                    >
                        <Avatar className="size-12 shrink-0">
                            <AvatarImage
                                src={instructor.avatarUrl}
                                alt={instructor.name}
                            />
                            <AvatarFallback>
                                {instructor.name
                                    .split(' ')
                                    .map((n) => n[0])
                                    .join('')}
                            </AvatarFallback>
                        </Avatar>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <span className="text-foreground font-bold">
                                    {instructor.name}
                                </span>

                                <div className="flex items-center gap-1">
                                    <Star
                                        className="size-4 shrink-0 fill-yellow-500 text-yellow-500"
                                        aria-hidden="true"
                                    />
                                    <span className="text-xs font-bold">
                                        {instructor.rating.toFixed(1)}
                                    </span>
                                </div>
                            </div>

                            <p className="text-muted-foreground text-xs">
                                {instructor.experience} lat doświadczenia • Kat.{' '}
                                {instructor.categories.join(', ')}
                            </p>
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
