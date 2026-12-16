import { AlertTriangle } from "lucide-react";

import type { AppTranslations } from "../../i18n/types";
import type { SimpleLibraryAssetRow } from "./simpleLibraryBrowserRuntime";
import {
  SIMPLE_LIBRARY_EMPTY_VALUE,
  formatSimpleLibraryBpm,
  formatSimpleLibraryDuration,
  resolveSimpleLibraryEnergyWidth,
} from "./simpleLibraryBrowserRuntime";
import { getSimpleLibraryKindLabel, simpleLibraryAssetIcons } from "./simpleLibraryAssetIcons";

interface SimpleLibraryAssetTableProps {
  rows: SimpleLibraryAssetRow[];
  selectedRowId: string | null;
  t: AppTranslations;
  onSelectRow: (row: SimpleLibraryAssetRow) => void;
}

export function SimpleLibraryAssetTable({
  rows,
  selectedRowId,
  t,
  onSelectRow,
}: SimpleLibraryAssetTableProps) {
  if (rows.length === 0) {
    return <p className="library-table__empty">{t.simpleMode.library.noResults}</p>;
  }

  return (
    <div className="library-table__scroll">
      <table className="library-table">
        <thead>
          <tr>
            <th>{t.simpleMode.library.columnName}</th>
            <th className="num">{t.simpleMode.library.columnBpm}</th>
            <th>{t.simpleMode.library.columnKey}</th>
            <th>{t.simpleMode.library.columnEnergy}</th>
            <th className="num">{t.simpleMode.library.columnDuration}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const Icon = simpleLibraryAssetIcons[row.kind];
            const energyWidth = resolveSimpleLibraryEnergyWidth(row.energyLevel);

            return (
              <tr
                key={row.id}
                className={row.id === selectedRowId ? "selected" : ""}
                aria-selected={row.id === selectedRowId}
                onClick={() => onSelectRow(row)}
              >
                <td>
                  <div className="library-row__name">
                    <span className="library-row__icon">
                      <Icon size={14} aria-hidden="true" />
                    </span>
                    <span className="library-row__text">
                      <span className="library-row__title">
                        {row.title}
                        {row.missing ? (
                          <span className="track-lost-badge" title={t.library.lost}>
                            <AlertTriangle size={10} />
                            {t.library.lost}
                          </span>
                        ) : null}
                      </span>
                      <span className="library-row__sub">
                        {getSimpleLibraryKindLabel(row.kind, t)} · {row.subtitle}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="num tabular">{formatSimpleLibraryBpm(row.bpm)}</td>
                <td>
                  <span className="library-row__key">
                    {row.keySignature ?? SIMPLE_LIBRARY_EMPTY_VALUE}
                  </span>
                </td>
                <td>
                  {row.energyLevel === null ? (
                    <span className="library-row__key">{SIMPLE_LIBRARY_EMPTY_VALUE}</span>
                  ) : (
                    <span className="library-row__energy">
                      <span
                        className="library-row__energy-fill"
                        style={{ width: `${energyWidth}%` }}
                      />
                    </span>
                  )}
                </td>
                <td className="num tabular">{formatSimpleLibraryDuration(row.durationSeconds)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
