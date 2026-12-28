import type {
  ElementTable,
  RenderElement,
  RenderNode,
  RenderSurface,
} from "claude-code";

import type { TextStyle } from "../theme/markdownTheme.ts";

import type { StyledBlock } from "./styledBlock.ts";
import type { StyledNode } from "./styledNode.ts";

const CODE_PADDING_RIGHT = 1;
const COPY_BUTTON_LABEL = "copy";
const COPY_BUTTON_MARGIN_LEFT = 2;
const COPY_BUTTON_ROW = { justifyContent: "space-between" } as const;

export type Elements = Pick<
  ElementTable<"terminal">,
  "Box" | "Button" | "Text"
>;

export type CopyCode = (code: string, surface: RenderSurface) => Promise<void>;

type CodeBlock = Extract<StyledBlock, { type: "code"; }>;

type CodeLine = CodeBlock["lines"][number];

const renderNode = (Text: Elements["Text"], node: StyledNode): RenderNode => {
  if (typeof node === "string") {
    return node;
  }

  return (
    <Text {...node.style}>
      {node.children.map((child) => renderNode(Text, child))}
    </Text>
  );
};

const renderNodes = (
  Text: Elements["Text"],
  nodes: readonly StyledNode[],
): RenderNode[] => nodes.map((node) => renderNode(Text, node));

const renderCopyButton = (
  { Box, Button }: Elements,
  { code }: CodeBlock,
  key: string,
  copyCode: CopyCode,
): RenderElement => {
  return (
    <Box flexShrink={0} marginLeft={COPY_BUTTON_MARGIN_LEFT}>
      <Button
        key={key}
        label={COPY_BUTTON_LABEL}
        plain
        dimColor
        onPress={({ surface }) => copyCode(code, surface)}
      />
    </Box>
  );
};

const renderCodeLine = (
  { Box, Text }: Elements,
  { style, prefixWidth }: CodeBlock,
  { prefix, children }: CodeLine,
  textStyle: TextStyle,
  copyButtons: readonly RenderElement[],
): RenderElement => {
  // 背景色のBoxの中に置くと背景色が付くため、接頭辞は背景色のBoxの左に絶対位置で描画
  const prefixElements = prefix.length === 0
    ? []
    : [
      <Box position="absolute" top={0} left={-prefixWidth}>
        <Text {...textStyle}>{renderNodes(Text, prefix)}</Text>
      </Box>,
    ];

  return (
    // 列の向きのBoxは子の幅を自身の幅まで広げるため、行のBoxを列の向きにして背景色の幅をそろえる
    <Box flexDirection="column">
      {prefixElements}
      <Box
        backgroundColor={style.backgroundColor}
        paddingRight={CODE_PADDING_RIGHT}
        // ボタンを背景色の右端に置くため、コードの行とボタンを両端に配置
        {...(copyButtons.length > 0 && COPY_BUTTON_ROW)}
      >
        <Text {...style}>{renderNodes(Text, children)}</Text>
        {copyButtons}
      </Box>
    </Box>
  );
};

const renderCodeBlock = (
  elements: Elements,
  block: CodeBlock,
  textStyle: TextStyle,
  copyButtons: readonly RenderElement[],
): RenderElement => {
  const { Box } = elements;

  return (
    <Box flexDirection="row">
      <Box flexShrink={0} width={block.prefixWidth} />
      <Box flexDirection="column">
        {block.lines.map((line, index) => {
          return renderCodeLine(
            elements,
            block,
            line,
            textStyle,
            index === 0 ? copyButtons : [],
          );
        })}
      </Box>
    </Box>
  );
};

export const countCopyButtonCharacters = (
  blocks: readonly StyledBlock[],
): number => {
  const codeBlocks = blocks.filter(({ type }) => type === "code");

  return codeBlocks.length * COPY_BUTTON_LABEL.length;
};

export const renderBlocks = (
  elements: Elements,
  blocks: readonly StyledBlock[],
  textStyle: TextStyle,
  copyCode: CopyCode | undefined,
): RenderElement[] => blocks.map((block, index) => {
  const { Text } = elements;
  if (block.type === "text") {
    return <Text {...textStyle}>{renderNodes(Text, block.nodes)}</Text>;
  }

  // 表示環境が押されたボタンを特定できるように、ブロックの位置を含む`key`をボタンに設定
  const copyButtons = copyCode === undefined
    ? []
    : [renderCopyButton(elements, block, `copy:${index}`, copyCode)];

  return renderCodeBlock(elements, block, textStyle, copyButtons);
});
