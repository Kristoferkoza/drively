import { DetailItem, DetailList } from '@/components/detail-list';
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
} from '../../lib/schemas/seller-account';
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
                    <DetailList columns={3}>
                        <DetailItem label="NIP" valueClassName="font-bold">
                            {account.taxId || 'brak'}
                        </DetailItem>
                        <DetailItem label="REGON" valueClassName="font-bold">
                            {account.registryId || 'brak'}
                        </DetailItem>
                        <DetailItem label="Rachunek" valueClassName="font-bold">
                            {account.bankAccount || 'brak'}
                        </DetailItem>
                    </DetailList>
                )}
            </CardContent>
        </Card>
    );
};
