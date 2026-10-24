import type {
    SchoolSearchActions,
    SchoolSearchFlags,
} from '@/components/school-search/filter-types';

import { CheckboxFilterOption } from './CheckboxFilterOption';

interface BooleanFiltersProps {
    actions: SchoolSearchActions;
    flags: SchoolSearchFlags;
}

export const BooleanFilters = ({ actions, flags }: BooleanFiltersProps) => (
    <fieldset className="space-y-2">
        <legend className="font-bold">Dodatkowe warunki</legend>
        <div className="space-y-3">
            <CheckboxFilterOption
                id="installments-filter"
                checked={flags.hasInstallmentsFilter}
                label="Pokazuj tylko kursy z dostępnymi ratami"
                onCheckedChange={actions.setInstallments}
            />

            <CheckboxFilterOption
                id="verified-school-filter"
                checked={flags.hasVerifiedFilter}
                label="Pokazuj tylko szkoły z potwierdzonym wpisem w rejestrze"
                onCheckedChange={actions.setVerifiedOnly}
            />

            <CheckboxFilterOption
                id="available-now-filter"
                checked={flags.hasAvailableNowFilter}
                label="Pokazuj tylko kursy, które możesz rozpocząć teraz"
                onCheckedChange={actions.setAvailableNow}
            />

            {/* Published slots, not a declaration: the filter finds schools that opened weekend hours
                for booking, and the label says so, so a school without a schedule here is not misread. */}
            <CheckboxFilterOption
                id="weekend-filter"
                checked={flags.hasWeekendFilter}
                label="Pokazuj tylko szkoły z wolnymi terminami w weekend"
                onCheckedChange={actions.setWeekend}
            />
        </div>
    </fieldset>
);
