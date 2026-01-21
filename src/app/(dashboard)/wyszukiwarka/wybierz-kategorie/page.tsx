import { GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';

import { CategorySelect } from './components/CategorySelect';

export default function CourseCategorySelectPage() {
    return (
        <div className="mx-auto max-w-2xl space-y-6 p-4 pb-24">
            <DashboardHeader
                icon={GraduationCap}
                title="Zapisz się na kurs"
                description="Wybierz kategorię prawa jazdy, która Cię interesuje"
            />

            <NoticeBox
                variant="warning"
                title="Jeden kurs na raz"
                description="W jednym momencie możesz być zapisany wyłącznie na jeden kurs prawa jazdy. Nowy kurs możesz rozpocząć po zdaniu egzaminu państwowego."
            />

            <CategorySelect />
        </div>
    );
}
