import type { SvgProps } from "react-native-svg";

import AddListSvg from "@/assets/icons/add-list.svg";
import ARViewActiveSvg from "@/assets/icons/ar-view-active.svg";
import ARViewSvg from "@/assets/icons/ar-view.svg";
import ArSvg from "@/assets/icons/ar.svg";
import BackActiveSvg from "@/assets/icons/back-active.svg";
import BackSvg from "@/assets/icons/back.svg";
import CameraSvg from "@/assets/icons/camera.svg";
import CautionSvg from "@/assets/icons/caution-16px.svg";
import CheckSvg from "@/assets/icons/Check.svg";
import CloseSvg from "@/assets/icons/close.svg";
import DeleteActive from "@/assets/icons/delete-active.svg";
import DeleteRedSvg from "@/assets/icons/delete-red.svg";
import DeleteSvg from "@/assets/icons/delete.svg";
import DownloadActiveSvg from "@/assets/icons/download-active.svg";
import DownloadSvg from "@/assets/icons/download.svg";
import EditSvg from "@/assets/icons/edit.svg";
import EmailSvg from "@/assets/icons/email.svg";
import EyeCloseSvg from "@/assets/icons/eye-close.svg";
import EyeOpenSvg from "@/assets/icons/eye-open.svg";
import FilterSvg from "@/assets/icons/filter.svg";
import GalleryLinedSvg from "@/assets/icons/gallery-lined.svg";
import GallerySolidSvg from "@/assets/icons/gallery-solid.svg";
import GenerateActiveSvg from "@/assets/icons/generate-active.svg";
import GenerateSvg from "@/assets/icons/generate.svg";
import HeartActiveSvg from "@/assets/icons/heart-active.svg";
import HeartSvg from "@/assets/icons/heart.svg";
import HomeLinedSvg from "@/assets/icons/home-lined.svg";
import HomeSolidSvg from "@/assets/icons/home-solid.svg";
import ImageLibraryPrimarySvg from "@/assets/icons/imagelibrary-primary.svg";
import ImageLibrarySvg from "@/assets/icons/imagelibrary.svg";
import InfoSvg from "@/assets/icons/info.svg";
import IrPaletteActiveSvg from "@/assets/icons/ir-pallete-active.svg";
import IrPaletteSvg from "@/assets/icons/ir-pallete.svg";
import LogoutSvg from "@/assets/icons/logout.svg";
import MenuActiveSvg from "@/assets/icons/menu-active.svg";
import MenuSvg from "@/assets/icons/menu.svg";
import MinusSvg from "@/assets/icons/minus.svg";
import PlayActiveSvg from "@/assets/icons/play-active.svg";
import PlayCircleSvg from "@/assets/icons/play-circle.svg";
import PlaySvg from "@/assets/icons/play.svg";
import PlusActiveSvg from "@/assets/icons/plus-active.svg";
import PlusSvg from "@/assets/icons/plus.svg";
import PolishActiveSvg from "@/assets/icons/polish-active.svg";
import PolishSvg from "@/assets/icons/polish.svg";
import ProfileSolidSvg from "@/assets/icons/profile-solid.svg";
import RecolourActiveSvg from "@/assets/icons/recolour-active.svg";
import RecolourSvg from "@/assets/icons/recolour.svg";
import RestartSvg from "@/assets/icons/restart.svg";
import RightSvg from "@/assets/icons/right.svg";
import SaveActiveSvg from "@/assets/icons/save-active.svg";
import SaveSvg from "@/assets/icons/save.svg";
import SearchSvg from "@/assets/icons/search.svg";
import SeeDetailsSvg from "@/assets/icons/seedetails.svg";
import StylesLinedSvg from "@/assets/icons/styles-lined.svg";
import StylesSolidSvg from "@/assets/icons/styles-solid.svg";
import TakePhotoPrimarySvg from "@/assets/icons/takephoto-primary.svg";
import TakePhotoSvg from "@/assets/icons/takephoto.svg";
import UndoSvg from "@/assets/icons/undo.svg";
import UndoActiveAvg from "@/assets/icons/undo-active.svg";
import RevertSvg from "@/assets/icons/revert.svg";
import RevertActiveSvg from "@/assets/icons/revert-active.svg";
import UnlockSvg from "@/assets/icons/unlock.svg";
import UserSvg from "@/assets/icons/user.svg";
import WishlistLinedSvg from "@/assets/icons/wishlist-lined.svg";
import WishlistSolidSvg from "@/assets/icons/wishlist-solid.svg";
import GenerateKeywordsSvg from "@/assets/icons/generatekeywords.svg";
import GeneratePaletteSvg from "@/assets/icons/generatepalette.svg";
import GenerateStyleNameSVG from "@/assets/icons/generatestylename.svg";
import EditBoardSvg from "@/assets/icons/editboard.svg";
import EditDetailsSvg from "@/assets/icons/editdetails.svg";
import ArrowRightSvg from "@/assets/icons/arrow-right.svg";

