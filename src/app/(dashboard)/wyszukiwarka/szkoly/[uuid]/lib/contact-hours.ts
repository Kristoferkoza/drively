export interface ContactHourItem {
    label?: string;
    description: string;
}

const openingHoursSeparator = /\r?\n|;/;

export const parseContactHours = (openingHours: string): ContactHourItem[] =>
    openingHours
        .split(openingHoursSeparator)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
            const separatorIndex = line.indexOf(':');
            if (separatorIndex <= 0) {
                return { description: line };
            }

            const label = line.slice(0, separatorIndex).trim();
            const description = line.slice(separatorIndex + 1).trim();
            if (!label || !description) {
                return { description: line };
            }

            return { label, description };
        });
