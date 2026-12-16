import { Layers, LayoutGrid, Music } from "lucide-react";

import type { AppTranslations } from "../../i18n/types";
import type { SimpleLibraryAssetKind } from "./simpleLibraryBrowserRuntime";

export const simpleLibraryAssetIcons = {
  track: Music,
  repository: LayoutGrid,
  basePack: Layers,
} satisfies Record<SimpleLibraryAssetKind, typeof Music>;

export function getSimpleLibraryKindLabel(
  kind: SimpleLibraryAssetKind,
  t: AppTranslations,
): string {
  if (kind === "track") {
    return t.simpleMode.library.kindTrack;
  }
  if (kind === "repository") {
    return t.simpleMode.library.kindRepository;
  }
  return t.simpleMode.library.kindBasePack;
}
