import { redirect } from 'next/navigation';

import { searchRoutes } from '@/lib/routes';

export function GET() {
    redirect(searchRoutes.categoryPicker.format());
}
