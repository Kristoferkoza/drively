import type { SelectOption } from '../types';

export interface SearchableOption extends SelectOption {
    /**
     * Secondary text, shown right-aligned and searched as digits (a dialling
     * code, a licence category, a registration number).
     */
    hint?: string;
}
