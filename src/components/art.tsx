import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/themes';

const paths = {
  today:
    'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  quests: 'M3 6l2 2 4-5m3 3h9M3 16l2 2 4-5m3 3h9',
  calendar: 'M3 5h18v16H3zM3 10h18M8 2v5m8-5v5M8 15h2m4 0h2',
  companion: 'M10 3Q11 12 19 13Q11 14 10 23Q9 14 1 13Q9 12 10 3ZM19 1v6m-3-3h6',
  profile: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z',
  settings: 'M3 7h4m6 0h8M7 4h6v6H7zM3 17h9m6 0h3m-9-3h6v6h-6z',
  crest: 'M12 1 22 6v7q-2 6-10 10Q4 19 2 13V6ZM7 14l5-7 5 7-5 3z',
};
export type IconName = keyof typeof paths;
export function Icon({
  name,
  color,
  size = 23,
}: {
  name: IconName;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Landscape() {
  const { gold } = useTheme();
  return (
    <Svg
      width="100%"
      height={124}
      viewBox="0 0 640 124"
      preserveAspectRatio="xMaxYMax slice"
    >
      <Circle cx={516} cy={68} r={44} fill={gold} />
      <Circle cx={516} cy={68} r={52} stroke={gold} fill="none" opacity={0.4} />
      <Path
        d="M0 100L90 50 178 93 237 73 294 92 409 30 475 77 561 57 640 100V124H0Z"
        fill="#85aba0"
        opacity={0.6}
      />
      <Path
        d="M0 94Q120 56 252 96L350 66 420 96 535 75 640 37V124H0Z"
        fill="#34645c"
      />
      <Path
        d="M472 99V56h-4l11-18 11 18h-4v10h9V40h-4l13-21 13 21h-4v26h10V55h-4l10-16 10 16h-4v39Z"
        fill="#123534"
      />
      <Path
        d="M504 22V6l17 4-17 5M502 45h4v9h-4M478 60h3v6h-3M528 60h3v6h-3"
        fill={gold}
      />
      <Path d="M0 88Q180 150 358 101T540 91L640 62V124H0Z" fill="#123534" />
      {[300, 337, 375, 398, 567, 590, 616, 631].map((x, i) => (
        <Path
          key={x}
          transform={`translate(${x} ${i < 4 ? 91 : 75}) scale(${1 + (i % 3) * 0.45})`}
          d="M0-26l-9 18h4L-13 6H13L5-8h4Z"
          fill="#123534"
        />
      ))}
      <Path
        d="M505 84Q462 91 500 98T464 124H420Q535 107 491 101T505 84"
        fill={gold}
      />
    </Svg>
  );
}
