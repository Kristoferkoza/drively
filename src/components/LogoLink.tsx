import Link from 'next/link';

import { GraduationCap } from 'lucide-react';

export const LogoLink = ({ href = '/' }: { href?: string }) => (
    <Link href={href} className="flex items-center gap-2 sm:gap-3">
        <div className="flex size-8 items-center justify-center rounded-full bg-blue-600 shadow-sm sm:size-10">
            <GraduationCap className="size-5 shrink-0 text-white sm:size-6" />
        </div>
        <span className="text-lg font-bold sm:text-xl">Drively</span>
    </Link>
);
