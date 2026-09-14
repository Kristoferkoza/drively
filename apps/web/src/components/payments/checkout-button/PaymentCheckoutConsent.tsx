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
        {/*
         * The links sit inside the Label on purpose: clicking the words opens the
         * document instead of toggling the box, which is what a person reaching
         * for "regulamin" means to do. Everything else in the label still
         * toggles, so the checkbox keeps its whole sentence as a hit area.
         */}
        {/*
         * `block` overrides the primitive's `flex`, which is right for a label
         * made of an icon and a word and wrong for a sentence: every span and
         * every link here would become its own flex item with a gap beside it,
         * so the consent broke into blocks instead of wrapping as prose.
         */}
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
