/** Original line icons on a 24px grid. They inherit size and colour from CSS. */
import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function line(children: ReactNode, strokeWidth = 1.6) {
  return function Icon(props: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {children}
      </svg>
    );
  };
}

export const SearchIcon = line(<><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>, 2.6);
export const CloseIcon = line(<path d="m6 6 12 12M18 6 6 18" />, 2);
export const ChevronLeft = line(<path d="m15 5-7 7 7 7" />, 2.2);
export const ChevronRight = line(<path d="m9 5 7 7-7 7" />, 2.2);
export const ChevronDown = line(<path d="m5 9 7 7 7-7" />, 2.2);
export const ArrowRight = line(<path d="M4 12h16m-6-6 6 6-6 6" />, 2.2);
export const MinusIcon = line(<path d="M6 12h12" />, 2);
export const PlusIcon = line(<path d="M12 6v12M6 12h12" />, 2);
export const CheckIcon = line(<path d="m5 12.5 4.5 4.5L19 7.5" />, 2.4);
export const MenuIcon = line(<path d="M4 7h16M4 12h16M4 17h16" />, 2);
export const GlobeIcon = line(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3.5 6 3.5 9S15 18 12 21c-3-3-3.5-6-3.5-9S9 6 12 3Z" /></>);
export const UserIcon = line(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5c1-2.8 3-4 5.500-4s4.500 1.200 5.500 4" /></>);
export const ShareIcon = line(<path d="M12 15V4m-4 4 4-4 4 4M5 12v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7" />);
export const FilterIcon = line(<><path d="M4 7h9m6 0h1M4 17h1m6 0h9" /><circle cx="16" cy="7" r="2.500" /><circle cx="8" cy="17" r="2.500" /></>);
export const GridIcon = line(<path d="M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01" />, 3.4);
export const PinIcon = line(<><path d="M12 21c4.500-4.600 7-8.200 7-11.200A7 7 0 0 0 5 9.800C5 12.800 7.500 16.400 12 21Z" /><circle cx="12" cy="10" r="2.500" /></>);
export const CalendarIcon = line(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>);
export const FlagIcon = line(<path d="M6 21V4h11l-2 4 2 4H6" />);
export const MapIcon = line(<path d="m9 5-5 2v12l5-2 6 2 5-2V5l-5 2-6-2Zm0 0v12m6-10v12" />);
export const TrashIcon = line(<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" />);
export const HomeIcon = line(<path d="M4 11.500 12 4l8 7.500V20h-5.500v-5h-5v5H4Z" />);
export const TripsIcon = line(<><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M9 8V5h6v3M4 13h16" /></>);
export const ChatIcon = line(<path d="M4 5h16v11H10l-4 4v-4H4Z" />);
export const BellIcon = line(<path d="M6 16V11a6 6 0 1 1 12 0v5l1.500 2h-15ZM10 20.500h4" />);
export const MedalIcon = line(<><circle cx="12" cy="15" r="5" /><path d="m9 10-3-7h4l2 4 2-4h4l-3 7M12 13v4" /></>);
export const TagIcon = line(<><path d="M4 4h8l8 8-8 8-8-8Z" /><circle cx="8.500" cy="8.500" r="1" /></>);
export const MoonIcon = line(<path d="M20 14.5A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z" />);
export const SunIcon = line(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400" /></>);
export const SendIcon = line(<path d="M12 20V5m-6 6 6-6 6 6" />, 2.2);

const HEART = "M12 20.500C5.500 16 2.800 12.500 2.800 8.800A4.900 4.900 0 0 1 12 6.600a4.900 4.900 0 0 1 9.200 2.200c0 3.700-2.700 7.200-9.200 11.700Z";

export function HeartIcon({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" strokeWidth={1.8} {...props}>
      <path d={HEART} fill={filled ? "#ff385c" : "var(--heart-fill, none)"} stroke="var(--heart-stroke, currentColor)" />
    </svg>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" {...props}>
      <path d="m12 2 3 6.600 7.200.800-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600Z" />
    </svg>
  );
}

/** A wreath branch for the Guest favourite badge; flip it for the right side. */
export function LaurelIcon({ flip = false, ...props }: IconProps & { flip?: boolean }) {
  return (
    <svg viewBox="0 0 20 36" width="20" height="36" fill="currentColor" aria-hidden="true" style={{ transform: flip ? "scaleX(-1)" : undefined }} {...props}>
      <path d="M17 33C9 30 4 23 5 12" fill="none" stroke="currentColor" strokeWidth="1.500" />
      {[[6, 7, 10], [3, 14, -30], [10, 13, 40], [4, 21, -50], [12, 20, 25], [8, 28, -65], [16, 26, 10]].map(([x, y, angle]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2" ry="4" transform={`rotate(${angle} ${x} ${y})`} />
      ))}
    </svg>
  );
}

/** Our own mark: a roof over a bed-shaped smile. */
export function LogoMark(props: IconProps) {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 15 16 4l12 11v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" />
      <path d="M11 18.500c1.200 2.700 3 4 5 4s3.800-1.300 5-4" />
    </svg>
  );
}

const AMENITY_PATHS: Record<string, ReactNode> = {
  wifi: <path d="M3 9a13 13 0 0 1 18 0M6 12.500a8.500 8.500 0 0 1 12 0M9 16a4.200 4.200 0 0 1 6 0M12 19.500h.01" />,
  kitchen: <path d="M7 3v7m-3-7v4a3 3 0 0 0 6 0V3M7 10v11M17 21v-7h-3c0-6 1-9 3-11Z" />,
  tv: <path d="M3 5h18v12H3ZM8 21h8" />,
  ac: <path d="M3 5h18v7H3ZM7 9h10M7 16v3m5-3v4m5-4v3" />,
  heating: <path d="M5 6v13M9.500 6v13M14.500 6v13M19 6v13M3 9h18M3 16h18" />,
  washer: <><rect x="4" y="3" width="16" height="18" rx="2" /><circle cx="12" cy="13" r="4.500" /><path d="M7 6h3" /></>,
  dryer: <><rect x="4" y="3" width="16" height="18" rx="2" /><circle cx="12" cy="13" r="4.500" /><path d="M10 13c1-1.500 3 1.500 4 0M7 6h3" /></>,
  iron: <path d="M3 18h18c0-6-3-9-8-9H8M5 18c0-3 2-5 6-5M8 5h9l1 4" />,
  hairdryer: <path d="M4 5h10a4.500 4.500 0 0 1 0 9H9L4 12ZM10 14l1 7h3l-1-7M18.500 9.500H21" />,
  hotwater: <path d="M8 3c-2 2 2 3 0 5m4-5c-2 2 2 3 0 5m4-5c-2 2 2 3 0 5M4 12h16c0 5-3 8-8 8s-8-3-8-8Z" />,
  shampoo: <path d="M8 10h8v11H8ZM10 10V6h4v4M12 6V3h4M10.500 15h3" />,
  crib: <path d="M4 5v15M20 5v15M4 9h16M4 17h16M8 9v8m4-8v8m4-8v8" />,
  fireplace: <path d="M4 4h16v16H4ZM12 18c-2.500 0-3.500-1.500-3.500-3.200 0-2.300 2.500-3 2.500-5.800 2.500 1.300 4.500 3.200 4.500 5.800 0 1.700-1 3.200-3.500 3.200Z" />,
  smoke: <><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="3" /><path d="M12 6.500h.01M17.500 12h.01M12 17.500h.01M6.500 12h.01" /></>,
  co: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M11 10a2.500 2.500 0 1 0 0 4" /><circle cx="15" cy="12" r="1.500" /></>,
  firstaid: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V4h6v3M12 10.500v6M9 13.500h6" /></>,
  workspace: <path d="M5 5h14v9H5ZM3 17h18M6 17v3M18 17v3" />,
  breakfast: <path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 3v3m4-3v3" />,
  coffee: <path d="M6 3h12v4H6ZM8 7v13h9M8 12h7v5H8" />,
  grill: <path d="M4 9h16c0 4-3 7-8 7s-8-3-8-7ZM9 15.500 7 21M15 15.500l2 5.500M9 3v3m6-3v3" />,
  garden: <path d="M12 21v-9M12 12c-5 0-7-3-7-7 5 0 7 3 7 7Zm0 3c4 0 6-2 6.500-6-4 0-6.500 2-6.500 6ZM5 21h14" />,
  balcony: <path d="M6 11V3h12v8M4 11h16v10H4Zm4 0v10m4-18v18m4-10v10" />,
  parking: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M10 17V8h3a2.800 2.800 0 0 1 0 5.600h-3" /></>,
  pool: <path d="M3 18c2 0 2 1.500 4.500 1.500S10 18 12 18s2 1.500 4.500 1.500S19 18 21 18M8 15V6a2 2 0 0 1 4 0M16 15V6a2 2 0 0 1 4 0M8 10h8" />,
  hottub: <path d="M3 12h18v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM8 3c-1.500 2 1.500 3.500 0 5.500m4-5.500c-1.500 2 1.500 3.500 0 5.500m4-5.500c-1.500 2 1.500 3.500 0 5.500" />,
  gym: <path d="M6 7v10M3 9.500v5M18 7v10M21 9.500v5M6 12h12" />,
  ev: <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M15 11h2a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3M10.500 7 8 11.500h4L9.500 16" />,
  key: <><circle cx="8" cy="12" r="4" /><path d="M12 12h9v3.500M17.500 12v3" /></>,
  smoking: <path d="M3 15h13v4H3ZM19 15v4M21.500 15v4M18 11c0-2-3-1.500-3-4s3-2 3-4" />,
  stepfree: <path d="M3 19h18L3 10Z" />,
  accessible: <><circle cx="11" cy="4.500" r="1.500" /><path d="M11 8v6h5l2.500 5M11 10.500h4M8.500 12a4.500 4.500 0 1 0 5.500 6" /></>,
  grabbar: <path d="M5 5v9a3 3 0 0 0 3 3h11M3 5h4M19 15v4" />,
};

export function AmenityIcon({ name, ...props }: IconProps & { name: string }) {
  const Icon = AMENITY_ICONS[name] ?? CheckIcon;
  return <Icon {...props} />;
}
const AMENITY_ICONS = Object.fromEntries(
  Object.entries(AMENITY_PATHS).map(([name, path]) => [name, line(path, 1.500)]),
);

const CATEGORY_PATHS: Record<string, ReactNode> = {
  icons: <path d="m12 3 2.500 6 6.500.500-5 4.200 1.600 6.300-5.600-3.500L6.400 20 8 13.700 3 9.500 9.500 9Z" />,
  "amazing-views": <path d="M3 19 9 8l4 6 2.500-3.500L21 19ZM16.500 6.500h.01" />,
  trending: <path d="M12 21c-4 0-6.500-2.500-6.500-6 0-4.500 4.500-6 4.500-12 5 2.500 8.500 7 8.500 12 0 3.500-2.500 6-6.500 6Z" />,
  "amazing-pools": AMENITY_PATHS.pool,
  beachfront: <path d="M12 8v13M4 12a8 8 0 0 1 16 0ZM5 21h14M12 4v0" />,
  cabins: <path d="M3 12 12 4l9 8M5.500 10v10h13V10M5.500 14h13M10 20v-6h4v6" />,
  countryside: <path d="M3 19c4-6 8-6 18-6M3 13c3-3 6-3 9-1M17 12V6m-2.500 3C14.500 6 16 4 17 4s2.500 2 2.500 5Z" />,
  "tiny-homes": <path d="M6 11l6-6 6 6v7H6ZM10 18v-4h4v4M3 18h18M8.500 21h.01M15.500 21h.01" />,
  treehouses: <path d="M12 21v-8M8 21h8M6 13h12M8 13V8l4-3 4 3v5M4.500 9.500A4 4 0 0 1 8 4M19.500 9.500A4 4 0 0 0 16 4" />,
  design: <path d="M4 20 12 4l8 16ZM8 12h8M12 4v16" />,
  lakefront: <path d="M4 12 9 6l5 6M14 12l3-3.500 3 3.500M3 16c2 0 2 1.300 4.500 1.300S10 16 12 16s2 1.300 4.500 1.300S19 16 21 16M7 20.500h10" />,
  islands: <path d="M3 19h18M6 19c1-3 3.500-4 6-4s5 1 6 4M12 15c0-4 .500-6 2-8M14 7c-2.500-2-5-1.500-6 .500M14 7c2-1.500 4.500-1 5.500 1.500M14 7c0-2 1-3.500 3-4" />,
  camping: <path d="M3 20 12 5l9 15ZM12 12l-4.500 8h9ZM10.500 3 12 5l1.500-2" />,
  farms: <path d="M4 20V10l4-5h8l4 5v10ZM9 20v-6h6v6M9 14l6 6M15 14l-6 6" />,
  castles: <path d="M4 21V6h3v2h3V6h4v2h3V6h3v15ZM10 21v-5a2 2 0 0 1 4 0v5M12 6V2l3 1.500" />,
  mansions: <path d="M3 20h18M5 20v-9h14v9M3.500 11 12 4l8.500 7M9 11v9M15 11v9" />,
  luxe: <path d="M6 4h12l3.500 5L12 21 2.500 9ZM2.500 9h19M9 9l3 12 3-12" />,
  "off-the-grid": <><circle cx="17" cy="6" r="2.500" /><path d="M3 20 9 10l6 10ZM15 20l2.500-4 3.500 4" /></>,
  surfing: <path d="M7 21C4 14 7 6 16 3c2 8-1 15-9 18ZM8 19l7-14M15 19c2 0 2 1.500 6 1.500" />,
  skiing: <path d="M4 21 16 3M8 21 20 3M3 12l4 2M18 14l3 2" />,
  "national-parks": <path d="M8 20v-4M8 4l-4.500 7H6l-3 5h10l-3-5h2.500ZM17 20v-3M17 9l-3 5h1.500L14 17h6l-1.500-3H20Z" />,
  tropical: <path d="M11 21c0-6 .500-9 2-12M13 9C10 6 6 6.500 4.500 10M13 9c3-3 6.500-2 7.500 1.500M13 9c0-3 1.500-5.500 5-5.500M13 9c-1-3-3-5-6-5M7 21h9" />,
  desert: <path d="M12 21V5a2 2 0 0 1 4 0M12 16H9a2.500 2.500 0 0 1-2.500-2.500V10M12 13h4a2.500 2.500 0 0 0 2.500-2.500V9M4 21h16" />,
  houseboats: <path d="M3 15h18l-3 5H6ZM6 15V9h10v6M9 9V5M6 9l3-4 7 4" />,
  "a-frames": <path d="M12 3 4 21h16ZM9.500 21v-6h5v6M7.500 13h9" />,
  rooms: <path d="M3 19v-7h18v7M3 16h18M5 12V6h14v6M8 12V9.500h3.500V12M12.500 12V9.500H16V12" />,
  caves: <path d="M3 20c0-9 3-15 9-15s9 6 9 15ZM9 20c0-5 1-8 3-8s3 3 3 8" />,
};
const CATEGORY_ICONS = Object.fromEntries(
  Object.entries(CATEGORY_PATHS).map(([slug, path]) => [slug, line(path, 1.500)]),
);

export function CategoryIcon({ slug, ...props }: IconProps & { slug: string }) {
  const Icon = CATEGORY_ICONS[slug] ?? HomeIcon;
  return <Icon {...props} />;
}

/* Small colour illustrations for the header tabs. */

export function GlobeArt(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" {...props}>
      <path d="M35 9a18 18 0 0 1-17 30" fill="none" stroke="#a87a3d" strokeWidth="2.500" />
      <path d="M17 44h14l-3-5h-8Z" fill="#8a5f2c" />
      <circle cx="22" cy="21" r="15" fill="#bfe3ea" />
      <path d="M13 12c5-4 9-3 10 0s-3 4-3 7-5 3-7 1-3-5 0-8Zm11 11c4-2 9 0 9 3s-5 8-8 7-5-8-1-10Z" fill="#e0b95c" />
    </svg>
  );
}

export function HouseArt(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" {...props}>
      <circle cx="37" cy="14" r="8" fill="#6da54c" />
      <path d="M36 20h3v20h-3Z" fill="#7b5a3a" />
      <path d="M6 20 32 11v29H6Z" fill="#d9dde1" />
      <path d="m3 21 31-11v3L4 24Z" fill="#5e6770" />
      <path d="M20 27h7v13h-7Z" fill="#e0395f" />
      <path d="M10 27h6v6h-6Z" fill="#8fc4da" />
    </svg>
  );
}

export function BalloonArt(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" {...props}>
      <path d="M24 3c9 0 15 6 15 14 0 7-6 13-11 18h-8C15 30 9 24 9 17 9 9 15 3 24 3Z" fill="#e5483f" />
      <path d="M24 3c5 0 8 6 8 14s-3 14-5 18h-6c-2-4-5-10-5-18s3-14 8-14Z" fill="#f6a13a" />
      <path d="M24 3c2 0 3.500 6 3.500 14S26 31 25 35h-2c-1-4-2.500-10-2.500-18S22 3 24 3Z" fill="#e5483f" />
      <path d="M20 38h8v6h-8Z" fill="#a87442" />
    </svg>
  );
}

export function BellArt(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" {...props}>
      <circle cx="24" cy="11" r="3" fill="#59636d" />
      <path d="M8 34c0-11 7-19 16-19s16 8 16 19Z" fill="#7d8a96" />
      <path d="M13 31c1-7 5-12 10-12-3 3-5 7-5 12Z" fill="#c9d3db" />
      <path d="M5 34h38v4H5Z" fill="#434b54" />
    </svg>
  );
}
