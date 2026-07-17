const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate());

const addYears = (d: Date, years: number) => {
    const r = new Date(d);
    r.setFullYear(r.getFullYear() + years);
    return r;
};

const subMonthsClamped = (d: Date, months: number) => {
    const r = new Date(d);
    const day = r.getDate();

    r.setDate(1);
    r.setMonth(r.getMonth() - months);

    const lastDay = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
    r.setDate(Math.min(day, lastDay));

    return r;
};

export const isEligibleForCategory = (
    dateOfBirth: Date,
    minAge: number,
    now = new Date(),
) => {
    if (!(dateOfBirth instanceof Date) || Number.isNaN(dateOfBirth.getTime()))
        return false;

    const today = startOfDay(now);

    // The day on which the user turns minAge
    const requiredBirthday = startOfDay(addYears(dateOfBirth, minAge));

    // Can be selected at most 3 months earlier
    const windowStart = startOfDay(subMonthsClamped(requiredBirthday, 3));

    return today >= windowStart;
};
