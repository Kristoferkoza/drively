import { formatMoney } from '@/lib/formatters/money';

import type { DriverZonePost } from '../schemas';

export const getDriverZoneMaterialPriceSummary = (
    post: Pick<
        DriverZonePost,
        'priceType' | 'priceTypeLabel' | 'priceAmount' | 'priceCurrency'
    >,
): string => {
    if (!post.priceType) return '';
    if (post.priceType === 'FREE') return post.priceTypeLabel || 'Darmowy';
    if (post.priceAmount === null) return post.priceTypeLabel || post.priceType;

    const price = formatMoney(post.priceAmount, {
        currency: post.priceCurrency || 'PLN',
        withDecimals: !Number.isInteger(post.priceAmount),
    });

    return `${post.priceTypeLabel || post.priceType} · ${price}`;
};
