import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const DOMAIN = process.env.DOMAIN;

export async function GET() {
    const isProd = process.env.NODE_ENV === 'production';
    const options = {
        path: '/',
        domain: isProd ? DOMAIN : 'localhost',
        secure: isProd || undefined,
    };

    const cookieStore = await cookies();
    cookieStore.delete({ name: 'session', ...options });

    redirect('/');
}
