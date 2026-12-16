import { Library } from "lucide-react";

import type { AppTranslations } from "../../i18n/types";
import type { SimpleLibraryAssetCounts, SimpleLibraryFilter } from "./simpleLibraryBrowserRuntime";
import { simpleLibraryAssetIcons } from "./simpleLibraryAssetIcons";

interface SimpleLibrarySourceTreeProps {
  counts: SimpleLibraryAssetCounts;
  activeFilter: SimpleLibraryFilter;
  t: AppTranslations;
  onSelectFilter: (filter: SimpleLibraryFilter) => void;
}

export function SimpleLibrarySourceTree({
  counts,
  activeFilter,
  t,
  onSelectFilter,
}: SimpleLibrarySourceTreeProps) {
  const entries: Array<{
    filter: SimpleLibraryFilter;
    label: string;
    count: number;
    Icon: typeof Library;
  }> = [
    { filter: "all", label: t.simpleMode.library.allAssets, count: counts.all, Icon: Library },
    {
      filter: "track",
      label: t.simpleMode.library.tracks,
      count: counts.track,
      Icon: simpleLibraryAssetIcons.track,
    },
    {
      filter: "repository",
      label: t.simpleMode.library.repositories,
      count: counts.repository,
      Icon: simpleLibraryAssetIcons.repository,
    },
    {
      filter: "basePack",
      label: t.simpleMode.library.basePacks,
      count: counts.basePack,
      Icon: simpleLibraryAssetIcons.basePack,
    },
  ];

  return (
    <nav className="library-tree" aria-label={t.simpleMode.library.collection}>
      <span className="library-tree__label">{t.simpleMode.library.collection}</span>
      {entries.map(({ filter, label, count, Icon }) => (
        <button
          key={filter}
          type="button"
          className={`library-tree__item ${activeFilter === filter ? "active" : ""}`}
          aria-pressed={activeFilter === filter}
          onClick={() => onSelectFilter(filter)}
        >
          <Icon size={14} aria-hidden="true" />
          <span className="library-tree__name">{label}</span>
          <span className="library-tree__count tabular">{count}</span>
        </button>
      ))}
    </nav>
  );
}
