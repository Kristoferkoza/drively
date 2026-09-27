import Link from 'next/link';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import type { ConsentSegment } from './checkout-helpers';

interface PaymentCheckoutConsentProps {
    id: string;
    checked: boolean;
    segments: ConsentSegment[];
    onCheckedChange: (checked: boolean) => void;
}

export const PaymentCheckoutConsent = ({
    id,
    checked,
    segments,
    onCheckedChange,
}: PaymentCheckoutConsentProps) => (
    <div className="flex items-start gap-2 rounded-lg border p-3">
        <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(nextChecked) => {
                onCheckedChange(nextChecked === true);
            }}
        />
        {/* The links sit inside the Label on purpose: clicking the words opens the document,
            while the rest of the sentence still toggles the box. */}
        {/* `block` overrides the primitive's `flex`, which would turn every span and link of this
            sentence into its own flex item instead of wrapping it as prose. */}
        <Label
            htmlFor={id}
            className="text-muted-foreground block text-xs leading-relaxed font-normal max-sm:min-h-11"
        >
            {segments.map((segment, index) =>
                typeof segment === 'string' ? (
                    <span key={index}>{segment}</span>
                ) : (
                    <Link
                        key={index}
                        href={segment.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary-text font-bold underline"
                        onClick={(event) => {
                            event.stopPropagation();
                        }}
                    >
                        {segment.label}
                    </Link>
                ),
            )}
        </Label>
    </div>
);
