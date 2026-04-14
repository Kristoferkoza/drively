import type { Metadata } from 'next';

import { WorkInProgress } from '@/components/WorkInProgress';

export const metadata: Metadata = {
    title: 'Moje kursy',
    description: 'Zobacz listę swoich kursów w aplikacji Drively.',
};

export default function MyCoursesPage() {
    return <WorkInProgress />;
}
