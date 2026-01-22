export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

export type SelectOptionInput = SelectOption | string;
