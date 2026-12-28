import type { ElementTable, RenderElement, RenderNode } from "claude-code";

import type { TextStyle } from "../theme/markdownTheme.ts";

import type { StyledBlock } from "./styledBlock.ts";
import type { StyledNode } from "./styledNode.ts";

const CODE_PADDING_RIGHT = 1;

export type Elements = Pick<ElementTable<"terminal">, "Box" | "Text">;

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

const renderCodeLine = (
  { Box, Text }: Elements,
  { style, prefixWidth }: CodeBlock,
  { prefix, children }: CodeLine,
  textStyle: TextStyle,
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
      >
        <Text {...style}>{renderNodes(Text, children)}</Text>
      </Box>
    </Box>
  );
};

const renderCodeBlock = (
  elements: Elements,
  block: CodeBlock,
  textStyle: TextStyle,
): RenderElement => {
  const { Box } = elements;

  return (
    <Box flexDirection="row">
      <Box flexShrink={0} width={block.prefixWidth} />
      <Box flexDirection="column">
        {block.lines.map((line) => {
          return renderCodeLine(elements, block, line, textStyle);
        })}
      </Box>
    </Box>
  );
};

export const renderBlock = (
  elements: Elements,
  block: StyledBlock,
  textStyle: TextStyle,
): RenderElement => {
  if (block.type === "code") {
    return renderCodeBlock(elements, block, textStyle);
  }

  const { Text } = elements;

  return <Text {...textStyle}>{renderNodes(Text, block.nodes)}</Text>;
};
