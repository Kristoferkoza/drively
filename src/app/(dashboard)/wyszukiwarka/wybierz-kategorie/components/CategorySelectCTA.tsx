import { ArrowRight } from 'lucide-react';

import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
import { Button } from '@/components/ui/button';

export const CategorySelectCTA = ({
    disabled,
    onClick,
    className,
}: {
    disabled: boolean;
    onClick: () => void;
    className?: string;
}) => (
    <StickyCTAWrapper className={className}>
        <Button className="w-full" disabled={disabled} onClick={onClick}>
            Szukaj szkół jazdy
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Button>
    </StickyCTAWrapper>
);
