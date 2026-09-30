import { Info } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';

import { getAcceleratedExamExplanation } from '../lib/accelerated-exam';

interface AcceleratedExamToggleProps {
    checked: boolean;
    canUseAcceleratedExam: boolean;
    unavailableHint: string;
    onCheckedChange: (checked: boolean) => void;
}

export const AcceleratedExamToggle = ({
    checked,
    canUseAcceleratedExam,
    unavailableHint,
    onCheckedChange,
}: AcceleratedExamToggleProps) => (
    <div className="flex items-center gap-3">
        <Switch
            id="accelerated-exam"
            checked={checked}
            disabled={!canUseAcceleratedExam}
            onCheckedChange={onCheckedChange}
        />
        <Label
            htmlFor="accelerated-exam"
            className="cursor-pointer text-sm max-sm:min-h-11"
        >
            Tryb przyspieszony
        </Label>

        {/* A popover rather than a tooltip, so the explanation opens on a tap too. */}
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="circle"
                    icon={Info}
                    aria-label="Czym jest tryb przyspieszony?"
                />
            </PopoverTrigger>
            <PopoverContent
                align="end"
                aria-label="Tryb przyspieszony"
                className="space-y-2 text-sm"
            >
                {getAcceleratedExamExplanation(
                    canUseAcceleratedExam,
                    unavailableHint,
                ).map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                ))}
            </PopoverContent>
        </Popover>
    </div>
);
