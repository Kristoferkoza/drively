import type { Metadata } from 'next';

import { WorkInProgress } from '@/components/WorkInProgress';

export const metadata: Metadata = {
    title: 'Społeczność',
    description: 'Przeglądaj nowości w świecie nauki na prawo jazdy.',
};

export default function CommunityPage() {
    return <WorkInProgress />;
}
