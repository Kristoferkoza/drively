import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import {
    describeSellerAccountState,
    type SellerAccount,
} from '../../lib/seller-account-schemas';
import { SellerCompanyDataForm } from './SellerCompanyDataForm';

interface SellerAccountCardProps {
    schoolSlug: string;
    account: SellerAccount;
    canManage: boolean;
}

const TONE_VARIANT = {
    ready: 'success',
    waiting: 'pending',
    missing: 'warning',
} as const;

export const SellerAccountCard = ({
    schoolSlug,
    account,
    canManage,
}: SellerAccountCardProps) => {
    const state = describeSellerAccountState(account);

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    Dane firmy
                    <Badge variant={TONE_VARIANT[state.tone]}>
                        {account.statusLabel}
                    </Badge>
                </CardTitle>
                <CardDescription>{state.headline}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm">{state.hint}</p>

                {canManage ? (
                    <SellerCompanyDataForm
                        bankAccount={account.bankAccount}
                        registryId={account.registryId}
                        schoolSlug={schoolSlug}
                        taxId={account.taxId}
                    />
                ) : (
                    <dl className="grid gap-2 text-sm sm:grid-cols-3">
                        <div>
                            <dt className="text-muted-foreground">NIP</dt>
                            <dd className="font-bold">
                                {account.taxId || 'brak'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">REGON</dt>
                            <dd className="font-bold">
                                {account.registryId || 'brak'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">Rachunek</dt>
                            <dd className="font-bold">
                                {account.bankAccount || 'brak'}
                            </dd>
                        </div>
                    </dl>
                )}
            </CardContent>
        </Card>
    );
};
