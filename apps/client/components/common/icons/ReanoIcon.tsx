import type { SvgProps } from "react-native-svg";

import BackSvg from "@/assets/icons/back.svg";
import BackActiveSvg from "@/assets/icons/back-active.svg";
import CheckSvg from "@/assets/icons/Check.svg";
import EditSvg from "@/assets/icons/edit.svg";
import EmailSvg from "@/assets/icons/email.svg";
import EyeOpenSvg from "@/assets/icons/eye-open.svg";
import EyeCloseSvg from "@/assets/icons/eye-close.svg";
import LogoutSvg from "@/assets/icons/logout.svg";
import UserSvg from "@/assets/icons/user.svg";
import UnlockSvg from "@/assets/icons/unlock.svg";
import RightSvg from "@/assets/icons/right.svg";
import SaveSvg from "@/assets/icons/save.svg";
import SaveActiveSvg from "@/assets/icons/save-active.svg";
import PolishSvg from "@/assets/icons/polish.svg";
import IrPaletteSvg from "@/assets/icons/ir-pallete.svg";
import InfoSvg from "@/assets/icons/info.svg";
import HeartSvg from "@/assets/icons/heart.svg";
import HeartActiveSvg from "@/assets/icons/heart-active.svg";
import DeleteSvg from "@/assets/icons/delete.svg";
import UndoSvg from "@/assets/icons/undo.svg";
import DownloadSvg from "@/assets/icons/download.svg";
import RecolourSvg from "@/assets/icons/recolour.svg";
import RecolourActiveSvg from "@/assets/icons/recolour-active.svg";
import AddListSvg from "@/assets/icons/add-list.svg";
import CautionSvg from "@/assets/icons/caution-16px.svg";
import SeeDetailsSvg from "@/assets/icons/seedetails.svg";
import PlusSvg from "@/assets/icons/plus.svg";
import MinusSvg from "@/assets/icons/minus.svg";
import FilterSvg from "@/assets/icons/filter.svg";
import SearchSvg from "@/assets/icons/search.svg";
import CloseSvg from "@/assets/icons/close.svg";
import ArSvg from "@/assets/icons/ar.svg";
import HomeSolidSvg from "@/assets/icons/home-solid.svg";
import HomeLinedSvg from "@/assets/icons/home-lined.svg";
import StylesSolidSvg from "@/assets/icons/styles-solid.svg";
import StylesLinedSvg from "@/assets/icons/styles-lined.svg";
import GallerySolidSvg from "@/assets/icons/gallery-solid.svg";
import GalleryLinedSvg from "@/assets/icons/gallery-lined.svg";
import WishlistLinedSvg from "@/assets/icons/wishlist-lined.svg";
import WishlistSolidSvg from "@/assets/icons/wishlist-solid.svg";
import ProfileSolidSvg from "@/assets/icons/profile-solid.svg";
import MenuSvg from "@/assets/icons/menu.svg";
import MenuActiveSvg from "@/assets/icons/menu-active.svg";
import ARViewSvg from "@/assets/icons/ar-view.svg";
import GenerateSvg from "@/assets/icons/generate.svg";
import GenerateActiveSvg from "@/assets/icons/generate-active.svg";

// ----- Registry -----------------------------------------------------------------
// To add a new icon:
//   1. Export the SVG from Figma → save to apps/client/assets/icons/<name>.svg
//      (use kebab-case, e.g. "arrow-left.svg")
//   2. Import it:  import ArrowLeftSvg from "@/assets/icons/arrow-left.svg";
//   3. Add an entry:  "arrow-left": ArrowLeftSvg,
//   4. Use it:  <ReanoIcon name="arrow-left" size={24} />

const REANO_ICONS = {
    back: BackSvg,
    "back-active": BackActiveSvg,
    check: CheckSvg,
    edit: EditSvg,
    email: EmailSvg,
    "eye-open": EyeOpenSvg,
    "eye-close": EyeCloseSvg,
    logout: LogoutSvg,
    user: UserSvg,
    unlock: UnlockSvg,
    right: RightSvg,
    save: SaveSvg,
    "save-active": SaveActiveSvg,
    polish: PolishSvg,
    "ir-palette": IrPaletteSvg,
    info: InfoSvg,
    heart: HeartSvg,
    "heart-active": HeartActiveSvg,
    delete: DeleteSvg,
    undo: UndoSvg,
    download: DownloadSvg,
    recolour: RecolourSvg,
    "recolour-active": RecolourActiveSvg,
    "add-list": AddListSvg,
    caution: CautionSvg,
    "see-details": SeeDetailsSvg,
    plus: PlusSvg,
    minus: MinusSvg,
    filter: FilterSvg,
    search: SearchSvg,
    close: CloseSvg,
    ar: ArSvg,
    "home-solid": HomeSolidSvg,
    "home-lined": HomeLinedSvg,
    "styles-solid": StylesSolidSvg,
    "styles-lined": StylesLinedSvg,
    "gallery-solid": GallerySolidSvg,
    "gallery-lined": GalleryLinedSvg,
    "wishlist-lined": WishlistLinedSvg,
    "wishlist-solid": WishlistSolidSvg,
    "profile-solid": ProfileSolidSvg,
    menu: MenuSvg,
    "menu-active": MenuActiveSvg,
    "ar-view": ARViewSvg,
    generate: GenerateSvg,
    "generate-active": GenerateActiveSvg,
} as const;

// ----- Types & Component ----------------------------------------------

export type ReanoIconName = keyof typeof REANO_ICONS;

interface ReanoIconProps extends SvgProps {
    name: ReanoIconName;
    // Shorthand for equal width & height. Overridden by explicit width/height props.
    size?: number;
}

export function ReanoIcon({
    name,
    size = 24,
    width,
    height,
    ...props
}: ReanoIconProps) {
    const IconComponent = REANO_ICONS[name];
    return (
        <IconComponent
            width={width ?? size}
            height={height ?? size}
            {...props}
        />
    );
}
