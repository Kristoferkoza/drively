'use client';

import { Clock3, MapPin } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { PendingJoinRequest } from '../../lib/schemas';

// QA-WEB-042: "Brak współprac" used to be the only state this tab could show,
// even with a request still waiting on a school's decision. That was
// indistinguishable from never having asked at all.
export const PendingJoinRequestCard = ({
    request,
}: {
    request: PendingJoinRequest;
}) => (
    <Card className="border-border border border-dashed">
        <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-yellow-500/15">
                <Clock3
                    className="text-warning-text size-5 shrink-0"
                    aria-hidden="true"
                />
            </div>

            <div className="min-w-0">
                <h3 className="text-foreground truncate text-sm font-bold">
                    {request.schoolName}
                </h3>
                <IconText
                    as="span"
                    icon={MapPin}
                    size="xs"
                    className="text-muted-foreground mt-0.5"
                    childrenAsText
                >
                    {request.schoolCity}
                </IconText>
                <p className="text-xs font-bold">
                    Prośba oczekuje na rozpatrzenie · wysłano{' '}
                    {formatDate(request.requestDate)}
                </p>
            </div>
        </CardContent>
    </Card>
);
