import { redirect } from 'next/navigation';


// TODO: make this reusable, extract somewhere
// const notFound = async (request: NextRequest) => {
//     const origin = new URL(request.url).origin;
//     const response = await fetch(`${origin}/not-found`);

//     if (response.status !== 404 && !response.ok) {
//         return new NextResponse('Not Found', {
//             status: 404,
//             headers: { 'Content-Type': 'text/plain' },
//         });
//     }

//     const content = await response.text();
//     return new NextResponse(content, {
//         status: 404,
//         headers: { 'Content-Type': 'text/html' },
//     });
// };

export async function GET(
    // request: NextRequest,
) {
    // const profile = await getMyProfileBasic();
    // if (!profile) throw new Error('/zajecia/spotkanie/[uuid]/ PROFILE BASIC');

    // if (!isStaffUserType(profile.userType)) {
    //     console.error('[ACCESS_DENIED] /zajecia/spotkanie/[uuid]/');
    //     return notFound(request);
    // }
    redirect(`/wyszukiwarka/wybierz-kategorie`);
}
