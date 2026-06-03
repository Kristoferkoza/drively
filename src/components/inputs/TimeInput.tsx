import { ClockIcon } from 'lucide-react';

import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';

import { cn } from '@/lib/cn';

export const TimeInput = ({
    className,
    step = 60,
    ...props
}: React.ComponentProps<'input'>) => (
    <InputGroup>
        <InputGroupInput
            {...props}
            type="time"
            step={step}
            className={cn('tabular-nums', className)}
        />
        <InputGroupAddon align="inline-end">
            <ClockIcon className="size-5 shrink-0" aria-hidden="true" />
        </InputGroupAddon>
    </InputGroup>
);
