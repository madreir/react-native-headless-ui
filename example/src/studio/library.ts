import entries from '../../../examples/catalog.json'
import { createCatalogSearch } from '../../../examples/catalog-search'
import recipes from '../recipes.generated.json'
import * as Icons from './icons'

export type EntryId = keyof typeof recipes
export type Route = EntryId | 'catalog' | 'trip' | 'classic'
export type Mode = 'Preview' | 'Code' | 'Hook'
export type Navigate = (route: Route, mode?: Mode) => void
export const catalog = entries.map((item) => ({
  ...item, id: item.id as EntryId,
  title: item.name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^use /, '').replace(/^Otp /, 'OTP ').replace(/^Pin /, 'PIN '),
  ...recipes[item.id as EntryId],
}))
export const searchCatalog = createCatalogSearch(catalog)
export const groups = ['All', ...new Set(catalog.map((entry) => entry.group))]

export function routeFromUrl(url: string): { route: Route; mode: Mode } | undefined {
  const match = /^headless-ui-demo:\/\/(?:(component|code|hook)\/)?([^?#]+?)\/?(?:[?#].*)?$/.exec(url)
  if (!match) return
  const [, view, key] = match
  if (!view && (key === 'trip' || key === 'catalog' || key === 'classic')) return { route: key, mode: 'Preview' }
  const entry = catalog.find(({ id }) => id === key)
  if (!entry || (view === 'hook' && !entry.hookCode)) return
  return { route: entry.id, mode: view === 'hook' ? 'Hook' : view === 'code' ? 'Code' : 'Preview' }
}

export const symbols = {
  form: Icons.FileText, 'text-area': Icons.AlignLeft, 'masked-input': Icons.Hash,
  'async-button': Icons.CircleCheck, 'color-picker': Icons.Palette, 'infinite-list': Icons.List,
  field: Icons.TextCursorInput, 'search-field': Icons.Search, 'password-field': Icons.LockKeyhole,
  'otp-input': Icons.Hash, 'pin-pad': Icons.Grid2x2, 'number-field': Icons.Plus,
  'tags-input': Icons.Tags, 'editable-text': Icons.Pencil, combobox: Icons.ChevronsUpDown,
  checkbox: Icons.SquareCheck, switch: Icons.SlidersHorizontal, 'radio-group': Icons.CircleCheck,
  'toggle-group': Icons.Rows3, select: Icons.ChevronDown, 'multi-select': Icons.ListFilter,
  rating: Icons.Star, slider: Icons.SlidersHorizontal, 'range-slider': Icons.SlidersHorizontal, 'wheel-picker': Icons.Rows3,
  calendar: Icons.CalendarDays, 'date-picker': Icons.CalendarDays, 'date-range-picker': Icons.CalendarDays, 'time-picker': Icons.Clock,
  dialog: Icons.PanelsTopLeft, 'alert-dialog': Icons.Info, menu: Icons.Menu, popover: Icons.Layers, tooltip: Icons.CircleHelp,
  drawer: Icons.Menu, toast: Icons.Bell, 'bottom-sheet': Icons.ChevronUp, 'action-sheet': Icons.Share2,
  command: Icons.Keyboard, 'image-viewer': Icons.Image, tabs: Icons.PanelsTopLeft, 'segmented-control': Icons.Rows3,
  accordion: Icons.ChevronsUpDown, breadcrumb: Icons.CornerDownRight, pagination: Icons.ChevronRight,
  stepper: Icons.Navigation, carousel: Icons.GalleryHorizontal, 'collapsible-header': Icons.ArrowDownToLine,
  'data-table': Icons.Rows3, tree: Icons.ListTree, avatar: Icons.UserRound, highlight: Icons.Pencil, progress: Icons.Timer,
  skeleton: Icons.Layers, countdown: Icons.Clock, pressable: Icons.Pointer, 'hold-to-confirm': Icons.Timer,
  swipeable: Icons.ArrowLeft, 'reorderable-list': Icons.GripVertical, 'split-view': Icons.PanelsTopLeft,
  'zoom-view': Icons.ZoomIn, 'drag-to-snap': Icons.Pointer, 'animated-number': Icons.Hash,
  'press-feedback': Icons.Heart, presence: Icons.Sparkles, collapse: Icons.ChevronsUpDown,
  parallax: Icons.Mountain, 'scroll-progress': Icons.Rows3, parts: Icons.Palette, reanimated: Icons.Sparkles,
  'reanimated/drawer': Icons.Menu, 'reanimated/motion': Icons.Layers,
} satisfies Record<EntryId, typeof Icons.Search>
