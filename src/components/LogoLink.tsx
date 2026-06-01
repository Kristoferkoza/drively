import Image from 'next/image';
import Link from 'next/link';

const LOGO_ICON_SIZE = 40;

export const LogoLink = ({ href = '/' }: { href?: string }) => (
    <Link href={href} className="flex items-center gap-2 sm:gap-3">
        <Image
            src="/favicon.ico"
            alt=""
            width={LOGO_ICON_SIZE}
            height={LOGO_ICON_SIZE}
            className="size-8 shrink-0 rounded-md shadow-sm sm:size-10"
            aria-hidden="true"
            unoptimized
        />
        <span className="text-lg font-bold sm:text-xl">Drively</span>
    </Link>
);
