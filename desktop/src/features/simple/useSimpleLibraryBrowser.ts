import { useMemo, useState } from "react";

import type { BaseAssetRecord, LibraryTrack, RepositoryAnalysis } from "../../types/library";
import type {
  SimpleLibraryAssetCounts,
  SimpleLibraryAssetRow,
  SimpleLibraryFilter,
} from "./simpleLibraryBrowserRuntime";
import {
  buildSimpleLibraryRows,
  countSimpleLibraryRows,
  filterSimpleLibraryRows,
  resolveSimpleLibrarySelection,
} from "./simpleLibraryBrowserRuntime";

interface UseSimpleLibraryBrowserInput {
  tracks: LibraryTrack[];
  repositories: RepositoryAnalysis[];
  baseAssets: BaseAssetRecord[];
}

interface UseSimpleLibraryBrowserResult {
  counts: SimpleLibraryAssetCounts;
  filter: SimpleLibraryFilter;
  query: string;
  visibleRows: SimpleLibraryAssetRow[];
  selectedRow: SimpleLibraryAssetRow | null;
  setFilter: (filter: SimpleLibraryFilter) => void;
  setQuery: (query: string) => void;
  setSelectedRowId: (rowId: string) => void;
}

export function useSimpleLibraryBrowser({
  tracks,
  repositories,
  baseAssets,
}: UseSimpleLibraryBrowserInput): UseSimpleLibraryBrowserResult {
  const [filter, setFilter] = useState<SimpleLibraryFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

  const rows = useMemo(
    () => buildSimpleLibraryRows(tracks, repositories, baseAssets),
    [tracks, repositories, baseAssets],
  );
  const counts = useMemo(() => countSimpleLibraryRows(rows), [rows]);
  const visibleRows = useMemo(
    () => filterSimpleLibraryRows(rows, filter, query),
    [rows, filter, query],
  );
  const selectedRow = useMemo(
    () => resolveSimpleLibrarySelection(visibleRows, selectedRowId),
    [visibleRows, selectedRowId],
  );

  return {
    counts,
    filter,
    query,
    visibleRows,
    selectedRow,
    setFilter,
    setQuery,
    setSelectedRowId,
  };
}
