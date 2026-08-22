import { Clock } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { parseContactHours } from '@/components/school-profile/contact-hours';

interface SchoolContactHoursProps {
    openingHours: string;
}

export const SchoolContactHours = ({
    openingHours,
}: SchoolContactHoursProps) => {
    const contactHours = parseContactHours(openingHours);
    if (contactHours.length === 0) return null;

    return (
        <IconText icon={Clock} iconClassName="mt-0.5" align="start" size="sm">
            <div className="text-muted-foreground space-y-1 text-sm">
                {contactHours.map((item, index) => (
                    <p
                        key={`${item.label ?? 'note'}-${item.description}-${index}`}
                        className="leading-relaxed"
                    >
                        {item.label ? (
                            <>
                                <span className="text-foreground font-bold">
                                    {item.label}:
                                </span>{' '}
                                {item.description}
                            </>
                        ) : (
                            item.description
                        )}
                    </p>
                ))}
            </div>
        </IconText>
    );
};
