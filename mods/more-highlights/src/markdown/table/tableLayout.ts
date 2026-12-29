import type { MdNode } from "../parse.ts";

import type { Column } from "./tableCell.ts";

import {
  replaceChildren,
  toBorderWidth,
  toChildren,
  toIndent,
  toWidth,
} from "./tableCell.ts";
import {
  toBlankCellLine,
  toCellLines,
  toSeparatorCellLine,
} from "./tableCellLine.ts";
import { toColumns } from "./tableColumn.ts";

const LINE_ENDING_NODE: MdNode = {
  type: "lineEnding",
  children: [{ type: "Text", raw: "\n" }],
};
const ROW_GROUP_TYPES: readonly MdNode["type"][] = [
  "table",
  "tableHead",
  "tableBody",
];
const ROW_TYPES: readonly MdNode["type"][] = ["tableRow", "tableDelimiterRow"];
const HEADER_ROW_INDEX = 0;
const FIRST_BODY_ROW_INDEX = 2;

type Row = {
  node: MdNode;
  cells: readonly MdNode[];
  linePrefix: readonly MdNode[];
  indent: readonly MdNode[];
};

type CellColumn = {
  cell: MdNode;
  column: Column;
};

const toLineItems = (node: MdNode): MdNode[] => {
  return ROW_GROUP_TYPES.includes(node.type)
    ? toChildren(node).flatMap(toLineItems)
    : [node];
};

const toRows = (lineItems: readonly MdNode[]): Row[] => {
  const types = lineItems.map(({ type }) => type);

  return lineItems.flatMap((node, index) => {
    if (!ROW_TYPES.includes(node.type)) {
      return [];
    }

    const cells = toChildren(node);
    const indent = cells.slice(0, 1).flatMap(toIndent);
    const lineStart = types.lastIndexOf("lineEnding", index) + 1;

    return [{
      node,
      cells,
      indent,
      linePrefix: [...lineItems.slice(lineStart, index), ...indent],
    }];
  });
};

const toCellColumns = (
  cells: readonly MdNode[],
  columns: readonly Column[],
): CellColumn[] => {
  return cells.flatMap((cell, index) => {
    return columns.slice(index, index + 1).map((column) => ({ cell, column }));
  });
};

const toRowLines = (
  { node, cells }: Row,
  columns: readonly Column[],
): MdNode[] => {
  const cellLines = toCellColumns(cells, columns).map(({ cell, column }) => ({
    cell,
    lines: toCellLines(cell, column),
    blankLine: toBlankCellLine(cell, column),
  }));
  const lineCount = Math.max(...cellLines.map(({ lines }) => lines.length));

  return Array.from({ length: lineCount }, (_, lineIndex) => {
    const lineCells = cellLines.map(({ cell, lines, blankLine }) => {
      return replaceChildren(cell, lines[lineIndex] ?? blankLine);
    });

    return replaceChildren(node, lineCells);
  });
};

const toSeparator = (
  { node, cells }: Row,
  columns: readonly Column[],
): MdNode => {
  const separatorCells = toCellColumns(cells, columns).map(
    ({ cell, column }) => {
      return replaceChildren(cell, toSeparatorCellLine(cell, column));
    },
  );

  return replaceChildren(node, separatorCells);
};

export const alignTable = (
  table: MdNode,
  precedingWidth: number,
  maxLineWidth: number,
): MdNode => {
  const lineItems = toLineItems(table);
  const rows = toRows(lineItems);
  const delimiterRows = rows.filter(
    ({ node }) => node.type === "tableDelimiterRow",
  );
  const prefixWidths = rows.map(({ linePrefix }) => toWidth(linePrefix));
  const borderWidths = rows.map(({ cells }) => {
    return cells.reduce((total, cell) => total + toBorderWidth(cell), 0);
  });
  const columns = toColumns(
    rows.map(({ cells }) => cells),
    delimiterRows.flatMap(({ cells }) => cells),
    maxLineWidth
    - Math.max(precedingWidth, ...prefixWidths)
    - Math.max(...borderWidths),
  );
  // 列を最小の幅にしても表示幅に収まらないテーブルはソースのまま表示
  if (columns === undefined) {
    return table;
  }

  const lineRows = rows.map((row) => ({
    ...row,
    lines: toRowLines(row, columns),
  }));
  const isWrapped = lineRows.some(({ lines }) => lines.length > 1);
  const delimiterPrefix = delimiterRows.flatMap(({ linePrefix }) => linePrefix);
  const separators = delimiterRows.map((row) => toSeparator(row, columns));
  const rowItems = new Map(
    lineRows.map(({ node, linePrefix, indent, lines }, index) => {
      // 見出しの行の接頭辞はテーブルの外にあるため、続きの表示行には区切り行の接頭辞を使用
      const continuationPrefix = index === HEADER_ROW_INDEX
        ? delimiterPrefix
        : linePrefix;
      const items = lines.flatMap((line, lineIndex) => {
        return lineIndex === 0
          ? [line]
          : [LINE_ENDING_NODE, ...continuationPrefix, line];
      });
      // 折り返した行と次の行を区別できるように、本文の行と行の間に区切り線を挿入
      const separatorItems = isWrapped && index > FIRST_BODY_ROW_INDEX
        ? [...separators, LINE_ENDING_NODE, ...linePrefix]
        : [];

      return [node, [...indent, ...separatorItems, ...items]] as const;
    }),
  );

  return replaceChildren(
    table,
    lineItems.flatMap((item) => rowItems.get(item) ?? [item]),
  );
};
