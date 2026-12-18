import type { ComponentType, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Svg>
);

export const HeartIcon = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Svg {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.500 15.400 12 20 12 20Z" />
  </Svg>
);

export const CartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 4h2.2l2 11h10.2l2-8H6.200" />
    <circle cx="9" cy="19.500" r="1.300" />
    <circle cx="17" cy="19.500" r="1.300" />
  </Svg>
);

export const UserIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="3.800" />
    <path d="M4.500 20c.8-3.600 3.700-5.500 7.500-5.500s6.700 1.900 7.500 5.500" />
  </Svg>
);

export const ChevronDownIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);

export const ChevronLeftIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m15 6-6 6 6 6" />
  </Svg>
);

export const ChevronRightIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);

export const SwapIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 8h14m-3-3 3 3-3 3M20 16H6m3-3-3 3 3 3" />
  </Svg>
);

export const GridIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="4" width="6.500" height="6.500" rx="1.500" />
    <rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500" />
    <rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500" />
    <rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500" />
  </Svg>
);

export const ListIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="4.500" width="16" height="5" rx="1.500" />
    <rect x="4" y="14.500" width="16" height="5" rx="1.500" />
  </Svg>
);

export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
);

export const FilterIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </Svg>
);

export const PlusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const MinusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14" />
  </Svg>
);

export const TrashIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M9 7V4.500h6V7M6.500 7l1 13h9l1-13" />
  </Svg>
);

export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 12.500 4.500 4.500L19 7.500" />
  </Svg>
);

export const AlertIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.500v5.500M12 16.500v.01" />
  </Svg>
);

export const BoxIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m12 3 8 4.200v9.600L12 21l-8-4.200V7.200L12 3ZM4 7.200l8 4.300 8-4.300M12 11.500V21" />
  </Svg>
);

/* ---- Category icons (outline style, drawn on a 48px grid) ---- */

function CategorySvg({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

const AllDevicesIcon = (p: IconProps) => (
  <CategorySvg {...p}>
    <rect x="5" y="9" width="28" height="19" rx="2.500" />
    <path d="M2 33h34" />
    <rect x="31" y="17" width="12" height="22" rx="2.500" />
    <path d="M35.500 35.500h3" />
  </CategorySvg>
);

const PhoneIcon = (p: IconProps) => (
  <CategorySvg {...p}>
    <rect x="14" y="4" width="20" height="40" rx="4" />
    <path d="M21 8h6M22 40h4" />
  </CategorySvg>
);

const WatchIcon = (p: IconProps) => (
  <CategorySvg {...p}>
    <rect x="13" y="13" width="22" height="22" rx="6" />
    <path d="M17 13l1.500-8h11L31 13M17 35l1.500 8h11L31 35M35 22v4" />
  </CategorySvg>
);

const EarphonesIcon = (p: IconProps) => (
  <CategorySvg {...p}>
    <path d="M15 8c-3.500 0-6 2.800-6 6.200 0 3 1.800 5.200 4.200 6l.8 17a2 2 0 0 0 4 0l.8-17c2.400-.8 4.200-3 4.200-6C23 10.800 20.500 8 17 8h-2ZM33 8c3.500 0 6 2.800 6 6.200 0 3-1.800 5.200-4.200 6L34 37.200a2 2 0 0 1-4 0" />
  </CategorySvg>
);

const TabletIcon = (p: IconProps) => (
  <CategorySvg {...p}>
    <rect x="7" y="8" width="34" height="32" rx="4" />
    <path d="M22 36h4" />
  </CategorySvg>
);

const LaptopIcon = (p: IconProps) => (
  <CategorySvg {...p}>
    <rect x="9" y="10" width="30" height="21" rx="2.500" />
    <path d="M4 37h40" />
  </CategorySvg>
);

const AccessoriesIcon = (p: IconProps) => (
  <CategorySvg {...p}>
    <circle cx="24" cy="24" r="18" />
    <circle cx="24" cy="24" r="12" />
    <circle cx="24" cy="24" r="6" />
  </CategorySvg>
);

const CATEGORY_ICONS: Record<string, ComponentType<IconProps>> = {
  all: AllDevicesIcon,
  smartphones: PhoneIcon,
  watches: WatchIcon,
  earphones: EarphonesIcon,
  tablets: TabletIcon,
  laptops: LaptopIcon,
  accessories: AccessoriesIcon,
};

export function CategoryIcon({
  category,
  ...props
}: IconProps & { category: string }) {
  const Icon = CATEGORY_ICONS[category] ?? AccessoriesIcon;
  return <Icon {...props} />;
}

export const EyeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

export const EyeOffIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 4l16 16" />
    <path d="M9.900 5.700A9.500 9.500 0 0 1 12 5.500C18 5.500 21.500 12 21.500 12a16 16 0 0 1-3 3.800M6.300 7.600A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9.300 9.300 0 0 0 3.700-.8" />
    <path d="M9.900 9.900a3 3 0 0 0 4.200 4.200" />
  </Svg>
);
