import { describe, expect, test } from "bun:test";

import type { TokenType } from "micromark-util-types";

import type { MdNode } from "../parse.ts";

import type { TableLimit } from "./tableAlignment.ts";

import { parseMarkdown, toRaw } from "../parse.ts";

import { alignTables } from "./tableAlignment.ts";

const NO_LIMIT: TableLimit = {
  maxLineWidth: Infinity,
  maxAddedLength: Infinity,
};

type AlignmentCase = {
  title: string;
  markdown: string;
  limit: TableLimit;
  alignedText: string;
  addedLength: number;
};

const token = (type: TokenType, ...children: MdNode[]): MdNode => ({
  type,
  children,
});

const text = (raw: string): MdNode => ({ type: "Text", raw });

describe("alignTables", () => {
  test("[positive] 左寄せと中央寄せと右寄せの列を持つテーブルのとき寄せ方に従ってセルに空白を補い区切り行の`-`を延ばす", () => {
    const nodes = parseMarkdown("|a|b|c|\n|:-|:-:|-:|\n|dd|eeee|ff|");

    const result = alignTables(nodes, NO_LIMIT);

    expect(result).toEqual({
      nodes: [
        token(
          "table",
          token(
            "tableRow",
            token(
              "tableHeader",
              token("tableCellDivider", text("|")),
              token("tableContent", token("data", text("a"))),
              text(" "),
            ),
            token(
              "tableHeader",
              token("tableCellDivider", text("|")),
              text(" "),
              token("tableContent", token("data", text("b"))),
              text("  "),
            ),
            token(
              "tableHeader",
              token("tableCellDivider", text("|")),
              text(" "),
              token("tableContent", token("data", text("c"))),
              token("tableCellDivider", text("|")),
            ),
          ),
          token("lineEnding", text("\n")),
          token(
            "tableDelimiterRow",
            token(
              "tableDelimiter",
              token("tableCellDivider", text("|")),
              token(
                "tableContent",
                token("tableDelimiterMarker", text(":")),
                token("tableDelimiterFiller", text("-")),
              ),
            ),
            token(
              "tableDelimiter",
              token("tableCellDivider", text("|")),
              token(
                "tableContent",
                token("tableDelimiterMarker", text(":")),
                token("tableDelimiterFiller", text("--")),
                token("tableDelimiterMarker", text(":")),
              ),
            ),
            token(
              "tableDelimiter",
              token("tableCellDivider", text("|")),
              token(
                "tableContent",
                token("tableDelimiterFiller", text("-")),
                token("tableDelimiterMarker", text(":")),
              ),
              token("tableCellDivider", text("|")),
            ),
          ),
          token("lineEnding", text("\n")),
          token(
            "tableRow",
            token(
              "tableData",
              token("tableCellDivider", text("|")),
              token("tableContent", token("data", text("dd"))),
            ),
            token(
              "tableData",
              token("tableCellDivider", text("|")),
              token("tableContent", token("data", text("eeee"))),
            ),
            token(
              "tableData",
              token("tableCellDivider", text("|")),
              token("tableContent", token("data", text("ff"))),
              token("tableCellDivider", text("|")),
            ),
          ),
        ),
      ],
      addedLength: 6,
    });
  });

  test("[positive] 引用の中のテーブルが表示幅に収まらないとき列の中で折り返し、続きの表示行と区切り線の前に引用の記号を置く", () => {
    const nodes = parseMarkdown("> |a|b|\n> |-|-:|\n> |c|dd ee|\n> |f|g|");

    const result = alignTables(nodes, {
      maxLineWidth: 10,
      maxAddedLength: Infinity,
    });

    const quotePrefix = token(
      "blockQuotePrefix",
      token("blockQuoteMarker", text(">")),
      token("blockQuotePrefixWhitespace", text(" ")),
    );
    expect(result).toEqual({
      nodes: [
        token(
          "blockQuote",
          quotePrefix,
          token(
            "table",
            token(
              "tableRow",
              token(
                "tableHeader",
                token("tableCellDivider", text("|")),
                token("tableContent", token("data", text("a"))),
              ),
              token(
                "tableHeader",
                token("tableCellDivider", text("|")),
                text("   "),
                token("tableContent", token("data", text("b"))),
                token("tableCellDivider", text("|")),
              ),
            ),
            token("lineEnding", text("\n")),
            quotePrefix,
            token(
              "tableDelimiterRow",
              token(
                "tableDelimiter",
                token("tableCellDivider", text("|")),
                token("tableContent", token("tableDelimiterFiller", text("-"))),
              ),
              token(
                "tableDelimiter",
                token("tableCellDivider", text("|")),
                token(
                  "tableContent",
                  token("tableDelimiterFiller", text("---")),
                  token("tableDelimiterMarker", text(":")),
                ),
                token("tableCellDivider", text("|")),
              ),
            ),
            token("lineEnding", text("\n")),
            quotePrefix,
            token(
              "tableRow",
              token(
                "tableData",
                token("tableCellDivider", text("|")),
                token("tableContent", token("data", text("c"))),
              ),
              token(
                "tableData",
                token("tableCellDivider", text("|")),
                text("  "),
                token("tableContent", token("data", text("dd"))),
                token("tableCellDivider", text("|")),
              ),
            ),
            token("lineEnding", text("\n")),
            quotePrefix,
            token(
              "tableRow",
              token(
                "tableData",
                token("tableCellDivider", text("|")),
                text(" "),
              ),
              token(
                "tableData",
                token("tableCellDivider", text("|")),
                text("  "),
                token("tableContent", token("data", text("ee"))),
                token("tableCellDivider", text("|")),
              ),
            ),
            token("lineEnding", text("\n")),
            quotePrefix,
            token(
              "tableDelimiterRow",
              token(
                "tableDelimiter",
                token("tableCellDivider", text("|")),
                token("tableDelimiterFiller", text("-")),
              ),
              token(
                "tableDelimiter",
                token("tableCellDivider", text("|")),
                token("tableDelimiterFiller", text("----")),
                token("tableCellDivider", text("|")),
              ),
            ),
            token("lineEnding", text("\n")),
            quotePrefix,
            token(
              "tableRow",
              token(
                "tableData",
                token("tableCellDivider", text("|")),
                token("tableContent", token("data", text("f"))),
              ),
              token(
                "tableData",
                token("tableCellDivider", text("|")),
                text("   "),
                token("tableContent", token("data", text("g"))),
                token("tableCellDivider", text("|")),
              ),
            ),
          ),
        ),
      ],
      addedLength: 29,
    });
  });

  test.each<AlignmentCase>([
    {
      title: "セルが全角文字と絵文字を含むとき表示幅で列幅をそろえる",
      markdown: "|日本語|a|\n|-|-|\n|b|👍c|",
      limit: NO_LIMIT,
      alignedText: "|日本語|a  |\n|------|---|\n|b     |👍c|",
      addedLength: 14,
    },
    {
      title: "セルの内容の前後に空白があるとき空白を残して列幅をそろえる",
      markdown: "| a |\n|:-|\n| bbb |",
      limit: NO_LIMIT,
      alignedText: "| a   |\n|:----|\n| bbb |",
      addedLength: 5,
    },
    {
      title: "行の両端に`|`がないとき最初の列の幅をそろえる",
      markdown: "a|b\n-|-\nccc|d",
      limit: NO_LIMIT,
      alignedText: "a  |b\n---|-\nccc|d",
      addedLength: 4,
    },
    {
      title: "行に字下げと行末の空白があるとき字下げと行末の空白を列幅に含めない",
      markdown: "  | a |  \n  | :- |  \n  | bbb |  ",
      limit: NO_LIMIT,
      alignedText: "  | a   |  \n  | :-- |  \n  | bbb |  ",
      addedLength: 3,
    },
    {
      title: "空のセルとセルの数が異なる行があるとき行にあるセルだけ列幅をそろえる",
      markdown: "|a|b|\n|-|-|\n||ccc|\n|dd|\n|e|f|g|",
      limit: NO_LIMIT,
      alignedText: "|a |b  |\n|--|---|\n|  |ccc|\n|dd|\n|e |f  |g|",
      addedLength: 11,
    },
    {
      title: "行の最後のセルが空のとき両端の`|`の間に空白を補う",
      markdown: "|a|b|\n|-|-|\n|cc||",
      limit: NO_LIMIT,
      alignedText: "|a |b|\n|--|-|\n|cc| |",
      addedLength: 3,
    },
    {
      title: "区切り行より多いセルを持つ行があるとき区切り行にない列を左寄せにする",
      markdown: "|a|\n|-:|\n|b|c|\n|d|eee|",
      limit: NO_LIMIT,
      alignedText: "| a|\n|-:|\n| b|c  |\n| d|eee|",
      addedLength: 5,
    },
    {
      title: "区切り行のセルが空白を含むとき空白を残して`-`を延ばす",
      markdown: "| a | b |\n| :-: | --: |\n| ccccc | ddddd |",
      limit: NO_LIMIT,
      alignedText: "|   a   |     b |\n| :---: | ----: |\n| ccccc | ddddd |",
      addedLength: 12,
    },
    {
      title: "セルがエスケープした`|`を含むインラインコードのとき1つのセルとして列幅をそろえる",
      markdown: "|`a\\|b`|c|\n|-|-|\n|d|e|",
      limit: NO_LIMIT,
      alignedText: "|`a\\|b`|c|\n|------|-|\n|d     |e|",
      addedLength: 10,
    },
    {
      title: "テーブルが引用の中にあるとき引用の記号を残して列幅をそろえる",
      markdown: "> |a|\n> |-|\n> |bb|",
      limit: NO_LIMIT,
      alignedText: "> |a |\n> |--|\n> |bb|",
      addedLength: 2,
    },
    {
      title: "本文がテーブルを含まないとき本文を変更しない",
      markdown: "a **b**",
      limit: NO_LIMIT,
      alignedText: "a **b**",
      addedLength: 0,
    },
    {
      title: "列幅をそろえた行の幅が表示幅と同じとき列幅をそろえる",
      markdown: "|a|\n|-|\n|bb|",
      limit: { maxLineWidth: 4, maxAddedLength: Infinity },
      alignedText: "|a |\n|--|\n|bb|",
      addedLength: 2,
    },
    {
      title: "列を最小の幅にした行の幅が表示幅と同じとき列の中で折り返す",
      markdown: "|a|\n|-|\n|bbb|",
      limit: { maxLineWidth: 4, maxAddedLength: Infinity },
      alignedText: "|a |\n|--|\n|bb|\n|b |",
      addedLength: 6,
    },
    {
      title: "列を最小の幅にした行の幅が表示幅を1桁超えるときテーブルを変更しない",
      markdown: "|a|\n|-|\n|bbb|",
      limit: { maxLineWidth: 3, maxAddedLength: Infinity },
      alignedText: "|a|\n|-|\n|bbb|",
      addedLength: 0,
    },
    {
      title: "セルが2桁の文字を含むとき列の最小の幅を2桁にして列の中で折り返す",
      markdown: "|a|\n|-|\n|日本|",
      limit: { maxLineWidth: 4, maxAddedLength: Infinity },
      alignedText: "|a |\n|--|\n|日|\n|本|",
      addedLength: 5,
    },
    {
      title: "セルが2桁の文字を含み列を2桁にした行の幅が表示幅を1桁超えるときテーブルを変更しない",
      markdown: "|a|\n|-|\n|日本|",
      limit: { maxLineWidth: 3, maxAddedLength: Infinity },
      alignedText: "|a|\n|-|\n|日本|",
      addedLength: 0,
    },
    {
      title: "表示幅に収まらないテーブルのとき最も広い列だけを縮めて折り返し本文の行の間に区切り線を入れる",
      markdown: "|a|b|\n|-|-|\n|cccc dddd|e|\n|f|g|",
      limit: { maxLineWidth: 9, maxAddedLength: Infinity },
      alignedText: "|a    |b|\n|-----|-|\n|cccc |e|\n|dddd | |\n|-----|-|\n|f    |g|",
      addedLength: 28,
    },
    {
      title: "同じ幅の列を縮めるとき左の列から1桁ずつ縮める",
      markdown: "|a|b|\n|-|-|\n|cc dd|ee ff|",
      limit: { maxLineWidth: 8, maxAddedLength: Infinity },
      alignedText: "|a |b  |\n|--|---|\n|cc|ee |\n|dd|ff |",
      addedLength: 10,
    },
    {
      title: "折り返す列が右寄せと中央寄せのとき表示行ごとに寄せる",
      markdown: "|a|b|\n|-:|:-:|\n|cc dd|eee f|",
      limit: { maxLineWidth: 10, maxAddedLength: Infinity },
      alignedText: "|  a| b  |\n|--:|:--:|\n| cc|eee |\n| dd| f  |",
      addedLength: 15,
    },
    {
      title: "折り返すセルの内容の前後に空白があるときすべての表示行に空白を残す",
      markdown: "| a | b |\n|---|---|\n| cc dd | e |",
      limit: { maxLineWidth: 12, maxAddedLength: Infinity },
      alignedText: "| a    | b |\n|------|---|\n| cc   | e |\n| dd   |   |",
      addedLength: 18,
    },
    {
      title: "折り返すセルが強調を含むとき強調の記号を残して折り返す",
      markdown: "|x|\n|-|\n|**cc dd**|",
      limit: { maxLineWidth: 8, maxAddedLength: Infinity },
      alignedText: "|x     |\n|------|\n|**cc  |\n|dd**  |",
      addedLength: 16,
    },
    {
      title: "見出しの行だけを折り返すとき本文の行の間に区切り線を入れる",
      markdown: "|aa bb|c|\n|-|-|\n|d|e|\n|f|g|",
      limit: { maxLineWidth: 6, maxAddedLength: Infinity },
      alignedText: "|aa|c|\n|bb| |\n|--|-|\n|d |e|\n|--|-|\n|f |g|",
      addedLength: 14,
    },
    {
      title: "折り返すテーブルに空のセルとセルの少ない行があるとき行にあるセルだけを表示する",
      markdown: "|a|b|\n|-|-|\n|cccc dddd|e|\n|f|\n||g|",
      limit: { maxLineWidth: 9, maxAddedLength: Infinity },
      alignedText: "|a    |b|\n|-----|-|\n|cccc |e|\n|dddd | |\n|-----|-|\n|f    |\n|-----|-|\n|     |g|",
      addedLength: 43,
    },
    {
      title: "折り返すテーブルに区切り行より多いセルを持つ行があるとき区切り線を区切り行の列にだけ引く",
      markdown: "|a|\n|-|\n|bb cc|d|\n|e|f|",
      limit: { maxLineWidth: 7, maxAddedLength: Infinity },
      alignedText: "|a  |\n|---|\n|bb |d|\n|cc | |\n|---|\n|e  |f|",
      addedLength: 18,
    },
    {
      title: "区切り行だけが表示幅を超えるとき`-`を減らしてセルを折り返さない",
      markdown: "|a|\n|------------|\n|bb cc|",
      limit: { maxLineWidth: 7, maxAddedLength: Infinity },
      alignedText: "|a    |\n|-----|\n|bb cc|",
      addedLength: -3,
    },
    {
      title: "配置の記号を持つ区切り行を最小の幅にした行の幅が表示幅と同じとき`-`を1つにする",
      markdown: "|a|\n|:--------:|\n|b|",
      limit: { maxLineWidth: 5, maxAddedLength: Infinity },
      alignedText: "| a |\n|:-:|\n| b |",
      addedLength: -3,
    },
    {
      title: "配置の記号を持つ区切り行を最小の幅にした行の幅が表示幅を1桁超えるときテーブルを変更しない",
      markdown: "|a|\n|:--------:|\n|b|",
      limit: { maxLineWidth: 4, maxAddedLength: Infinity },
      alignedText: "|a|\n|:--------:|\n|b|",
      addedLength: 0,
    },
    {
      title: "リストの中のテーブルの見出しの行を折り返すとき続きの表示行の前に区切り行の字下げを置く",
      markdown: "- |aa bb|\n  |-|\n  |c|",
      limit: { maxLineWidth: 7, maxAddedLength: Infinity },
      alignedText: "- |aa |\n  |bb |\n  |---|\n  |c  |",
      addedLength: 10,
    },
    {
      title: "字下げのあるテーブルを折り返すとき続きの表示行と区切り線の前に字下げを置く",
      markdown: "  |a|\n  |-|\n  |bb cc|\n  |d|",
      limit: { maxLineWidth: 6, maxAddedLength: Infinity },
      alignedText: "  |a |\n  |--|\n  |bb|\n  |cc|\n  |--|\n  |d |",
      addedLength: 14,
    },
    {
      title: "セルの内容の前後に空白があるとき空白を含めた列の最小の幅で表示幅と同じなら折り返す",
      markdown: "| a |\n|-|\n| bbb |",
      limit: { maxLineWidth: 6, maxAddedLength: Infinity },
      alignedText: "| a  |\n|----|\n| bb |\n| b  |",
      addedLength: 10,
    },
    {
      title: "セルの内容の前後に空白があるとき空白を含めた列の最小の幅で表示幅を1桁超えるならテーブルを変更しない",
      markdown: "| a |\n|-|\n| bbb |",
      limit: { maxLineWidth: 5, maxAddedLength: Infinity },
      alignedText: "| a |\n|-|\n| bbb |",
      addedLength: 0,
    },
    {
      title: "区切り行のセルが空白を含むとき空白を含めた列の最小の幅で表示幅を1桁超えるならテーブルを変更しない",
      markdown: "|a|\n| :------: |\n|b|",
      limit: { maxLineWidth: 6, maxAddedLength: Infinity },
      alignedText: "|a|\n| :------: |\n|b|",
      addedLength: 0,
    },
    {
      title: "最も広い列が最小の幅のとき次に広い列を縮める",
      markdown: "|   a   |b|\n|-|-|\n|   c   |dddd eeee|",
      limit: { maxLineWidth: 14, maxAddedLength: Infinity },
      alignedText: "|   a   |b   |\n|-------|----|\n|   c   |dddd|\n|       |eeee|",
      addedLength: 22,
    },
    {
      title: "区切り行だけに字下げがあり字下げを含めた幅が表示幅を1桁超えるときテーブルを変更しない",
      markdown: "|a|\n  |-|\n|bb|",
      limit: { maxLineWidth: 5, maxAddedLength: Infinity },
      alignedText: "|a|\n  |-|\n|bb|",
      addedLength: 0,
    },
    {
      title: "字下げのあるテーブルの見出しの行を折り返すとき続きの表示行の前に区切り行の字下げを置く",
      markdown: "  |aa bb|\n  |-|\n  |c|",
      limit: { maxLineWidth: 7, maxAddedLength: Infinity },
      alignedText: "  |aa |\n  |bb |\n  |---|\n  |c  |",
      addedLength: 10,
    },
    {
      title: "引用の記号の後の空白が区切り行にだけないとき本文の行の続きの表示行の前にその行の引用の記号を置く",
      markdown: "> |a|\n>|-|\n> |bb cc|",
      limit: { maxLineWidth: 6, maxAddedLength: Infinity },
      alignedText: "> |a |\n>|--|\n> |bb|\n> |cc|",
      addedLength: 6,
    },
    {
      title: "テーブルの最初の行の前に引用の記号があるとき記号を含めた幅が表示幅と同じなら列幅をそろえる",
      markdown: "> |a|\n>|-|\n>|bb|",
      limit: { maxLineWidth: 6, maxAddedLength: Infinity },
      alignedText: "> |a |\n>|--|\n>|bb|",
      addedLength: 2,
    },
    {
      title: "テーブルの最初の行の前に引用の記号があるとき記号を含めた幅が表示幅を1桁超えるならテーブルを変更しない",
      markdown: "> |a|\n>|-|\n>|bb|",
      limit: { maxLineWidth: 5, maxAddedLength: Infinity },
      alignedText: "> |a|\n>|-|\n>|bb|",
      addedLength: 0,
    },
    {
      title: "テーブルの2行目以降の行の幅だけが表示幅を1桁超えるときテーブルを変更しない",
      markdown: ">|a|\n> |-|\n> |bb|",
      limit: { maxLineWidth: 5, maxAddedLength: Infinity },
      alignedText: ">|a|\n> |-|\n> |bb|",
      addedLength: 0,
    },
    {
      title: "テーブルより前の行が表示幅を超えるときテーブルの行の幅だけで判定する",
      markdown: "xxxxxxxx\n\n|a|\n|-|\n|bb|",
      limit: { maxLineWidth: 4, maxAddedLength: Infinity },
      alignedText: "xxxxxxxx\n\n|a |\n|--|\n|bb|",
      addedLength: 2,
    },
    {
      title: "テーブルより前の行の改行がCRのときテーブルの行の幅だけで判定する",
      markdown: "xxxxxxxx\r\r|a|\r|-|\r|bb|",
      limit: { maxLineWidth: 4, maxAddedLength: Infinity },
      alignedText: "xxxxxxxx\r\r|a |\r|--|\r|bb|",
      addedLength: 2,
    },
    {
      title: "表示幅に収まるテーブルと収まらないテーブルがあるとき収まらないテーブルだけ列の中で折り返す",
      markdown: "|a|\n|-|\n|bb|\n\n|c|\n|-|\n|ddd|",
      limit: { maxLineWidth: 4, maxAddedLength: Infinity },
      alignedText: "|a |\n|--|\n|bb|\n\n|c |\n|--|\n|dd|\n|d |",
      addedLength: 8,
    },
    {
      title: "補う文字数が上限と同じとき列幅をそろえる",
      markdown: "|a|\n|-|\n|bb|",
      limit: { maxLineWidth: Infinity, maxAddedLength: 2 },
      alignedText: "|a |\n|--|\n|bb|",
      addedLength: 2,
    },
    {
      title: "補う文字数が上限を1文字超えるとき本文を変更せず補った文字数を0にする",
      markdown: "|a|\n|-|\n|bb|",
      limit: { maxLineWidth: Infinity, maxAddedLength: 1 },
      alignedText: "|a|\n|-|\n|bb|",
      addedLength: 0,
    },
  ])("[positive] $title", ({ markdown, limit, alignedText, addedLength }) => {
    const nodes = parseMarkdown(markdown);

    const result = alignTables(nodes, limit);

    // ノードの構造は左寄せと中央寄せと右寄せのテストで検証するため、ノードは`toRaw`で得た文字列だけを比較
    expect(result.nodes.map(toRaw).join("")).toEqual(alignedText);
    expect(result.addedLength).toEqual(addedLength);
  });
});
