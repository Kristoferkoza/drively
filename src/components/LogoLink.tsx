import Link from 'next/link';

import { GraduationCap } from 'lucide-react';

export const LogoLink = ({ href = '/' }: { href?: string }) => (
    <Link href={href} className="flex items-center gap-2 sm:gap-3">
        <div className="flex size-8 sm:size-10 items-center justify-center rounded-full bg-blue-600 shadow-sm">
            <GraduationCap className="size-5 sm:size-6 text-white shrink-0" />
        </div>
        <span className="text-lg sm:text-xl font-bold">Drively</span>
    </Link>
);
