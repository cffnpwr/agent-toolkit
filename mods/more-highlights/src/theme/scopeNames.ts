export const SCOPE_NAMES_BY_STYLE = {
  heading1: [
    "markup.heading.markdown",
    "heading.1.markdown",
    "entity.name.section.markdown",
  ],
  heading2: [
    "markup.heading.markdown",
    "heading.2.markdown",
    "entity.name.section.markdown",
  ],
  heading3: [
    "markup.heading.markdown",
    "heading.3.markdown",
    "entity.name.section.markdown",
  ],
  heading4: [
    "markup.heading.markdown",
    "heading.4.markdown",
    "entity.name.section.markdown",
  ],
  heading5: [
    "markup.heading.markdown",
    "heading.5.markdown",
    "entity.name.section.markdown",
  ],
  heading6: [
    "markup.heading.markdown",
    "heading.6.markdown",
    "entity.name.section.markdown",
  ],
  strong: ["meta.paragraph.markdown", "markup.bold.markdown"],
  emphasis: ["meta.paragraph.markdown", "markup.italic.markdown"],
  strikethrough: ["meta.paragraph.markdown", "markup.strikethrough.markdown"],
  inlineCode: ["meta.paragraph.markdown", "markup.inline.raw.string.markdown"],
  escape: ["meta.paragraph.markdown", "constant.character.escape.markdown"],
  linkText: [
    "meta.paragraph.markdown",
    "meta.link.inline.markdown",
    "string.other.link.title.markdown",
  ],
  linkUrl: [
    "meta.paragraph.markdown",
    "meta.link.inline.markdown",
    "markup.underline.link.markdown",
  ],
  linkTitle: [
    "meta.paragraph.markdown",
    "meta.link.inline.markdown",
    "string.other.link.description.title.markdown",
  ],
  imageText: [
    "meta.paragraph.markdown",
    "meta.image.inline.markdown",
    "string.other.link.description.markdown",
  ],
  imageUrl: [
    "meta.paragraph.markdown",
    "meta.image.inline.markdown",
    "markup.underline.link.image.markdown",
  ],
  referenceLabel: [
    "meta.paragraph.markdown",
    "meta.link.reference.markdown",
    "constant.other.reference.link.markdown",
  ],
  definitionUrl: [
    "meta.link.reference.def.markdown",
    "markup.underline.link.markdown",
  ],
  autolink: [
    "meta.paragraph.markdown",
    "meta.link.inet.markdown",
    "markup.underline.link.markdown",
  ],
  quote: ["markup.quote.markdown", "meta.paragraph.markdown"],
  list: ["markup.list.unnumbered.markdown", "meta.paragraph.markdown"],
  listMarker: [
    "markup.list.unnumbered.markdown",
    "punctuation.definition.list.begin.markdown",
  ],
  thematicBreak: ["meta.separator.markdown"],
  paragraph: ["meta.paragraph.markdown"],
  fenceInfo: [
    "markup.fenced_code.block.markdown",
    "fenced_code.block.language.markdown",
  ],
  fencedCode: ["markup.fenced_code.block.markdown"],
  indentedCode: ["markup.raw.block.markdown"],
} as const satisfies Record<string, readonly string[]>;
