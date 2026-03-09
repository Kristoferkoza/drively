import { StudentsView } from './components/StudentsView';

export default async function StudentsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    const canManageStudents = true;

    return (
        <StudentsView schoolUuid={uuid} canManageStudents={canManageStudents} />
    );
}
