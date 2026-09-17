// Every screen address the app navigates to, in one place, the way apps/web keeps
// them under lib/routes. A path written at a call site could name a screen that no
// longer exists, and nothing would say so until somebody tapped the button.

/** A template like `/kurs/{uuid}/jazdy` yields its param names. */
type ExtractRouteParams<TPath extends string> =
    TPath extends `${string}{${infer Param}}${infer Rest}`
        ? Param | ExtractRouteParams<Rest>
        : never;

type RouteParams<TPath extends string> = {
    [K in ExtractRouteParams<TPath>]: string;
};

const TOKEN_REGEX = /\{([^}]+)\}/g;

class RoutePath<TPath extends string> {
    constructor(readonly template: TPath) {}

    /** The arity is enforced at compile time, so the throw only fires on an empty param. */
    format(
        ...[params]: ExtractRouteParams<TPath> extends never
            ? []
            : [params: RouteParams<TPath>]
    ): string {
        if (!params) return this.template;

        const values = new Map<string, string>(Object.entries(params));

        return this.template.replace(TOKEN_REGEX, (_, key: string) => {
            const value = values.get(key);

            if (!value) throw new Error('Missing value for route param');

            return encodeURIComponent(value);
        });
    }
}

const routePath = <TPath extends string>(template: TPath): RoutePath<TPath> =>
    new RoutePath(template);

export const authRoutes = {
    login: routePath('/login'),
    register: routePath('/rejestracja'),
    passwordReset: routePath('/reset-hasla'),
    consents: routePath('/zgody'),
};

export const tabRoutes = {
    home: routePath('/'),
    work: routePath('/praca'),
    courses: routePath('/kursy'),
    theory: routePath('/teoria'),
    calendar: routePath('/kalendarz'),
    driverZone: routePath('/strefa-kierowcy'),
    search: routePath('/wyszukiwarka'),
    notifications: routePath('/powiadomienia'),
    profile: routePath('/profil'),
};

export const courseRoutes = {
    detail: routePath('/kurs/{uuid}'),
    book: routePath('/kurs/{uuid}/umow'),
    lessons: routePath('/kurs/{uuid}/jazdy'),
    messages: routePath('/kurs/{uuid}/wiadomosci'),
    formalities: routePath('/kurs/{uuid}/formalnosci'),
    exams: routePath('/kurs/{uuid}/egzaminy'),
};

export const theoryRoutes = {
    exam: routePath('/teoria/egzamin'),
    review: routePath('/teoria/powtorka'),
    mistakes: routePath('/teoria/bledy'),
    offline: routePath('/teoria/offline'),
    categories: routePath('/teoria/kategorie'),
    category: routePath('/teoria/kategorie/{categoryId}'),
    history: routePath('/teoria/historia'),
};

export const profileRoutes = {
    data: routePath('/profil/dane'),
    preferences: routePath('/profil/preferencje'),
    security: routePath('/profil/bezpieczenstwo'),
    services: routePath('/profil/uslugi'),
    payments: routePath('/profil/platnosci'),
    reportProblem: routePath('/profil/zglos-problem'),
    deleteAccount: routePath('/profil/usun-konto'),
    complaint: routePath('/profil/reklamacja/{uuid}'),
};

export const paymentRoutes = {
    detail: routePath('/platnosc/{uuid}'),
};

export const driverZoneRoutes = {
    post: routePath('/strefa-kierowcy/{uuid}'),
    materials: routePath('/strefa-kierowcy/materialy'),
    news: routePath('/strefa-kierowcy/aktualnosci'),
    saved: routePath('/strefa-kierowcy/zapisane'),
};

export const searchRoutes = {
    school: routePath('/szkola-jazdy/{uuid}'),
};

export const schoolRoutes = {
    // Served by `szkola/[section].tsx` only when no static sibling matches.
    section: routePath('/szkola/{section}'),
    offer: routePath('/szkola/oferta'),
    overdueDocumentation: routePath('/szkola/dokumentacja-zalegla'),
    documentation: routePath('/szkola/dokumentacja/{uuid}'),
    slots: routePath('/szkola/sloty'),
    waitingStudents: routePath('/szkola/kursanci-oczekujacy'),
    student: routePath('/szkola/kursant/{uuid}'),
    tasks: routePath('/szkola/zadania'),
    inquiries: routePath('/szkola/zapytania'),
    lessons: routePath('/szkola/jazdy'),
    lesson: routePath('/szkola/jazda/{uuid}'),
    availability: routePath('/szkola/dostepnosc'),
    staffMember: routePath('/szkola/pracownik/{uuid}'),
    vehicle: routePath('/szkola/pojazdy/{uuid}'),
    thread: routePath('/szkola/wiadomosci/{uuid}'),
};
