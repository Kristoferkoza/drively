import { HelpCircle, ListChecks, Route } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { practiceTopics } from './data';

interface DriverZonePracticePlanPanelProps {
    selectedTopicIds: string[];
    onTopicChange: (id: string, checked: boolean) => void;
}

const DriverZonePracticePlanPanel = ({
    selectedTopicIds,
    onTopicChange,
}: DriverZonePracticePlanPanelProps) => {
    const selectedTopics = practiceTopics.filter((topic) =>
        selectedTopicIds.includes(topic.id),
    );

    return (
        <section className="grid gap-4 xl:grid-cols-2">
            <Card>
                <CardHeader className="space-y-3">
                    <BgIcon icon={Route} color="green" />
                    <div className="space-y-1">
                        <h2 className="text-lg font-bold">
                            Plan jazd przed egzaminem
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Wybierz problem, a lista podpowie strukturę
                            najbliższej jazdy kontrolnej.
                        </p>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-3 md:grid-cols-2">
                        {practiceTopics.map((topic) => {
                            const checkboxId = `driver-zone-topic-${topic.id}`;

                            return (
                                <Label
                                    key={topic.id}
                                    htmlFor={checkboxId}
                                    className="flex cursor-pointer items-center gap-3 rounded-lg border p-3"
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
                                    />
                                    <span className="font-bold">
                                        {topic.label}
                                    </span>
                                </Label>
                            );
                        })}
                    </div>
                    <div className="space-y-4">
                        {selectedTopics.map((topic) => (
                            <div
                                key={topic.id}
                                className="rounded-xl border p-4"
                            >
                                <h3 className="font-bold">{topic.label}</h3>
                                <ol className="text-muted-foreground mt-3 list-decimal space-y-2 pl-5 text-sm">
                                    {topic.plan.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ol>
                            </div>
                        ))}
                        {selectedTopics.length === 0 && (
                            <p className="text-muted-foreground rounded-xl border p-4 text-sm">
                                Zaznacz minimum jeden temat, żeby zobaczyć
                                propozycję jazdy kontrolnej.
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="space-y-3">
                    <BgIcon icon={HelpCircle} color="blue" />
                    <div className="space-y-1">
                        <h2 className="text-lg font-bold">
                            Generator pytań do instruktora
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Pytania są tworzone z tych samych tematów, które
                            wybierasz do planu jazd.
                        </p>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {selectedTopics.map((topic) => (
                        <div key={topic.id} className="rounded-xl border p-4">
                            <IconText
                                icon={ListChecks}
                                iconTone="primary"
                                size="sm"
                                className="mb-3"
                            >
                                <h3 className="font-bold">{topic.label}</h3>
                            </IconText>
                            <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm">
                                {topic.questions.map((question) => (
                                    <li key={question}>{question}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                    {selectedTopics.length === 0 && (
                        <p className="text-muted-foreground rounded-xl border p-4 text-sm">
                            Pytania pojawią się po wybraniu tematów w planie
                            jazd.
                        </p>
                    )}
                </CardContent>
            </Card>
        </section>
    );
};

export { DriverZonePracticePlanPanel };
