import type { ReactNode } from 'react';

interface PrintSignatureProps {
    /** Whose signature or stamp goes on the line, printed under it. */
    caption: string;
    /** The signer's name, printed under the line, not where the pen goes. */
    name?: string;
    /** Anything said above the free space, such as an electronic signature. */
    children?: ReactNode;
}

export const PrintSignature = ({
    caption,
    name,
    children,
}: PrintSignatureProps) => (
    <div className="break-inside-avoid">
        {children}
        {/* Room for a handwritten signature or a stamp: 3 cm on paper. */}
        <div aria-hidden="true" className="h-[3cm]" />
        <div className="border-t border-current pt-1">
            {name && <p className="text-sm">{name}</p>}
            <p className="text-xs">{caption}</p>
        </div>
    </div>
);
