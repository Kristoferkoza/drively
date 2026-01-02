import Link from 'next/link';

import { GraduationCap } from 'lucide-react';

export const LogoLink = ({ href = '/' }: { href?: string }) => (
    <div className="p-6">
        <Link href={href} className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-blue-600 shadow-sm">
                <GraduationCap className="size-6 text-white" />
            </div>
            <span className="text-xl font-bold">Drively</span>
        </Link>
    </div>
);
