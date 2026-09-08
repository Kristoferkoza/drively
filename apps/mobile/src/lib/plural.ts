// Polish has three plural forms and the rule is not "one or many": the form
// depends on the last two digits, so 22 takes the same one as 2 while 12 does
// not. `Intl.PluralRules` would answer this, but Hermes ships a limited ICU on
// React Native, so the rule is spelled out here.
export function plural(
    count: number,
    one: string,
    few: string,
    many: string,
): string {
    if (count === 1) return one;

    const lastTwo = Math.abs(count) % 100;
    const last = Math.abs(count) % 10;
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
    return many;
}
