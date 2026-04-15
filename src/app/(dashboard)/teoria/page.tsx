import { WorkInProgress } from '@/components/WorkInProgress';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Teoria',
    description:
        'Ćwicz pytania teoretyczne i zdaj egzamin bez problemów',
};

export default function TheoryPage() {
    return <WorkInProgress />;
}
