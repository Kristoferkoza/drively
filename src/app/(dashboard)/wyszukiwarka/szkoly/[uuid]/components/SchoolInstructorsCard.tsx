import { Star, Users } from 'lucide-react';

import { UserAvatar } from '@/components/UserAvatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatRating } from '@/lib/formatters/number';

import type { Instructor } from '../lib/schemas';

export const SchoolInstructorsCard = ({
    instructors,
}: {
    instructors: Instructor[];
}) => (
    <Card>
        <CardHeader>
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
                    <UserAvatar
                        avatarUrl={instructor.avatarUrl ?? undefined}
                        fullName={instructor.name}
                        className="size-12"
                    />

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <span className="text-foreground font-bold">
                                {instructor.name}
                            </span>

                            <div
                                className="flex items-center gap-1"
                                aria-label={`Ocena instruktora: ${formatRating(instructor.rating)}`}
                            >
                                <Star
                                    className="size-4 shrink-0 fill-yellow-500 text-yellow-500"
                                    aria-hidden="true"
                                />
                                <span className="text-xs font-bold">
                                    {formatRating(instructor.rating)}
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
