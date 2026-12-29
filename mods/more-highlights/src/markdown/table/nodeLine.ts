import type { MdNode } from "../parse.ts";

import type { LineRange } from "./lineBreak.ts";

type LineNode = {
  lineIndex: number;
  node: MdNode;
};

const toLineGroups = (
  lineNodes: readonly LineNode[],
): Map<number, MdNode[]> => {
  const groups = new Map<number, MdNode[]>();

  for (const { lineIndex, node } of lineNodes) {
    const group = groups.get(lineIndex);
    if (group === undefined) {
      groups.set(lineIndex, [node]);
    } else {
      group.push(node);
    }
  }

  return groups;
};

export const toNodeLines = (
  nodes: readonly MdNode[],
  ranges: readonly LineRange[],
): MdNode[][] => {
  let offset = 0;
  let lineIndex = 0;

  const splitText = (raw: string): LineNode[] => {
    const start = offset;
    const lineNodes: LineNode[] = [];
    offset += raw.length;

    for (
      let range = ranges[lineIndex];
      range !== undefined && range.start < offset;
      range = ranges[lineIndex]
    ) {
      const lineRaw = raw.slice(
        Math.max(range.start - start, 0),
        range.end - start,
      );
      lineNodes.push({ lineIndex, node: { type: "Text", raw: lineRaw } });
      if (range.end > offset) {
        break;
      }
      lineIndex += 1;
    }

    return lineNodes;
  };
  const splitNode = (node: MdNode): LineNode[] => {
    if (node.type === "Text") {
      return splitText(node.raw);
    }

    const groups = toLineGroups(node.children.flatMap(splitNode));

    // 行をまたぐノードは行ごとに同じ種類のノードへ分割
    return [...groups].map(([groupLineIndex, children]) => ({
      lineIndex: groupLineIndex,
      node: { ...node, children },
    }));
  };

  return [...toLineGroups(nodes.flatMap(splitNode)).values()];
};
