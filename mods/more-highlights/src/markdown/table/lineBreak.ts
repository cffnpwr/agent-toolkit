import stringWidth from "string-width";

const SPACE = " ";
const WIDE_CHARACTER_WIDTH = 2;
const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, {
  granularity: "grapheme",
});

type UnitKind = "space" | "wide" | "narrow";

export type LineRange = {
  start: number;
  end: number;
  width: number;
};

type Unit = LineRange & {
  kind: UnitKind;
  graphemes: LineRange[];
};

const toUnitKind = (grapheme: string, width: number): UnitKind => {
  if (grapheme === SPACE) {
    return "space";
  }

  return width >= WIDE_CHARACTER_WIDTH ? "wide" : "narrow";
};

const toUnits = (text: string): Unit[] => {
  const units: Unit[] = [];

  for (const { segment, index } of GRAPHEME_SEGMENTER.segment(text)) {
    const width = stringWidth(segment);
    const kind = toUnitKind(segment, width);
    const grapheme = { start: index, end: index + segment.length, width };
    const lastUnit = units.at(-1);
    // 幅が2桁の文字は前後で折り返せるため、空白と幅が1桁以下の文字だけを直前の単位に連結
    if (lastUnit?.kind === kind && kind !== "wide") {
      lastUnit.end = grapheme.end;
      lastUnit.width += width;
      lastUnit.graphemes.push(grapheme);
    } else {
      units.push({ ...grapheme, kind, graphemes: [grapheme] });
    }
  }

  return units;
};

const packGraphemes = (
  graphemes: readonly LineRange[],
  maxWidth: number,
): LineRange[] => {
  const lines: LineRange[] = [];

  for (const grapheme of graphemes) {
    const line = lines.at(-1);
    if (line !== undefined && line.width + grapheme.width <= maxWidth) {
      line.end = grapheme.end;
      line.width += grapheme.width;
    } else {
      lines.push({ ...grapheme });
    }
  }

  return lines;
};

export const toLineRanges = (text: string, maxWidth: number): LineRange[] => {
  const lines: LineRange[] = [];
  let spaceWidth = 0;

  for (const { kind, end, width, graphemes } of toUnits(text)) {
    if (kind === "space") {
      spaceWidth = width;
      continue;
    }

    const line = lines.at(-1);
    if (line !== undefined && line.width + spaceWidth + width <= maxWidth) {
      line.end = end;
      line.width += spaceWidth + width;
    } else {
      // 折り返した位置の空白は行に含めないため、単位の文字だけで次の行を開始
      lines.push(...packGraphemes(graphemes, maxWidth));
    }
    spaceWidth = 0;
  }

  return lines;
};
