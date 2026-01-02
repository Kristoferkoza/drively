import Link from 'next/link';

import { GraduationCap } from 'lucide-react';

export const LogoLink = () => (
    <div className="p-6">
        <Link href="/" className="flex items-center gap-3">
            <div className="bg-primary flex h-10 w-10 items-center justify-center rounded-xl shadow-sm">
                <GraduationCap className="text-primary-foreground size-6" />
            </div>
            <span className="text-sidebar-foreground text-xl font-bold">
                Drively
            </span>
        </Link>
    </div>
);
