export const getTextParagraphs = (value: string): string[] =>
    value
        .split('\n')
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