// ----- Registry -----------------------------------------------------------------
// To add a new icon:
//   1. Export the SVG from Figma → save to apps/client/assets/icons/<name>.svg
//      (use kebab-case, e.g. "arrow-left.svg")
//   2. Import it:  import ArrowLeftSvg from "@/assets/icons/arrow-left.svg";
//   3. Add an entry:  "arrow-left": ArrowLeftSvg,
//   4. Use it:  <ReanoIcon name="arrow-left" size={24} />

const REANO_ICONS = {
    "add-list": AddListSvg,
    ar: ArSvg,
    "ar-view": ARViewSvg,
    "ar-view-active": ARViewActiveSvg,
    back: BackSvg,
    "back-active": BackActiveSvg,
    camera: CameraSvg,
    caution: CautionSvg,
    check: CheckSvg,
    close: CloseSvg,
    delete: DeleteSvg,
    "delete-active": DeleteActive,
    "delete-red": DeleteRedSvg,
    "download-active": DownloadActiveSvg,
    download: DownloadSvg,
    edit: EditSvg,
    email: EmailSvg,
    "eye-close": EyeCloseSvg,
    "eye-open": EyeOpenSvg,
    filter: FilterSvg,
    "gallery-lined": GalleryLinedSvg,
    "gallery-solid": GallerySolidSvg,
    generate: GenerateSvg,
    "generate-active": GenerateActiveSvg,
    heart: HeartSvg,
    "heart-active": HeartActiveSvg,
    "home-lined": HomeLinedSvg,
    "home-solid": HomeSolidSvg,
    imagelibrary: ImageLibrarySvg,
    "imagelibrary-primary": ImageLibraryPrimarySvg,
    info: InfoSvg,
    "ir-palette": IrPaletteSvg,
    "ir-palette-active": IrPaletteActiveSvg,
    logout: LogoutSvg,
    menu: MenuSvg,
    "menu-active": MenuActiveSvg,
    minus: MinusSvg,
    play: PlaySvg,
    "play-active": PlayActiveSvg,
    "play-circle": PlayCircleSvg,
    plus: PlusSvg,
    "plus-active": PlusActiveSvg,
    polish: PolishSvg,
    "polish-active": PolishActiveSvg,
    "profile-solid": ProfileSolidSvg,
    recolour: RecolourSvg,
    "recolour-active": RecolourActiveSvg,
    restart: RestartSvg,
    right: RightSvg,
    save: SaveSvg,
    "save-active": SaveActiveSvg,
    search: SearchSvg,
    "see-details": SeeDetailsSvg,
    "styles-lined": StylesLinedSvg,
    "styles-solid": StylesSolidSvg,
    takephoto: TakePhotoSvg,
    "takephoto-primary": TakePhotoPrimarySvg,
    undo: UndoSvg,
    "undo-active": UndoActiveAvg,
    revert: RevertSvg,
    "revert-active": RevertActiveSvg,
    unlock: UnlockSvg,
    user: UserSvg,
    "wishlist-lined": WishlistLinedSvg,
    "wishlist-solid": WishlistSolidSvg,
    generateKeywords: GenerateKeywordsSvg,
    generatePalette: GeneratePaletteSvg,
    generateStyleName: GenerateStyleNameSVG,
    editBoard: EditBoardSvg,
    editDetails: EditDetailsSvg,
    "arrow-right": ArrowRightSvg,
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
