import { SearchIcon } from 'lucide-react';

import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';

export const SearchInput = (props: React.ComponentProps<'input'>) => (
    <InputGroup>
        <InputGroupInput {...props} />
        <InputGroupAddon>
            <SearchIcon className="size-5 shrink-0" aria-hidden="true" />
        </InputGroupAddon>
    </InputGroup>
);
