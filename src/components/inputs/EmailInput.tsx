import { MailIcon } from 'lucide-react';

import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';

export const EmailInput = (props: React.ComponentProps<'input'>) => (
    <InputGroup>
        <InputGroupInput type="email" {...props} />
        <InputGroupAddon>
            <MailIcon />
        </InputGroupAddon>
    </InputGroup>
);
