import { Star, Users } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { UserAvatar } from '@/components/UserAvatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatRating } from '@/lib/formatters/number';
import { formatCountPl } from '@/utils/pluralizePl';

import type { Instructor } from '../lib/schemas';

export const SchoolInstructorsCard = ({
    instructors,
}: {
    instructors: Instructor[];
}) => (
    <Card>
        <CardHeader>
            <CardTitle>
                <IconText as="span" icon={Users} size="sm" iconTone="default">
                    Instruktorzy
                </IconText>
            </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
            {instructors.map((instructor) => (
                <div
                    key={instructor.uuid}
                    className="bg-muted/50 flex items-center gap-3 rounded-md p-3"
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

                            <IconText
                                as="span"
                                icon={Star}
                                size="sm"
                                iconClassName="fill-yellow-500 text-yellow-500"
                                textClassName="text-xs font-bold"
                                aria-label={`Ocena instruktora: ${formatRating(instructor.rating)}`}
                                childrenAsText
                            >
                                {formatRating(instructor.rating)}
                            </IconText>
                        </div>

                        <p className="text-muted-foreground text-xs">
                            {formatCountPl(instructor.experience, {
                                one: 'rok',
                                few: 'lata',
                                many: 'lat',
                            })}{' '}
                            doświadczenia • Kat.{' '}
                            {instructor.categories.join(', ')}
                        </p>
                    </div>
                </div>
            ))}
        </CardContent>
    </Card>
);
