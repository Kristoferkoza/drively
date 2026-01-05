import { Star } from 'lucide-react';

export const SocialProofBadge = () => (
    <div
        className="animate-fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/20 px-4 py-2 backdrop-blur-sm"
        aria-label="Ocena 4.9 w App Store"
    >
        <span className="flex" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, i) => (
                <Star
                    key={i}
                    className="size-4 shrink-0 fill-yellow-500 text-yellow-500"
                    aria-hidden="true"
                />
            ))}
        </span>

        <span className="text-sm text-white">4.9 w App Store</span>
    </div>
);
