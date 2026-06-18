export type PaymentCheckoutSourceType =
    | 'driver_zone_material'
    | 'school_service';

export interface PaymentSchoolServiceCheckoutItem {
    serviceUuid: string;
    quantity: number;
}
