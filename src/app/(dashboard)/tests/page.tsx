import { Badge } from '@/components/ui/badge';

export default function Page() {
    return (
        <div className="space-y-6 p-8">
            <h1 className="text-3xl font-bold">Testowe Warianty Badge</h1>
            <p className="text-lg text-gray-600">
                Poniżej znajdują się wszystkie dostępne warianty badge:
            </p>

            <div className="space-y-4">
                <div>
                    <h2 className="text-2xl font-semibold">Domyślny</h2>
                    <Badge variant="default">Domyślny Badge</Badge>
                </div>
                <div>
                    <h2 className="text-2xl font-semibold">Sukces</h2>
                    <Badge variant="success">Sukces Badge</Badge>
                </div>
                <div>
                    <h2 className="text-2xl font-semibold">Ostrzeżenie</h2>
                    <Badge variant="warning">Ostrzeżenie Badge</Badge>
                </div>
                <div>
                    <h2 className="text-2xl font-semibold">Destrukcyjny</h2>
                    <Badge variant="destructive">Destrukcyjny Badge</Badge>
                </div>
                <div>
                    <h2 className="text-2xl font-semibold">Oczekujący</h2>
                    <Badge variant="pending">Oczekujący Badge</Badge>
                </div>
            </div>
        </div>
    );
}
