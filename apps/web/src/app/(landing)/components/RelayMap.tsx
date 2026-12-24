import { OtherCar, TrainingCar, Zebra } from '@/components/road';

import styles from './landing.module.css';

const Block = (props: {
    x: number;
    y: number;
    width: number;
    height: number;
}) => (
    <rect
        {...props}
        rx="4"
        className="fill-background stroke-kerb"
        strokeWidth="3"
    />
);

const Bay = ({ x }: { x: number }) => (
    <path d={`M${x} 724V862`} className="stroke-road-line" strokeWidth="5" />
);

const Desk = ({ x, y }: { x: number; y: number }) => (
    <g>
        <rect
            x={x}
            y={y}
            width="120"
            height="54"
            rx="4"
            className="fill-surface stroke-kerb"
            strokeWidth="3"
        />
        <rect
            x={x + 36}
            y={y + 12}
            width="48"
            height="8"
            className="fill-blue-600"
        />
        <circle
            cx={x + 60}
            cy={y + 80}
            r="17"
            className="fill-surface stroke-kerb"
            strokeWidth="3"
        />
    </g>
);

/** The kerb, the tram and the office on one street; `--pan` slides it under the screens. */
export const RelayMap = () => (
    <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
        aria-hidden="true"
    >
        <rect
            x="-2000"
            y="-1000"
            width="6000"
            height="3000"
            className="fill-pavement"
        />
        <g className={styles.relayMap}>
            {/* The street that joins all three places */}
            <rect
                x="-2000"
                y="868"
                width="7000"
                height="190"
                className="fill-road"
            />
            <path
                d="M-2000 865H70 M264 865H5000 M-2000 1061H5000"
                className="stroke-kerb"
                strokeWidth="6"
            />
            <path
                d="M-2000 963H5000"
                className="stroke-road-line"
                strokeWidth="5"
                strokeDasharray="56 40"
            />

            {/* The kerb where the lesson ends */}
            <rect
                x="70"
                y="-1000"
                width="194"
                height="1868"
                className="fill-road"
            />
            <path
                d="M67 -1000V865 M267 -1000V865"
                className="stroke-kerb"
                strokeWidth="6"
            />
            <path
                d="M167 -1000V640"
                className="stroke-road-line"
                strokeWidth="5"
                strokeDasharray="56 40"
            />
            <path
                d="M171 652H264"
                className="stroke-road-line"
                strokeWidth="9"
            />
            <g transform="translate(264 690) rotate(90)">
                <Zebra x={0} y={3} width={110} height={188} />
            </g>
            <g transform="translate(228 400) rotate(-90)">
                <TrainingCar signRotation={90} />
                <path
                    d="M53 22h9v7h-9z M-62 22h9v7h-9z"
                    className="fill-yellow-500"
                />
            </g>
            <g transform="translate(110 130) rotate(90)">
                <OtherCar />
            </g>
            <Block x={-330} y={-200} width={330} height={420} />
            <Block x={-330} y={290} width={330} height={500} />
            <Block x={330} y={-200} width={220} height={300} />
            <Block x={730} y={60} width={250} height={270} />
            <Block x={730} y={400} width={250} height={390} />

            {/* The tram the learner takes home */}
            <rect
                x="1690"
                y="-1000"
                width="200"
                height="1868"
                className="fill-road"
            />
            <path
                d="M1720 -1000V868 M1764 -1000V868 M1816 -1000V868 M1860 -1000V868"
                className="stroke-road-line"
                strokeWidth="4"
            />
            <rect
                x="1898"
                y="240"
                width="46"
                height="500"
                className="fill-background stroke-kerb"
                strokeWidth="3"
            />
            <g className={styles.relayTram}>
                <rect
                    x="1802"
                    y="0"
                    width="72"
                    height="620"
                    rx="22"
                    className="fill-white stroke-gray-500"
                    strokeWidth="2"
                />
                <path
                    d="M1802 206H1874 M1802 414H1874"
                    className="stroke-gray-500"
                    strokeWidth="8"
                />
                <path
                    d="M1812 20Q1838 8 1864 20L1860 46H1816Z"
                    className="fill-gray-800"
                />
                <path
                    d="M1824 90h28v70h-28z M1824 280h28v70h-28z M1824 488h28v70h-28z"
                    className="fill-gray-200"
                />
            </g>
            <Block x={1070} y={-120} width={240} height={420} />
            <Block x={1070} y={370} width={240} height={420} />

            {/* The office, with the school cars in front of it */}
            <rect
                x="2060"
                y="-60"
                width="880"
                height="740"
                className="fill-background stroke-gray-500"
                strokeWidth="12"
            />
            <path
                d="M2060 300H2130 M2200 300H2330V-60 M2700 -60V180 M2700 260V680"
                className="stroke-gray-500"
                strokeWidth="8"
                fill="none"
            />
            <Desk x={2110} y={60} />
            <Desk x={2110} y={420} />
            <Desk x={2760} y={60} />
            <Desk x={2760} y={420} />
            <rect
                x="2060"
                y="722"
                width="880"
                height="146"
                className="fill-road"
            />
            {[2080, 2160, 2240, 2320, 2680, 2760, 2840, 2920].map((x) => (
                <Bay key={x} x={x} />
            ))}
            <g transform="translate(2120 794) rotate(-90)">
                <TrainingCar signRotation={90} />
            </g>
            <g transform="translate(2280 794) rotate(-90)">
                <TrainingCar signRotation={90} />
            </g>
            <g transform="translate(2800 794) rotate(-90)">
                <TrainingCar signRotation={90} />
            </g>
        </g>
    </svg>
);
