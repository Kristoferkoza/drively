import { MailIcon } from 'lucide-react';

import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';

export const EmailInput = (props: React.ComponentProps<'input'>) => (
    <InputGroup>
        <InputGroupInput type="email" autoComplete="email" {...props} />
        <InputGroupAddon>
            <MailIcon className="size-4 shrink-0" aria-hidden="true" />
        </InputGroupAddon>
    </InputGroup>
);
