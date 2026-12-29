import type { MdNode } from "../parse.ts";

import type { Column } from "./tableCell.ts";

import {
  DEFAULT_ALIGNMENT,
  toAlignment,
  toCellWidth,
  toMinCellWidth,
} from "./tableCell.ts";

type ColumnWidth = {
  width: number;
  minWidth: number;
};

const shrinkColumns = (
  columnWidths: readonly ColumnWidth[],
  maxTotalWidth: number,
): readonly ColumnWidth[] => {
  let shrunkWidths = columnWidths;
  let excessWidth = columnWidths.reduce((total, { width }) => total + width, 0)
    - maxTotalWidth;

  // 狭い列の内容を折り返さないように、縮められる列のうち最も広い列から幅を1桁ずつ縮める
  for (; excessWidth > 0; excessWidth -= 1) {
    const shrinkableWidths = shrunkWidths.map(
      ({ width, minWidth }) => (width > minWidth ? width : 0),
    );
    const widestIndex = shrinkableWidths.indexOf(
      Math.max(...shrinkableWidths),
    );
    shrunkWidths = shrunkWidths.map((columnWidth, index) => {
      return index === widestIndex
        ? { ...columnWidth, width: columnWidth.width - 1 }
        : columnWidth;
    });
  }

  return shrunkWidths;
};

export const toColumns = (
  cellRows: readonly (readonly MdNode[])[],
  delimiterCells: readonly MdNode[],
  maxTotalWidth: number,
): Column[] | undefined => {
  const alignments = delimiterCells.map(toAlignment);
  const columnCount = Math.max(...cellRows.map((cells) => cells.length));
  const columnWidths = Array.from({ length: columnCount }, (_, index) => {
    const cells = cellRows.flatMap((row) => row.slice(index, index + 1));

    return {
      width: Math.max(...cells.map(toCellWidth)),
      minWidth: Math.max(...cells.map(toMinCellWidth)),
    };
  });
  const minTotalWidth = columnWidths.reduce(
    (total, { minWidth }) => total + minWidth,
    0,
  );
  if (minTotalWidth > maxTotalWidth) {
    return undefined;
  }

  return shrinkColumns(columnWidths, maxTotalWidth).map(({ width }, index) => ({
    width,
    // 区切り行より多いセルを持つ行の列には配置の指定がないため既定の配置を使用
    alignment: alignments[index] ?? DEFAULT_ALIGNMENT,
  }));
};
