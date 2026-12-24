import { cn } from '@/lib/cn';

// Every road drawing looks straight down and shares one scale: a car is 124 by 54 units.

interface CarProps {
    /** Turns the roof sign back towards the reader when the car itself is rotated. */
    signRotation?: number;
    className?: string;
}

const CarBody = () => (
    <>
        <path
            d="M20 -31h10v5h-10z M20 26h10v5h-10z"
            className="fill-gray-500"
        />
        <rect
            x="-62"
            y="-27"
            width="124"
            height="54"
            rx="15"
            className="stroke-gray-500"
            strokeWidth="1.5"
        />
        <path
            d="M22 -20 Q34 0 22 20 L10 16 Q17 0 10 -16 Z M-46 -18 Q-52 0 -46 18 L-36 15 Q-40 0 -36 -15 Z"
            className="fill-gray-800"
        />
        <path d="M56 -21h4v9h-4z M56 12h4v9h-4z" className="fill-yellow-100" />
        <path d="M-61 -21h3v9h-3z M-61 12h3v9h-3z" className="fill-red-600" />
    </>
);

/** The training car, centred on its own origin and pointing right, with the L sign on the roof. */
export const TrainingCar = ({ signRotation = 0, className }: CarProps) => (
    <g className={cn('fill-white', className)}>
        <CarBody />
        <g transform={`translate(-13 0) rotate(${signRotation})`}>
            <rect
                x="-15"
                y="-15"
                width="30"
                height="30"
                rx="4"
                className="fill-blue-600"
            />
            <path d="M-6 -10h5v15h9v5h-14z" className="fill-white" />
        </g>
    </g>
);

export const OtherCar = ({ className }: { className?: string }) => (
    <g className={cn('fill-gray-200', className)}>
        <CarBody />
    </g>
);

interface ZebraProps {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** A crossing over a horizontal road: the bars run along the traffic. */
export const Zebra = ({ x, y, width, height }: ZebraProps) => {
    const bars = Math.floor(height / 22);
    const inset = (height - (bars * 22 - 10)) / 2;

    return (
        <g className="fill-road-line">
            {Array.from({ length: bars }, (_, index) => (
                <rect
                    key={index}
                    x={x}
                    y={y + inset + index * 22}
                    width={width}
                    height="12"
                />
            ))}
        </g>
    );
};

/** Seen from above: shoulders, a head and a bag, so it does not read as a dot. */
export const Pedestrian = ({ className }: { className?: string }) => (
    <g className={className}>
        <rect
            x="-13"
            y="-7"
            width="26"
            height="14"
            rx="7"
            className="fill-navy-700"
        />
        <circle r="7.5" className="stroke-navy-700 fill-yellow-100" />
    </g>
);
