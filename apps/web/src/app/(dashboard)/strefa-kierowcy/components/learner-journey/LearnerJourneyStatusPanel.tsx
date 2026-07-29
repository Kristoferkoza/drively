import Link from 'next/link';

import { ArrowRight, CircleDot, Target } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import type { LearnerJourneyProfile } from './learnerJourneyData';

interface LearnerJourneyStatusPanelProps {
    profile: LearnerJourneyProfile;
}

export const LearnerJourneyStatusPanel = ({
    profile,
}: LearnerJourneyStatusPanelProps) => {
    const [primaryRecommendedAction] = profile.recommendedActions;

    return (
        <section className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            <Card variant="summary">
                <CardHeader className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="primary">Twoja sytuacja</Badge>
                        <Badge variant="default">{profile.sourceBadge}</Badge>
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-xl font-bold">{profile.title}</h2>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            {profile.description}
                        </p>
                    </div>
                </CardHeader>
                <CardContent className="space-y-5">
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-bold">Postęp ścieżki</span>
                            <span className="text-muted-foreground">
                                {profile.progressPercent}%
                            </span>
                        </div>
                        <Progress
                            value={profile.progressPercent}
                            aria-label={`Postęp ścieżki: ${profile.progressPercent}%`}
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        {profile.statusItems.map((item) => (
                            <div
                                key={item.label}
                                className="bg-background/80 rounded-md border p-4"
                            >
                                <p className="text-muted-foreground text-xs">
                                    {item.label}
                                </p>
                                <p className="mt-1 font-bold">{item.value}</p>
                                <p className="text-muted-foreground mt-1 text-xs">
                                    {item.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="space-y-2">
                    <IconText
                        icon={Target}
                        size="sm"
                        iconTone="primary"
                        textClassName="font-bold"
                        childrenAsText
                    >
                        Najbliższe akcje
                    </IconText>
                    <h2 className="text-xl font-bold">Co zrobić teraz?</h2>
                    <p className="text-muted-foreground text-sm">
                        Ten panel korzysta z preferencji Strefy kierowcy i
                        pokazuje akcje dopasowane do aktualnego etapu. Docelowo
                        zostanie połączony także z kursem, teorią i egzaminami.
                    </p>
                </CardHeader>
                <CardContent className="space-y-3">
                    {profile.recommendedActions.map((action) => (
                        <Link
                            key={action.href}
                            href={action.href}
                            className="hover:border-primary/60 hover:bg-muted/60 block rounded-md border p-4 transition-colors"
                        >
                            <IconText
                                as="span"
                                icon={CircleDot}
                                align="start"
                                size="sm"
                                iconTone="primary"
                            >
                                <span className="min-w-0 flex-1 space-y-2">
                                    <span className="flex flex-wrap items-center gap-2">
                                        <span className="font-bold">
                                            {action.label}
                                        </span>
                                        <Badge variant="default">
                                            {action.tag}
                                        </Badge>
                                    </span>
                                    <span className="text-muted-foreground block text-sm">
                                        {action.description}
                                    </span>
                                </span>
                            </IconText>
                        </Link>
                    ))}

                    <Button asChild className="w-full" variant="outline">
                        <Link href={primaryRecommendedAction.href}>
                            Zacznij od najważniejszej akcji
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        </section>
    );
};
