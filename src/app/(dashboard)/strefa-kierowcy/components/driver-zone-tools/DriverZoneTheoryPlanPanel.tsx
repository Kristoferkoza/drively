import { BookOpenCheck } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { theoryTopics } from './data';
import { buildTheoryStudyPlan, parseAmount } from './utils';

interface DriverZoneTheoryPlanPanelProps {
    days: number;
    dailyMinutes: number;
    selectedTopicIds: string[];
    onDaysChange: (value: number) => void;
    onDailyMinutesChange: (value: number) => void;
    onTopicChange: (id: string, checked: boolean) => void;
}

const DriverZoneTheoryPlanPanel = ({
    days,
    dailyMinutes,
    selectedTopicIds,
    onDaysChange,
    onDailyMinutesChange,
    onTopicChange,
}: DriverZoneTheoryPlanPanelProps) => {
    const selectedTopics = theoryTopics.filter((topic) =>
        selectedTopicIds.includes(topic.id),
    );
    const studyPlan = buildTheoryStudyPlan({
        days,
        dailyMinutes,
        selectedTopics,
    });
    const totalStudyMinutes = Math.max(1, days) * Math.max(10, dailyMinutes);

    return (
        <Card>
            <CardHeader className="space-y-3">
                <BgIcon icon={BookOpenCheck} color="purple" />
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Plan nauki teorii</h2>
                    <p className="text-muted-foreground text-sm">
                        Wybierz liczbę dni, czas dzienny i tematy ryzyka, a
                        narzędzie ułoży prosty plan powtórek przed teorią.
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="driver-zone-theory-days">
                            Ile dni do egzaminu?
                        </Label>
                        <Input
                            id="driver-zone-theory-days"
                            min={1}
                            inputMode="numeric"
                            type="number"
                            value={days}
                            onChange={(event) =>
                                onDaysChange(parseAmount(event.target.value))
                            }
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="driver-zone-theory-minutes">
                            Ile minut dziennie?
                        </Label>
                        <Input
                            id="driver-zone-theory-minutes"
                            min={10}
                            inputMode="numeric"
                            type="number"
                            value={dailyMinutes}
                            onChange={(event) =>
                                onDailyMinutesChange(
                                    parseAmount(event.target.value),
                                )
                            }
                        />
                    </div>
                </div>

                <div className="rounded-xl border p-4">
                    <p className="text-muted-foreground text-sm">
                        Szacowany budżet nauki
                    </p>
                    <p className="text-2xl font-bold">
                        {totalStudyMinutes} min w całym planie
                    </p>
                </div>

                <div className="space-y-3">
                    <h3 className="font-bold">Tematy do wzmocnienia</h3>
                    <div className="grid gap-3 md:grid-cols-2">
                        {theoryTopics.map((topic) => {
                            const checkboxId = `driver-zone-theory-topic-${topic.id}`;

                            return (
                                <Label
                                    key={topic.id}
                                    htmlFor={checkboxId}
                                    className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"
                                >
                                    <Checkbox
                                        id={checkboxId}
                                        checked={selectedTopicIds.includes(
                                            topic.id,
                                        )}
                                        onCheckedChange={(value) =>
                                            onTopicChange(
                                                topic.id,
                                                value === true,
                                            )
                                        }
                                        className="mt-1"
                                    />
                                    <span className="space-y-1">
                                        <span className="block font-bold">
                                            {topic.label}
                                        </span>
                                        <span className="text-muted-foreground block text-sm">
                                            {topic.description}
                                        </span>
                                    </span>
                                </Label>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-4">
                    {studyPlan.map((step) => (
                        <div key={step.id} className="rounded-xl border p-4">
                            <h3 className="font-bold">{step.title}</h3>
                            <p className="text-muted-foreground mt-1 text-sm">
                                {step.description}
                            </p>
                            <ul className="text-muted-foreground mt-3 list-disc space-y-2 pl-5 text-sm">
                                {step.tasks.map((task) => (
                                    <li key={task}>{task}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
};

export { DriverZoneTheoryPlanPanel };
