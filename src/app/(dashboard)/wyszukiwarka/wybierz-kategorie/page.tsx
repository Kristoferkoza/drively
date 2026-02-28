import { GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';

import { CategorySelect } from './components/CategorySelect';

export default function CourseCategorySelectPage() {
    const dateOfBirth = new Date('2005-01-01'); // TODO: get real user age
    return (
        <div className="space-y-6">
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

            <CategorySelect dateOfBirth={dateOfBirth} />
        </div>
    );
}
