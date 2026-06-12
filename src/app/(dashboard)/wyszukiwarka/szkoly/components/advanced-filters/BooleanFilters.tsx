import type {
    SchoolSearchActions,
    SchoolSearchFlags,
} from '../../lib/filterTypes';
import { CheckboxFilterOption } from './CheckboxFilterOption';

interface BooleanFiltersProps {
    actions: SchoolSearchActions;
    flags: SchoolSearchFlags;
}

export const BooleanFilters = ({ actions, flags }: BooleanFiltersProps) => (
    <div className="space-y-3 rounded-lg border p-3">
        <CheckboxFilterOption
            id="installments-filter"
            checked={flags.hasInstallmentsFilter}
            label="Pokazuj tylko kursy z dostępnymi ratami"
            onCheckedChange={actions.setInstallments}
        />

        <CheckboxFilterOption
            id="verified-school-filter"
            checked={flags.hasVerifiedFilter}
            label="Pokazuj tylko zweryfikowane OSK"
            onCheckedChange={actions.setVerifiedOnly}
        />

        <CheckboxFilterOption
            id="available-now-filter"
            checked={flags.hasAvailableNowFilter}
            label="Pokazuj tylko kursy, które możesz rozpocząć teraz"
            onCheckedChange={actions.setAvailableNow}
        />
    </div>
);
