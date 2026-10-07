// Folds the Polish alphabet down to ASCII so "lotwa" finds "Łotwa" and "zaba"
// finds "Żaba". The combining marks fall out under NFD; the crossed L is a single
// code point and does not, so it is replaced first.
export const foldPolish = (text: string) =>
    text.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
