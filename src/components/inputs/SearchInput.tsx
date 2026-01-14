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
            <SearchIcon />
        </InputGroupAddon>
    </InputGroup>
);
