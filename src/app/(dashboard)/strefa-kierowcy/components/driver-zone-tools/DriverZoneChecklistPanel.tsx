import { ClipboardList } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';

import { checklistItems, type ChecklistItem } from './data';

interface DriverZoneChecklistPanelProps {
    checkedItems: string[];
    progress: number;
    onItemChange: (id: string, checked: boolean) => void;
    onClear: () => void;
}

interface DriverZoneChecklistRowProps {
    item: ChecklistItem;
    checked: boolean;
    onChange: (id: string, checked: boolean) => void;
}

const DriverZoneChecklistRow = ({
    item,
    checked,
    onChange,
}: DriverZoneChecklistRowProps) => {
    const checkboxId = `driver-zone-checklist-${item.id}`;

    return (
        <Label
            htmlFor={checkboxId}
            className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"
        >
            <Checkbox
                id={checkboxId}
                checked={checked}
                onCheckedChange={(value) => onChange(item.id, value === true)}
                className="mt-1"
            />
            <span className="space-y-1">
                <span className="block font-bold">{item.label}</span>
                <span className="text-muted-foreground block text-sm">
                    {item.description}
                </span>
            </span>
        </Label>
    );
};

const DriverZoneChecklistPanel = ({
    checkedItems,
    progress,
    onItemChange,
    onClear,
}: DriverZoneChecklistPanelProps) => (
    <Card>
        <CardHeader className="space-y-3">
            <BgIcon icon={ClipboardList} color="blue" />
            <div className="space-y-1">
                <h2 className="text-lg font-bold">
                    Interaktywna checklista kursanta
                </h2>
                <p className="text-muted-foreground text-sm">
                    Tymczasowa lista w przeglądarce. Docelowo może zostać
                    połączona z profilem kursanta.
                </p>
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                    <span className="font-bold">Postęp: {progress}%</span>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={onClear}
                    >
                        Wyczyść
                    </Button>
                </div>
                <Progress value={progress} />
            </div>
            <div className="space-y-3">
                {checklistItems.map((item) => (
                    <DriverZoneChecklistRow
                        key={item.id}
                        item={item}
                        checked={checkedItems.includes(item.id)}
                        onChange={onItemChange}
                    />
                ))}
            </div>
        </CardContent>
    </Card>
);

export { DriverZoneChecklistPanel };
