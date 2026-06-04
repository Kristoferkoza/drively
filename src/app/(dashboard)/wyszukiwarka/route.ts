import { redirect } from 'next/navigation';

export async function GET() {
    redirect(`/wyszukiwarka/wybierz-kategorie`);
}
