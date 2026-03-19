'use client';

import { Check, Mail, Phone, X } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { UserAvatar } from '@/components/UserAvatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { formatDate } from '@/utils/date';

import type { PendingStaffMember } from '../lib/schemas';

interface PendingRequestCardProps {
    request: PendingStaffMember;
}

export const PendingRequestCard = ({ request }: PendingRequestCardProps) => (
    <Card className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
                <UserAvatar fullName={request.fullName} />

                <div>
                    <h3 className="font-bold">{request.fullName}</h3>

                    <p className="text-muted-foreground text-xs">
                        Wysłano {formatDate(request.requestDate)}
                    </p>
                </div>
            </div>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-sm">
            <IconText
                icon={Mail}
                iconClassName="size-4"
                className="text-muted-foreground text-sm"
            >
                <span>{request.email}</span>
            </IconText>

            <IconText
                icon={Phone}
                iconClassName="size-4"
                className="text-muted-foreground text-sm"
            >
                <span>{request.phoneNumber}</span>
            </IconText>
        </div>

        <div className="flex items-center gap-2 pt-1">
            <Button size="sm" onClick={() => {}}>
                <Check className="size-4 shrink-0" aria-hidden="true" />
                Zatwierdź
            </Button>

            <Button variant="destructive-outline" size="sm" onClick={() => {}}>
                <X className="size-4 shrink-0" aria-hidden="true" />
                Odrzuć
            </Button>
        </div>
    </Card>
);
