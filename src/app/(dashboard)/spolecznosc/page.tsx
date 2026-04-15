import { WorkInProgress } from '@/components/WorkInProgress';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Społeczność',
    description:
        'Przeglądaj nowości w świecie nauki na prawo jazdy.',
};

export default function CommunityPage() {
    return <WorkInProgress />;
}
