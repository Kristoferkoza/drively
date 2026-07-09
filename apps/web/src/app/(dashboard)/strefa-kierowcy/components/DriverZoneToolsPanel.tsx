'use client';

import { useMemo, useState } from 'react';

import { DriverZoneChecklistPanel } from './driver-zone-tools/DriverZoneChecklistPanel';
import { DriverZoneCostCalculators } from './driver-zone-tools/DriverZoneCostCalculators';
import { DriverZonePracticePlanPanel } from './driver-zone-tools/DriverZonePracticePlanPanel';
import { DriverZoneReadinessPanel } from './driver-zone-tools/DriverZoneReadinessPanel';
import { DriverZoneTheoryPlanPanel } from './driver-zone-tools/DriverZoneTheoryPlanPanel';
import {
    checklistItems,
    courseCostDefaults,
    readinessDefaults,
    retakeCostDefaults,
} from './driver-zone-tools/data';

const DriverZoneToolsPanel = () => {
    const [courseCosts, setCourseCosts] = useState(courseCostDefaults);
    const [retakeCosts, setRetakeCosts] = useState(retakeCostDefaults);
    const [checkedItems, setCheckedItems] = useState<string[]>([
        'pkk',
        'theory',
    ]);
    const [readinessInputs, setReadinessInputs] = useState(readinessDefaults);
    const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([
        'parking',
        'observation',
    ]);
    const [theoryDays, setTheoryDays] = useState(14);
    const [theoryDailyMinutes, setTheoryDailyMinutes] = useState(35);
    const [selectedTheoryTopicIds, setSelectedTheoryTopicIds] = useState<
        string[]
    >(['priority', 'signs']);

    const courseCostTotal = useMemo(
        () => courseCosts.reduce((sum, item) => sum + item.value, 0),
        [courseCosts],
    );
    const retakeCostTotal = useMemo(
        () => retakeCosts.reduce((sum, item) => sum + item.value, 0),
        [retakeCosts],
    );
    const checklistProgress = Math.round(
        (checkedItems.length / checklistItems.length) * 100,
    );
    const readinessScore = useMemo(() => {
        const normalized = readinessInputs.map((item) => item.value / item.max);
        const average =
            normalized.reduce((sum, value) => sum + value, 0) /
            normalized.length;

        return Math.round(average * 100);
    }, [readinessInputs]);

    const updateCourseCost = (id: string, value: number) => {
        setCourseCosts((items) =>
            items.map((item) => (item.id === id ? { ...item, value } : item)),
        );
    };

    const updateRetakeCost = (id: string, value: number) => {
        setRetakeCosts((items) =>
            items.map((item) => (item.id === id ? { ...item, value } : item)),
        );
    };

    const updateChecklistItem = (id: string, checked: boolean) => {
        setCheckedItems((items) => {
            if (checked) return [...new Set([...items, id])];

            return items.filter((item) => item !== id);
        });
    };

    const updateReadinessInput = (id: string, value: number) => {
        setReadinessInputs((items) =>
            items.map((item) => {
                if (item.id !== id) return item;

                return {
                    ...item,
                    value: Math.min(item.max, Math.max(0, value)),
                };
            }),
        );
    };

    const updateSelectedTopic = (id: string, checked: boolean) => {
        setSelectedTopicIds((items) => {
            if (checked) return [...new Set([...items, id])];

            return items.filter((item) => item !== id);
        });
    };

    const updateSelectedTheoryTopic = (id: string, checked: boolean) => {
        setSelectedTheoryTopicIds((items) => {
            if (checked) return [...new Set([...items, id])];

            return items.filter((item) => item !== id);
        });
    };

    return (
        <div className="space-y-6">
            <DriverZoneCostCalculators
                courseCosts={courseCosts}
                retakeCosts={retakeCosts}
                courseCostTotal={courseCostTotal}
                retakeCostTotal={retakeCostTotal}
                onCourseCostChange={updateCourseCost}
                onRetakeCostChange={updateRetakeCost}
            />

            <section className="grid gap-4 xl:grid-cols-2">
                <DriverZoneChecklistPanel
                    checkedItems={checkedItems}
                    progress={checklistProgress}
                    onItemChange={updateChecklistItem}
                    onClear={() => setCheckedItems([])}
                />

                <DriverZoneReadinessPanel
                    readinessInputs={readinessInputs}
                    readinessScore={readinessScore}
                    onInputChange={updateReadinessInput}
                />
            </section>

            <DriverZoneTheoryPlanPanel
                days={theoryDays}
                dailyMinutes={theoryDailyMinutes}
                selectedTopicIds={selectedTheoryTopicIds}
                onDaysChange={setTheoryDays}
                onDailyMinutesChange={setTheoryDailyMinutes}
                onTopicChange={updateSelectedTheoryTopic}
            />

            <DriverZonePracticePlanPanel
                selectedTopicIds={selectedTopicIds}
                onTopicChange={updateSelectedTopic}
            />
        </div>
    );
};

export { DriverZoneToolsPanel };
