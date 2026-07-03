import { ClipboardList } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import { DriverZoneToolOption } from './DriverZoneToolSurface';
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
        <DriverZoneToolOption
            id={checkboxId}
            checked={checked}
            onCheckedChange={(nextChecked) => onChange(item.id, nextChecked)}
            checkboxClassName="mt-1"
        >
            <span className="space-y-1">
                <span className="block font-bold">{item.label}</span>
                <span className="text-muted-foreground block text-sm">
                    {item.description}
                </span>
            </span>
        </DriverZoneToolOption>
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
                <Progress
                    value={progress}
                    aria-label={`Postęp: ${progress}%`}
                />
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
