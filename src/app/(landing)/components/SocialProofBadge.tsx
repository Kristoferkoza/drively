import { Star } from 'lucide-react';

export const SocialProofBadge = () => (
    <div className="bg-card/20 border-card/30 animate-fade-up mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 backdrop-blur-sm">
        <div className="flex">
            {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="text-yellow-500 fill-yellow-500 size-4" />
            ))}
        </div>
        <span className="text-card text-sm">4.9 w App Store</span>
    </div>
);
