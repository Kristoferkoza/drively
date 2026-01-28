import z from 'zod';
import { categorySchema } from '../category';

const vehicleKindSchema = z.enum([
    'car',
    'motorcycle',
    'truck',
    'bus',
    'tractorTrailer',
    'other',
]);

const transmissionSchema = z.enum(['manual', 'automatic']);

const fuelTypeSchema = z.enum([
    'petrol',
    'diesel',
    'hybrid',
    'phev',
    'electric',
    'lpg',
    'cng',
    'other',
]);

const featureSchema = z.enum([
    'rearCamera',
    'parkingSensors',
    'laneAssist',
    'trafficSignRecognition',
    'autoLightsWipers',
    'ac',
    'other',
]);

const adaptationSchema = z.enum([
    'handControls',
    'leftFootAccelerator',
    'rgh',
    'wheelchairAccess',
    'other',
]);

export const vehicleSchema = z.object({
    uuid: z.uuid(),

    kind: vehicleKindSchema.default('car'),

    brand: z.string(),
    model: z.string(),
    year: z.number().int().optional(), // rocznik bywa podawany, ale nie zawsze

    category: categorySchema,

    transmission: transmissionSchema.optional(),
    fuelType: fuelTypeSchema.optional(),

    // motocykl / szczegóły techniczne (opcjonalnie)
    engineDisplacementCc: z.number().int().positive().optional(),
    powerKw: z.number().positive().optional(),

    features: z.array(featureSchema).default([]),
    adaptations: z.array(adaptationSchema).default([]),

    images: z.array(z.url()).default([]),
});

export type Vehicle = z.infer<typeof vehicleSchema>;
