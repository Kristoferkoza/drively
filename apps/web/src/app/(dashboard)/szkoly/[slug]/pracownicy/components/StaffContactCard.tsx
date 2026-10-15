import { Mail, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffContactCardProps {
    staff: StaffMemberDetails;
}

export const StaffContactCard = ({ staff }: StaffContactCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Dane kontaktowe</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
            <IconText icon={Mail} className="gap-2">
                {staff.email}
            </IconText>
            {staff.phoneNumber && (
                <>
                    <IconText icon={Phone} className="gap-2">
                        {staff.phoneNumber}
                    </IconText>
                    <Button
                        variant="outline"
                        className="w-full"
                        asChild
                        icon={Phone}
                    >
                        <a href={`tel:${staff.phoneNumber.replace(/\s/g, '')}`}>
                            Zadzwoń
                        </a>
                    </Button>
                </>
            )}
        </CardContent>
    </Card>
);
