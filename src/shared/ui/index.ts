/** Primitives du système graphique (spécification du 15/11/2026, § 3.2 ; charte orange du 23/12/2026). */
export { Avatar, initialsOf, type AvatarProps } from './Avatar';
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './Button';
export { Card, type CardProps } from './Card';
export { Fab, type FabProps } from './Fab';
export { Field, type FieldProps } from './Field';
export { Icon, type IconName, type IconProps, type IconTone } from './Icon';
export { ICON_NAMES, ICON_SHAPES } from './icons';
export {
  BrandLoader,
  BrandSplash,
  DomainIcon,
  HeaderPattern,
  Logo,
  LogoMark,
  SPLASH_DURATION,
} from './Brand';
export { type DomainName } from './brandShapes';
export {
  ImagePlaceholder,
  type ImagePlaceholderProps,
  type PlaceholderTone,
} from './ImagePlaceholder';
export { Pill, type PillProps, type PillSize, type PillTone } from './Pill';
export { Screen, type ScreenProps } from './Screen';
export { Section, type SectionProps } from './Section';
export { Stripes, type StripesProps } from './Stripes';
export {
  TAB_BAR_CLEARANCE,
  TAB_BAR_HEIGHT,
  TAB_BAR_OFFSET,
  TabBar,
  type TabBarItem,
  type TabBarProps,
} from './TabBar';
export { Text, TEXT_VARIANTS, type TextProps, type TextTone, type TextVariant } from './Text';
export { EmptyState, type EmptyStateProps, type EmptyStateTone } from './EmptyState';
export { Tabs, type TabItem, type TabsProps } from './Tabs';
export { TextAction, TopBar, type TextActionProps, type TopBarProps } from './TopBar';
export { useReducedMotion } from './useReducedMotion';
export { Banner, type BannerProps, type BannerTone } from './Banner';
export { ChoiceChip, type ChoiceChipProps } from './ChoiceChip';
export { SearchBar, type SearchBarProps } from './SearchBar';
export { Toast, toastColor, type ToastContent, type ToastKind, type ToastProps } from './Toast';
export { TOAST_DURATION, ToastProvider, useToast, type ToastRequest } from './ToastProvider';
export { ErrorState, type ErrorStateProps } from './ErrorState';
export { BackButton, type BackButtonProps } from './BackButton';
export { SwitchRow, type SwitchRowProps } from './SwitchRow';
export { IllustratedMap, type IllustratedMapProps, type MapPin } from './IllustratedMap';
export { PhaseBar } from './PhaseBar';
export { VerifiedMark } from './VerifiedMark';
export { Segmented, type SegmentedProps } from './Segmented';
export { Stars } from './Stars';
export { DetailHeader, type DetailHeaderProps } from './DetailHeader';
export { SectionLabel } from './SectionLabel';
export {
  CheckRow,
  RadioMark,
  RadioRow,
  type CheckRowProps,
  type RadioRowProps,
} from './ChoiceRows';
export { QueryGate, type GateQuery, type QueryGateProps } from './QueryGate';
export { ListRow, type ListRowProps } from './ListRow';
export { ConfirmSheet, type ConfirmSheetProps } from './ConfirmSheet';
export { OfflineBanner } from './OfflineBanner';
export {
  boundsOf,
  circlePolygon,
  DEFAULT_CENTER,
  GeoMap,
  googleMapsReady,
  MAP_STYLE_URL,
  clusterPins,
  type PinCluster,
  type GeoMapHandle,
  type GeoMapProps,
  type GeoPin,
  type GeoPoint,
} from './GeoMap';
export { StackedAmount, type StackedAmountProps } from './StackedAmount';
export { Amount, type AmountProps } from './Amount';
export { Toggle } from './Toggle';
