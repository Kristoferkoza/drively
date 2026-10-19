import { Building2, MapPin } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';

export const SchoolHeader = ({
    name,
    city,
}: {
    name: string;
    city: string;
}) => (
    <div className="flex items-center gap-3">
        <div className="bg-secondary/10 flex size-11 shrink-0 items-center justify-center rounded-md">
            <Building2
                className="text-secondary size-5 shrink-0"
                aria-hidden="true"
            />
        </div>

        <div className="min-w-0">
            <Heading level={3} className="truncate">
                {name}
            </Heading>

            <IconText
                as="span"
                icon={MapPin}
                size="xs"
                className="text-muted-foreground mt-0.5"
                childrenAsText
            >
                {city}
            </IconText>
        </div>
    </div>
);
