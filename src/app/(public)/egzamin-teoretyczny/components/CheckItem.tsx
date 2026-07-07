import type { ReactNode } from 'react';

import { Check } from 'lucide-react';

type CheckItemProps = {
    children: ReactNode;
};

export const CheckItem = ({ children }: CheckItemProps) => (
    <li className="flex gap-3">
        <span
            className="bg-blue-600/10 text-info-text mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full"
            aria-hidden="true"
        >
            <Check className="size-4" strokeWidth={3} />
        </span>
        <span>{children}</span>
    </li>
);
