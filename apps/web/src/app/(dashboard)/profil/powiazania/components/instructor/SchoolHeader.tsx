import { Building2, MapPin } from 'lucide-react';

import { IconText } from '@/components/IconText';

export const SchoolHeader = ({
    name,
    city,
}: {
    name: string;
    city: string;
}) => (
    <div className="flex items-center gap-3">
        <div className="bg-secondary/10 flex size-11 shrink-0 items-center justify-center rounded-xl">
            <Building2
                className="text-secondary size-5 shrink-0"
                aria-hidden="true"
            />
        </div>

        <div className="min-w-0">
            <h3 className="text-foreground truncate text-sm font-bold">
                {name}
            </h3>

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
