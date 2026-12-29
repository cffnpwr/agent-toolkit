import type {
  ConfigRow,
  ProcessRunResult,
  PromptChangeInput,
  PromptChangeResult,
  PromptEditInput,
  PromptEditResult,
  PromptPaintArgs,
} from "claude-code";

import { describe, expect, test } from "claude-code/testing";

const PLUGIN_NAME = "more-highlights";
const MAX_DRAWN_CHARACTERS = 100_000;
const PREFIX_LENGTH = 2;
const SUMMARY_MARK_LENGTH = 10;
const COPY_BUTTON_LABEL_LENGTH = 4;
// コードブロックの数と本文のブロックの数を区別するため、2つのコードブロックの間に本文のブロックを1つ配置
const BLOCKS_BEFORE_LAST_CODE = "    c\n\nb\n\n    ";
const CODE_BLOCK_COUNT = 2;
const FULLSCREEN_VIEWPORT = { columns: 80, rows: 24, isFullscreen: true };
const TABLE = "|a|\n|-|\n|bb|";
const ALIGNED_TABLE_WIDTH = 4;
const TABLE_PADDING_LENGTH = 2;
const USER_PADDING_RIGHT = 1;
const DARK_REPLY = "\u001B]11;rgb:1111/1111/1111\u001B\\\u001B[?62;22c";
const LIGHT_REPLY = "\u001B]11;rgb:eeee/eeee/eeee\u001B\\\u001B[?62;22c";
const SESSION_INFO = { transcriptPath: "", scratchpadDir: "/scratchpad" };
const REPLY_PATH = /^\/scratchpad\/more-highlights-terminal-reply-[\da-f-]{36}$/;
const THEME_PATH = /\/themes\/github-dark\.json$/;
const INDEX_PATH = /\/index\.json$/;
const GRAMMAR_PATH = /\/langs\/fixture\.json$/;

const THEME = JSON.stringify({
  name: "fixture",
  type: "dark",
  colors: { "editor.foreground": "#aaaaaa", "editor.background": "#111111" },
  tokenColors: [
    {
      scope: "heading.1",
      settings: { foreground: "#000001", fontStyle: "bold" },
    },
    { scope: "markup.inline.raw", settings: { foreground: "#000002" } },
    { scope: "markup.fenced_code.block", settings: { foreground: "#000003" } },
    {
      scope: "keyword",
      settings: { foreground: "#000005", fontStyle: "italic" },
    },
  ],
});

const INDEX = JSON.stringify({
  languages: { fixture: [] },
  aliases: {},
  colors: { fixture: "#000007" },
});

const GRAMMAR = JSON.stringify({
  name: "fixture",
  scopeName: "source.fixture",
  patterns: [{ match: "\\bkey\\b", name: "keyword.fixture" }],
});

const LIGHT_THEME = JSON.stringify({
  name: "light fixture",
  type: "light",
  colors: { "editor.foreground": "#bbbbbb", "editor.background": "#eeeeee" },
  tokenColors: [
    { scope: "markup.inline.raw", settings: { foreground: "#000004" } },
  ],
});

// 期限までに解析が終わらないように、解析に上限の10倍以上の時間がかかる長さに設定
const LONG_DRAFT = "**a** `b`\n\n".repeat(100_000);

const toConfigRows = (theme: string): ConfigRow[] => [
  {
    key: "verbose",
    label: "Verbose output",
    kind: "boolean",
    value: true,
    provider: { plugin: "engine", tier: "core" },
    isLocked: false,
  },
  {
    key: "theme",
    label: "Theme",
    kind: "choice",
    value: theme,
    options: [
      "auto",
      "dark",
      "light",
      "light-daltonized",
      "dark-daltonized",
      "light-ansi",
      "dark-ansi",
    ],
    provider: { plugin: "engine", tier: "core" },
    isLocked: false,
  },
];

const PROCESS_RESULT: ProcessRunResult = {
  exitCode: 0,
  stdout: "",
  stderr: "",
  isStdoutTruncated: false,
  isStderrTruncated: false,
};

type DraftEvents = {
  edit: (input: PromptEditInput) => Promise<PromptEditResult>;
  change: (input: PromptChangeInput) => Promise<PromptChangeResult>;
};

// `claude-code/testing`の型定義に`prompt.edit`と`prompt.change`の呼び出しがないため、型を追加
const toDraftEvents = <Prompt extends object>(prompt: Prompt): DraftEvents => {
  return prompt as Prompt & DraftEvents;
};

const toEditInput = (inputText: string): PromptEditInput => ({
  origin: { kind: "composer" },
  text: "",
  cursor: 0,
  start: 0,
  end: 0,
  inputText,
});

describe("AssistantMessage", () => {
  test("[positive] 端末で返信の最初のブロックを描画すると先頭の記号とテーマの配色で描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "# a **b *c*** ~d~ `e`", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [
              {
                type: "Text",
                props: { color: "#000001", weight: "bold" },
                children: [
                  "#",
                  " ",
                  "a ",
                  {
                    type: "Text",
                    props: { weight: "bold" },
                    children: [
                      { type: "Text", props: { dimColor: true }, children: ["**"] },
                      "b ",
                      {
                        type: "Text",
                        props: { italic: true },
                        children: [
                          {
                            type: "Text",
                            props: { dimColor: true },
                            children: ["*"],
                          },
                          "c",
                          {
                            type: "Text",
                            props: { dimColor: true },
                            children: ["*"],
                          },
                        ],
                      },
                      { type: "Text", props: { dimColor: true }, children: ["**"] },
                    ],
                  },
                  " ",
                  {
                    type: "Text",
                    props: { strikethrough: true },
                    children: [
                      { type: "Text", props: { dimColor: true }, children: ["~"] },
                      "d",
                      { type: "Text", props: { dimColor: true }, children: ["~"] },
                    ],
                  },
                  " ",
                  {
                    type: "Text",
                    props: { color: "#000002", backgroundColor: "#111111" },
                    children: [
                      { type: "Text", props: { dimColor: true }, children: ["`"] },
                      "e",
                      { type: "Text", props: { dimColor: true }, children: ["`"] },
                    ],
                  },
                ],
              },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 端末で2番目以降の要約ブロックを描画すると字下げと要約の印を描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "a", isFirstOfReply: false, isSummary: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["  "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [
            {
              type: "Text",
              children: [
                "a",
                {
                  type: "Text",
                  props: { dimColor: true },
                  children: [" · summary"],
                },
              ],
            },
          ],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 端末で引用の中のコードブロックを描画すると引用の記号をコードの行の背景色の左に描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("fs.read", { path: INDEX_PATH }, () => ({ value: INDEX }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "a\n> ```js\n>\n> ```\nb", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [
            { type: "Text", children: ["a"] },
            {
              type: "Box",
              props: { flexDirection: "row" },
              children: [
                { type: "Box", props: { flexShrink: 0, width: 2 } },
                {
                  type: "Box",
                  props: { flexDirection: "column" },
                  children: [
                    {
                      type: "Box",
                      props: { flexDirection: "column" },
                      children: [
                        {
                          type: "Box",
                          props: { position: "absolute", top: 0, left: -2 },
                          children: [
                            {
                              type: "Text",
                              children: [
                                {
                                  type: "Text",
                                  props: { dimColor: true },
                                  children: [">"],
                                },
                                " ",
                              ],
                            },
                          ],
                        },
                        {
                          type: "Box",
                          props: {
                            backgroundColor: "#111111",
                            paddingRight: 1,
                          },
                          children: [
                            {
                              type: "Text",
                              props: {
                                color: "#000003",
                                backgroundColor: "#111111",
                              },
                              children: [
                                {
                                  type: "Text",
                                  props: { dimColor: true },
                                  children: ["```"],
                                },
                                {
                                  type: "Text",
                                  props: { color: "#000003" },
                                  children: ["js"],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                    {
                      type: "Box",
                      props: { flexDirection: "column" },
                      children: [
                        {
                          type: "Box",
                          props: { position: "absolute", top: 0, left: -2 },
                          children: [
                            {
                              type: "Text",
                              children: [
                                {
                                  type: "Text",
                                  props: { dimColor: true },
                                  children: [">"],
                                },
                              ],
                            },
                          ],
                        },
                        {
                          type: "Box",
                          props: {
                            backgroundColor: "#111111",
                            paddingRight: 1,
                          },
                          children: [
                            {
                              type: "Text",
                              props: {
                                color: "#000003",
                                backgroundColor: "#111111",
                              },
                              children: [" "],
                            },
                          ],
                        },
                      ],
                    },
                    {
                      type: "Box",
                      props: { flexDirection: "column" },
                      children: [
                        {
                          type: "Box",
                          props: { position: "absolute", top: 0, left: -2 },
                          children: [
                            {
                              type: "Text",
                              children: [
                                {
                                  type: "Text",
                                  props: { dimColor: true },
                                  children: [">"],
                                },
                                " ",
                              ],
                            },
                          ],
                        },
                        {
                          type: "Box",
                          props: {
                            backgroundColor: "#111111",
                            paddingRight: 1,
                          },
                          children: [
                            {
                              type: "Text",
                              props: {
                                color: "#000003",
                                backgroundColor: "#111111",
                              },
                              children: [
                                {
                                  type: "Text",
                                  props: { dimColor: true },
                                  children: ["```"],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            { type: "Text", children: ["b"] },
          ],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 端末でコードブロックで終わる要約ブロックを描画すると要約の印をコードの行の次の行に描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "```", isFirstOfReply: false, isSummary: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["  "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [
            {
              type: "Box",
              props: { flexDirection: "row" },
              children: [
                { type: "Box", props: { flexShrink: 0, width: 0 } },
                {
                  type: "Box",
                  props: { flexDirection: "column" },
                  children: [
                    {
                      type: "Box",
                      props: { flexDirection: "column" },
                      children: [
                        {
                          type: "Box",
                          props: {
                            backgroundColor: "#111111",
                            paddingRight: 1,
                          },
                          children: [
                            {
                              type: "Text",
                              props: {
                                color: "#000003",
                                backgroundColor: "#111111",
                              },
                              children: [
                                {
                                  type: "Text",
                                  props: { dimColor: true },
                                  children: ["```"],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              type: "Text",
              children: [
                {
                  type: "Text",
                  props: { dimColor: true },
                  children: [" · summary"],
                },
              ],
            },
          ],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 端末で返信のブロックを2回描画するとテーマを1回読み込む", async ($, on) => {
    const readFiles: string[] = [];
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => {
      readFiles.push("theme");

      return { value: THEME };
    });

    const first = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "first",
      props: { text: "a", isFirstOfReply: true },
    });
    await first.drawn();
    const second = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "second",
      props: { text: "b", isFirstOfReply: false },
    });
    await second.drawn();

    expect(readFiles).toEqual(["theme"]);
    await first.unmount();
    await second.unmount();
  });

  test("[positive] 端末以外の表示環境で描画するとエンジンの描画を表示する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "desktop",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "**b**", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Text",
      children: ["engine"],
      part: { plugin: "test" },
    });
    await ui.unmount();
  });

  test("[positive] 描画する文字数の合計が上限と同じとき本文を切り詰めずに描画する", async ($, on) => {
    const text = "a".repeat(MAX_DRAWN_CHARACTERS - PREFIX_LENGTH);
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text, isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{ type: "Text", children: [text] }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 描画する文字数の合計が上限を1文字超えるときエンジンの描画を表示する", async ($, on) => {
    const text = "a".repeat(MAX_DRAWN_CHARACTERS - PREFIX_LENGTH + 1);
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text, isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Text",
      children: ["engine"],
      part: { plugin: "test" },
    });
    await ui.unmount();
  });

  test("[positive] 要約の印を含む文字数の合計が上限を1文字超えるときエンジンの描画を表示する", async ($, on) => {
    const text = "a".repeat(
      MAX_DRAWN_CHARACTERS - PREFIX_LENGTH - SUMMARY_MARK_LENGTH + 1,
    );
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text, isFirstOfReply: false, isSummary: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Text",
      children: ["engine"],
      part: { plugin: "test" },
    });
    await ui.unmount();
  });

  test("[positive] テーマ設定が明るい配色のとき明るいテーマの設定値のテーマで描画する", {
    options: { lightTheme: "solarized-light" },
  }, async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("light-daltonized") }));
    on("fs.read", { path: /\/themes\/solarized-light\.json$/ }, () => {
      return { value: LIGHT_THEME };
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000004", backgroundColor: "#eeeeee" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
  });

  test("[positive] テーマ設定が暗い配色のとき暗いテーマの設定値のテーマで描画する", {
    options: { darkTheme: "nord" },
  }, async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark-ansi") }));
    on("fs.read", { path: /\/themes\/nord\.json$/ }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000002", backgroundColor: "#111111" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
  });

  test("[positive] テーマ設定を明るい配色へ変更すると表示済みの返信を明るいテーマで再描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("config.set", (_$, e) => ({ value: e.value }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("fs.read", { path: /\/themes\/github-light\.json$/ }, () => {
      return { value: LIGHT_THEME };
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });
    await ui.drawn();

    const result = await $.config.set({
      key: "theme",
      value: "light",
      previous: "dark",
      provider: { plugin: "engine", tier: "core" },
      origin: { kind: "composer" },
    });

    expect(result).toEqual({ value: "light" });
    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000004", backgroundColor: "#eeeeee" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
  });

  test("[positive] テーマ設定の変更が拒否されると変更前の配色のまま描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("light") }));
    on("config.set", () => ({ deny: "locked" }));
    on("fs.read", { path: /\/themes\/github-light\.json$/ }, () => {
      return { value: LIGHT_THEME };
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });
    await ui.drawn();

    const result = await $.config.set({
      key: "theme",
      value: "dark",
      previous: "light",
      provider: { plugin: "engine", tier: "core" },
      origin: { kind: "composer" },
    });

    expect(result).toEqual({ deny: "locked" });
    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000004", backgroundColor: "#eeeeee" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
  });

  test("[positive] テーマ設定がautoで端末の背景色が明るいときセッションを開始すると背景色を問い合わせ明るいテーマで描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("auto") }));
    on("session.info", () => ({ value: SESSION_INFO }));
    on("process.run", () => ({ value: PROCESS_RESULT }));
    on("fs.read", { path: REPLY_PATH }, () => ({ value: LIGHT_REPLY }));
    on("fs.remove", () => ({ value: undefined }));
    on("fs.read", { path: /\/themes\/github-light\.json$/ }, () => {
      return { value: LIGHT_THEME };
    });

    on("session.start", (_$, e) => ({ cwd: e.cwd }));
    await $.session.start({
      cwd: "/",
      surface: "terminal",
      isInteractive: true,
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000004", backgroundColor: "#eeeeee" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
  });

  test("[positive] テーマ設定がautoのときセッションの開始は端末の応答のファイルを削除した後に完了する", async ($, on) => {
    const removedPaths: string[] = [];
    on("config.list", () => ({ value: toConfigRows("auto") }));
    on("session.info", () => ({ value: SESSION_INFO }));
    on("process.run", () => ({ value: PROCESS_RESULT }));
    on("fs.read", { path: REPLY_PATH }, () => ({ value: LIGHT_REPLY }));
    on("fs.remove", (_$, e) => {
      removedPaths.push(e.path);

      return { value: undefined };
    });

    on("session.start", (_$, e) => ({ cwd: e.cwd }));
    await $.session.start({
      cwd: "/",
      surface: "terminal",
      isInteractive: true,
    });

    expect(removedPaths.map((path) => REPLY_PATH.test(path))).toEqual([true]);
  });

  test("[positive] テーマ設定がautoで端末の背景色が暗から明へ変わった後にプロンプトを送信すると表示済みの返信を明るいテーマで再描画する", async ($, on) => {
    const replies = [DARK_REPLY, LIGHT_REPLY];
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("auto") }));
    on("session.info", () => ({ value: SESSION_INFO }));
    on("process.run", () => ({ value: PROCESS_RESULT }));
    on("fs.read", { path: REPLY_PATH }, () => {
      return { value: replies.shift() ?? "" };
    });
    on("fs.remove", () => ({ value: undefined }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("fs.read", { path: /\/themes\/github-light\.json$/ }, () => {
      return { value: LIGHT_THEME };
    });
    on("session.start", (_$, e) => ({ cwd: e.cwd }));
    on("prompt.submit", (_$, e) => ({ text: e.text }));
    await $.session.start({
      cwd: "/",
      surface: "terminal",
      isInteractive: true,
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });
    const drawnBeforeSubmit = await ui.drawn();

    await $.prompt.submit({
      text: "a",
      wait: false,
      origin: { kind: "composer" },
    });

    expect(drawnBeforeSubmit).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000002", backgroundColor: "#111111" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000004", backgroundColor: "#eeeeee" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
  });

  test("[positive] テーマ設定がdarkのときセッションを開始しても端末の背景色を問い合わせない", async ($, on) => {
    const calls: unknown[] = [];
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("session.info", () => ({ value: SESSION_INFO }));
    on("process.run", (_$, e) => {
      calls.push(e);

      return { value: PROCESS_RESULT };
    });
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("fs.read", { path: /\/themes\/github-light\.json$/ }, () => {
      return { value: LIGHT_THEME };
    });

    on("session.start", (_$, e) => ({ cwd: e.cwd }));
    await $.session.start({
      cwd: "/",
      surface: "terminal",
      isInteractive: true,
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000002", backgroundColor: "#111111" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    expect(calls).toEqual([]);
  });

  test("[positive] テーマ設定をautoへ変更すると端末の背景色を問い合わせ明るい背景色なら表示済みの返信を明るいテーマで再描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("config.set", (_$, e) => ({ value: e.value }));
    on("session.info", () => ({ value: SESSION_INFO }));
    on("process.run", () => ({ value: PROCESS_RESULT }));
    on("fs.read", { path: REPLY_PATH }, () => ({ value: LIGHT_REPLY }));
    on("fs.remove", () => ({ value: undefined }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("fs.read", { path: /\/themes\/github-light\.json$/ }, () => {
      return { value: LIGHT_THEME };
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "`a`", isFirstOfReply: true },
    });
    await ui.drawn();

    const result = await $.config.set({
      key: "theme",
      value: "auto",
      previous: "dark",
      provider: { plugin: "engine", tier: "core" },
      origin: { kind: "composer" },
    });

    expect(result).toEqual({ value: "auto" });
    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [{
              type: "Text",
              props: { color: "#000004", backgroundColor: "#eeeeee" },
              children: [
                { type: "Text", props: { dimColor: true }, children: ["`"] },
                "a",
                { type: "Text", props: { dimColor: true }, children: ["`"] },
              ],
            }],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
  });

  test("[positive] 端末で言語名のあるコードブロックを描画すると言語名を言語色で、コードをテーマの配色で描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("fs.read", { path: INDEX_PATH }, () => ({ value: INDEX }));
    on("fs.read", { path: GRAMMAR_PATH }, () => ({ value: GRAMMAR }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "```Fixture\nkey a", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Box",
            props: { flexDirection: "row" },
            children: [
              { type: "Box", props: { flexShrink: 0, width: 0 } },
              {
                type: "Box",
                props: { flexDirection: "column" },
                children: [
                  {
                    type: "Box",
                    props: { flexDirection: "column" },
                    children: [{
                      type: "Box",
                      props: { backgroundColor: "#111111", paddingRight: 1 },
                      children: [{
                        type: "Text",
                        props: {
                          color: "#000003",
                          backgroundColor: "#111111",
                        },
                        children: [
                          {
                            type: "Text",
                            props: { dimColor: true },
                            children: ["```"],
                          },
                          {
                            type: "Text",
                            props: { color: "#000007" },
                            children: ["Fixture"],
                          },
                        ],
                      }],
                    }],
                  },
                  {
                    type: "Box",
                    props: { flexDirection: "column" },
                    children: [{
                      type: "Box",
                      props: { backgroundColor: "#111111", paddingRight: 1 },
                      children: [{
                        type: "Text",
                        props: {
                          color: "#000003",
                          backgroundColor: "#111111",
                        },
                        children: [
                          {
                            type: "Text",
                            props: { color: "#000005", italic: true },
                            children: ["key"],
                          },
                          {
                            type: "Text",
                            props: { color: "#AAAAAA" },
                            children: [" a"],
                          },
                        ],
                      }],
                    }],
                  },
                ],
              },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] fullscreenの端末でコードブロックを描画すると最初の行の右端にコピーボタンを描画する", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: { text: "```\na\n```", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Box",
            props: { flexDirection: "row" },
            children: [
              { type: "Box", props: { flexShrink: 0, width: 0 } },
              {
                type: "Box",
                props: { flexDirection: "column" },
                children: [
                  {
                    type: "Box",
                    props: { flexDirection: "column" },
                    children: [{
                      type: "Box",
                      props: {
                        backgroundColor: "#111111",
                        paddingRight: 1,
                        justifyContent: "space-between",
                      },
                      children: [
                        {
                          type: "Text",
                          props: {
                            color: "#000003",
                            backgroundColor: "#111111",
                          },
                          children: [{
                            type: "Text",
                            props: { dimColor: true },
                            children: ["```"],
                          }],
                        },
                        {
                          type: "Box",
                          props: { flexShrink: 0, marginLeft: 2 },
                          children: [{
                            type: "Button",
                            props: {
                              key: "copy:0",
                              label: "copy",
                              plain: true,
                              dimColor: true,
                            },
                            press: {
                              plugin: PLUGIN_NAME,
                              handle: expect.any(Number),
                            },
                          }],
                        },
                      ],
                    }],
                  },
                  {
                    type: "Box",
                    props: { flexDirection: "column" },
                    children: [{
                      type: "Box",
                      props: { backgroundColor: "#111111", paddingRight: 1 },
                      children: [{
                        type: "Text",
                        props: {
                          color: "#000003",
                          backgroundColor: "#111111",
                        },
                        children: ["a"],
                      }],
                    }],
                  },
                  {
                    type: "Box",
                    props: { flexDirection: "column" },
                    children: [{
                      type: "Box",
                      props: { backgroundColor: "#111111", paddingRight: 1 },
                      children: [{
                        type: "Text",
                        props: {
                          color: "#000003",
                          backgroundColor: "#111111",
                        },
                        children: [{
                          type: "Text",
                          props: { dimColor: true },
                          children: ["```"],
                        }],
                      }],
                    }],
                  },
                ],
              },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] fullscreenではない端末でコードブロックを描画するとコピーボタンを描画しない", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: { columns: 80, rows: 24, isFullscreen: false },
      props: { text: "```\na\n```", isFirstOfReply: true },
    });

    // コピーボタンのない描画の全体は他のテストで検証するため、ボタンの有無だけを検証
    expect(await ui.find({ type: "Button" })).toBeUndefined();
    await ui.unmount();
  });

  test("[positive] 2つのコードブロックのコピーボタンを順に押すとフェンスと字下げを除いたそれぞれのコードをコピーして成功のトーストを表示する", async ($, on) => {
    const events: unknown[] = [];
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("ui.copy", (_$, e) => {
      events.push({ copy: e });

      return { value: { isCopied: true } };
    });
    on("ui.toast", (_$, e) => {
      events.push({ toast: e });

      return { value: undefined };
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: { text: "```\na\n\nb\n```\n\n    c", isFirstOfReply: true },
    });

    await ui.press({ key: "copy:0" });
    await ui.press({ key: "copy:2" });

    expect(events).toEqual([
      { copy: { text: "a\n\nb", surface: "terminal" } },
      { toast: { text: "Copied the code block" } },
      { copy: { text: "c", surface: "terminal" } },
      { toast: { text: "Copied the code block" } },
    ]);
    await ui.unmount();
  });

  test("[positive] クリップボードへ書き込めなかったときコピーボタンを押すと書き込めなかったことをトーストで表示する", async ($, on) => {
    const toasts: unknown[] = [];
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("ui.copy", () => {
      return { value: { isCopied: false, reason: "no-clipboard" } };
    });
    on("ui.toast", (_$, e) => {
      toasts.push(e);

      return { value: undefined };
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: { text: "```\na\n```", isFirstOfReply: true },
    });

    await ui.press({ key: "copy:0" });

    expect(toasts).toEqual([{
      text: "The code block was not copied: nothing was written to a clipboard",
    }]);
    await ui.unmount();
  });

  test("[positive] コピーボタンを含む文字数の合計が上限と同じときコピーボタンを描画する", async ($, on) => {
    const code = "a".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - BLOCKS_BEFORE_LAST_CODE.length
      - (CODE_BLOCK_COUNT * COPY_BUTTON_LABEL_LENGTH),
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: { text: `${BLOCKS_BEFORE_LAST_CODE}${code}`, isFirstOfReply: true },
    });

    // コピーボタンのある描画の全体は他のテストで検証するため、ボタンの有無だけを検証
    expect(await ui.find({ type: "Button" })).toBeDefined();
    await ui.unmount();
  });

  test("[positive] コピーボタンを含む文字数の合計が上限を1文字超えるときコピーボタンのないコードブロックを描画する", async ($, on) => {
    const code = "a".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - BLOCKS_BEFORE_LAST_CODE.length
      - (CODE_BLOCK_COUNT * COPY_BUTTON_LABEL_LENGTH)
      + 1,
    );
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: { text: `${BLOCKS_BEFORE_LAST_CODE}${code}`, isFirstOfReply: true },
    });

    // コードブロックの描画の全体は他のテストで検証するため、描画したpluginとボタンの有無だけを検証
    expect(await ui.drawn()).toMatchObject({ part: { plugin: PLUGIN_NAME } });
    expect(await ui.find({ type: "Button" })).toBeUndefined();
    await ui.unmount();
  });

  test("[positive] 列幅をそろえた行の幅が表示幅と同じテーブルを描画すると列幅をそろえて描画する", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: { columns: PREFIX_LENGTH + ALIGNED_TABLE_WIDTH, rows: 24 },
      props: { text: TABLE, isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              " ",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["--"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 列を最小の幅にした行の幅が表示幅を1桁超えるテーブルを描画するとソースのまま描画する", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: { columns: PREFIX_LENGTH + ALIGNED_TABLE_WIDTH - 1, rows: 24 },
      props: { text: TABLE, isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["-"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 列幅をそろえた行の幅が表示幅を超えるテーブルを描画すると列の中で折り返し本文の行の間に区切り線を描画する", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: { columns: PREFIX_LENGTH + ALIGNED_TABLE_WIDTH, rows: 24 },
      props: { text: "|a|\n|-|\n|bb cc|\n|d|", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              " ",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              { type: "Text", props: { dimColor: true }, children: ["--"] },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "cc",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              { type: "Text", props: { dimColor: true }, children: ["--"] },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "d",
              " ",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字を含む文字数の合計が上限と同じとき表示幅を取得できなくても列幅をそろえて描画する", async ($, on) => {
    const paragraph = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n`.length
      - TABLE_PADDING_LENGTH,
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: `${TABLE}\n\n${paragraph}`, isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              " ",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["--"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              "\n",
              paragraph,
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字を含む文字数の合計が上限を1文字超えるときテーブルをソースのまま描画する", async ($, on) => {
    const paragraph = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n`.length
      - TABLE_PADDING_LENGTH
      + 1,
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: `${TABLE}\n\n${paragraph}`, isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row", marginTop: 1 },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["-"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              "\n",
              paragraph,
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字とコピーボタンを含む文字数の合計が上限と同じときコピーボタンを描画する", async ($, on) => {
    const code = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n    `.length
      - TABLE_PADDING_LENGTH
      - COPY_BUTTON_LABEL_LENGTH,
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: { text: `${TABLE}\n\n    ${code}`, isFirstOfReply: true },
    });

    // テーブルとコピーボタンの描画の全体は他のテストで検証するため、ボタンの有無だけを検証
    expect(await ui.find({ type: "Button" })).toBeDefined();
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字とコピーボタンを含む文字数の合計が上限を1文字超えるときコピーボタンを描画しない", async ($, on) => {
    const code = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n    `.length
      - TABLE_PADDING_LENGTH
      - COPY_BUTTON_LABEL_LENGTH
      + 1,
    );
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: { text: `${TABLE}\n\n    ${code}`, isFirstOfReply: true },
    });

    // テーブルとコードブロックの描画の全体は他のテストで検証するため、描画したpluginの名前と、ボタンの有無だけを検証
    expect(await ui.drawn()).toMatchObject({ part: { plugin: PLUGIN_NAME } });
    expect(await ui.find({ type: "Button" })).toBeUndefined();
    await ui.unmount();
  });
});

describe("UserMessage", () => {
  test("[positive] 端末で入力したプロンプトを描画すると行の背景色と先頭の記号とテーマの配色で描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: "`a`\n> ```\n> b\n> ```",
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: {
        backgroundColor: "userMessageBackground",
        flexDirection: "row",
        marginTop: 1,
        paddingRight: 1,
      },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{
            type: "Text",
            props: { dimColor: true },
            children: ["❯ "],
          }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [
            {
              type: "Text",
              props: { color: "text" },
              children: [{
                type: "Text",
                props: { color: "#000002", backgroundColor: "#111111" },
                children: [
                  {
                    type: "Text",
                    props: { dimColor: true },
                    children: ["`"],
                  },
                  "a",
                  {
                    type: "Text",
                    props: { dimColor: true },
                    children: ["`"],
                  },
                ],
              }],
            },
            {
              type: "Box",
              props: { flexDirection: "row" },
              children: [
                { type: "Box", props: { flexShrink: 0, width: 2 } },
                {
                  type: "Box",
                  props: { flexDirection: "column" },
                  children: [
                    {
                      type: "Box",
                      props: { flexDirection: "column" },
                      children: [
                        {
                          type: "Box",
                          props: { position: "absolute", top: 0, left: -2 },
                          children: [{
                            type: "Text",
                            props: { color: "text" },
                            children: [
                              {
                                type: "Text",
                                props: { dimColor: true },
                                children: [">"],
                              },
                              " ",
                            ],
                          }],
                        },
                        {
                          type: "Box",
                          props: { backgroundColor: "#111111", paddingRight: 1 },
                          children: [{
                            type: "Text",
                            props: {
                              color: "#000003",
                              backgroundColor: "#111111",
                            },
                            children: [{
                              type: "Text",
                              props: { dimColor: true },
                              children: ["```"],
                            }],
                          }],
                        },
                      ],
                    },
                    {
                      type: "Box",
                      props: { flexDirection: "column" },
                      children: [
                        {
                          type: "Box",
                          props: { position: "absolute", top: 0, left: -2 },
                          children: [{
                            type: "Text",
                            props: { color: "text" },
                            children: [
                              {
                                type: "Text",
                                props: { dimColor: true },
                                children: [">"],
                              },
                              " ",
                            ],
                          }],
                        },
                        {
                          type: "Box",
                          props: { backgroundColor: "#111111", paddingRight: 1 },
                          children: [{
                            type: "Text",
                            props: {
                              color: "#000003",
                              backgroundColor: "#111111",
                            },
                            children: ["b"],
                          }],
                        },
                      ],
                    },
                    {
                      type: "Box",
                      props: { flexDirection: "column" },
                      children: [
                        {
                          type: "Box",
                          props: { position: "absolute", top: 0, left: -2 },
                          children: [{
                            type: "Text",
                            props: { color: "text" },
                            children: [
                              {
                                type: "Text",
                                props: { dimColor: true },
                                children: [">"],
                              },
                              " ",
                            ],
                          }],
                        },
                        {
                          type: "Box",
                          props: { backgroundColor: "#111111", paddingRight: 1 },
                          children: [{
                            type: "Text",
                            props: {
                              color: "#000003",
                              backgroundColor: "#111111",
                            },
                            children: [{
                              type: "Text",
                              props: { dimColor: true },
                              children: ["```"],
                            }],
                          }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] Remote Controlから入力したプロンプトを描画すると行の背景色と先頭の記号を描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: "a",
        origin: { kind: "bridge" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: {
        backgroundColor: "userMessageBackground",
        flexDirection: "row",
        marginTop: 1,
        paddingRight: 1,
      },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{
            type: "Text",
            props: { dimColor: true },
            children: ["❯ "],
          }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            props: { color: "text" },
            children: ["a"],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] バックグラウンドタスクの通知を描画するとエンジンの描画を表示する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: "a",
        origin: { kind: "task-notification" },
        isExpanded: false,
        task: { id: "task", status: "completed" },
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Text",
      children: ["engine"],
      part: { plugin: "test" },
    });
    await ui.unmount();
  });

  test("[positive] 端末以外の表示環境でプロンプトを描画するとエンジンの描画を表示する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "desktop",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: "a",
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Text",
      children: ["engine"],
      part: { plugin: "test" },
    });
    await ui.unmount();
  });

  test("[positive] 描画する文字数の合計が上限と同じとき本文を切り詰めずに描画する", async ($, on) => {
    const text = "a".repeat(MAX_DRAWN_CHARACTERS - PREFIX_LENGTH);
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: text,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: {
        backgroundColor: "userMessageBackground",
        flexDirection: "row",
        marginTop: 1,
        paddingRight: 1,
      },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{
            type: "Text",
            props: { dimColor: true },
            children: ["❯ "],
          }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            props: { color: "text" },
            children: [text],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 描画する文字数の合計が上限を1文字超えるときエンジンの描画を表示する", async ($, on) => {
    const text = "a".repeat(MAX_DRAWN_CHARACTERS - PREFIX_LENGTH + 1);
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: text,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Text",
      children: ["engine"],
      part: { plugin: "test" },
    });
    await ui.unmount();
  });

  test("[positive] fullscreenの端末で入力したプロンプトのコードブロックのコピーボタンを押すとコードをコピーして成功のトーストを表示する", async ($, on) => {
    const events: unknown[] = [];
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("ui.copy", (_$, e) => {
      events.push({ copy: e });

      return { value: { isCopied: true } };
    });
    on("ui.toast", (_$, e) => {
      events.push({ toast: e });

      return { value: undefined };
    });
    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: {
        text: "a\n```\nb\n```",
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    await ui.press({ key: "copy:1" });

    expect(events).toEqual([
      { copy: { text: "b", surface: "terminal" } },
      { toast: { text: "Copied the code block" } },
    ]);
    await ui.unmount();
  });

  test("[positive] コピーボタンを含む文字数の合計が上限と同じときコピーボタンを描画する", async ($, on) => {
    const code = "a".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - BLOCKS_BEFORE_LAST_CODE.length
      - (CODE_BLOCK_COUNT * COPY_BUTTON_LABEL_LENGTH),
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: {
        text: `${BLOCKS_BEFORE_LAST_CODE}${code}`,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    // コピーボタンのある描画の全体は`AssistantMessage`のテストで検証するため、ボタンの有無だけを検証
    expect(await ui.find({ type: "Button" })).toBeDefined();
    await ui.unmount();
  });

  test("[positive] コピーボタンを含む文字数の合計が上限を1文字超えるときコピーボタンのないコードブロックを描画する", async ($, on) => {
    const code = "a".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - BLOCKS_BEFORE_LAST_CODE.length
      - (CODE_BLOCK_COUNT * COPY_BUTTON_LABEL_LENGTH)
      + 1,
    );
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: {
        text: `${BLOCKS_BEFORE_LAST_CODE}${code}`,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    // コードブロックの描画の全体は他のテストで検証するため、描画したpluginとボタンの有無だけを検証
    expect(await ui.drawn()).toMatchObject({ part: { plugin: PLUGIN_NAME } });
    expect(await ui.find({ type: "Button" })).toBeUndefined();
    await ui.unmount();
  });

  test("[positive] 列幅をそろえた行の幅が行の右の余白を除く表示幅と同じテーブルを描画すると列幅をそろえて描画する", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      viewport: {
        columns: PREFIX_LENGTH + ALIGNED_TABLE_WIDTH + USER_PADDING_RIGHT,
        rows: 24,
      },
      props: {
        text: TABLE,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: {
        backgroundColor: "userMessageBackground",
        flexDirection: "row",
        marginTop: 1,
        paddingRight: 1,
      },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{
            type: "Text",
            props: { dimColor: true },
            children: ["❯ "],
          }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            props: { color: "text" },
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              " ",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["--"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] 列を最小の幅にした行の幅が行の右の余白を除く表示幅を1桁超えるテーブルを描画するとソースのまま描画する", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      viewport: {
        columns: PREFIX_LENGTH + ALIGNED_TABLE_WIDTH + USER_PADDING_RIGHT - 1,
        rows: 24,
      },
      props: {
        text: TABLE,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: {
        backgroundColor: "userMessageBackground",
        flexDirection: "row",
        marginTop: 1,
        paddingRight: 1,
      },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{
            type: "Text",
            props: { dimColor: true },
            children: ["❯ "],
          }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            props: { color: "text" },
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["-"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字を含む文字数の合計が上限と同じとき表示幅を取得できなくても列幅をそろえて描画する", async ($, on) => {
    const paragraph = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n`.length
      - TABLE_PADDING_LENGTH,
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: `${TABLE}\n\n${paragraph}`,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: {
        backgroundColor: "userMessageBackground",
        flexDirection: "row",
        marginTop: 1,
        paddingRight: 1,
      },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{
            type: "Text",
            props: { dimColor: true },
            children: ["❯ "],
          }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            props: { color: "text" },
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              " ",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["--"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              "\n",
              paragraph,
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字を含む文字数の合計が上限を1文字超えるときテーブルをソースのまま描画する", async ($, on) => {
    const paragraph = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n`.length
      - TABLE_PADDING_LENGTH
      + 1,
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      props: {
        text: `${TABLE}\n\n${paragraph}`,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: {
        backgroundColor: "userMessageBackground",
        flexDirection: "row",
        marginTop: 1,
        paddingRight: 1,
      },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{
            type: "Text",
            props: { dimColor: true },
            children: ["❯ "],
          }],
        },
        {
          type: "Box",
          props: { flexDirection: "column", flexGrow: 1 },
          children: [{
            type: "Text",
            props: { color: "text" },
            children: [
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "a",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              {
                type: "Text",
                props: { dimColor: true },
                children: ["-"],
              },
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "bb",
              { type: "Text", props: { dimColor: true }, children: ["|"] },
              "\n",
              "\n",
              paragraph,
            ],
          }],
        },
      ],
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字とコピーボタンを含む文字数の合計が上限と同じときコピーボタンを描画する", async ($, on) => {
    const code = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n    `.length
      - TABLE_PADDING_LENGTH
      - COPY_BUTTON_LABEL_LENGTH,
    );
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: {
        text: `${TABLE}\n\n    ${code}`,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    // テーブルとコピーボタンの描画の全体は他のテストで検証するため、ボタンの有無だけを検証
    expect(await ui.find({ type: "Button" })).toBeDefined();
    await ui.unmount();
  });

  test("[positive] テーブルに補う文字とコピーボタンを含む文字数の合計が上限を1文字超えるときコピーボタンを描画しない", async ($, on) => {
    const code = "c".repeat(
      MAX_DRAWN_CHARACTERS
      - PREFIX_LENGTH
      - `${TABLE}\n\n    `.length
      - TABLE_PADDING_LENGTH
      - COPY_BUTTON_LABEL_LENGTH
      + 1,
    );
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "UserMessage",
      requestId: "message",
      viewport: FULLSCREEN_VIEWPORT,
      props: {
        text: `${TABLE}\n\n    ${code}`,
        origin: { kind: "composer" },
        isExpanded: false,
      },
    });

    // テーブルとコードブロックの描画の全体は他のテストで検証するため、描画したpluginの名前と、ボタンの有無だけを検証
    expect(await ui.drawn()).toMatchObject({ part: { plugin: PLUGIN_NAME } });
    expect(await ui.find({ type: "Button" })).toBeUndefined();
    await ui.unmount();
  });
});

describe("prompt.edit", () => {
  test("[positive] Markdown記法と言語名のあるコードブロックを含む下書きを編集するとエンジンの装飾の後にテーマの配色の装飾を返す", async ($, on) => {
    const paints: PromptPaintArgs[] = [];
    const text = "# a\n\n`b` **c**\n\n```fixture\nkey x\n```";
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("fs.read", { path: INDEX_PATH }, () => ({ value: INDEX }));
    on("fs.read", { path: GRAMMAR_PATH }, () => ({ value: GRAMMAR }));
    on("prompt.paint", (_$, e) => {
      paints.push(e);

      return { value: { isPainted: true, text, cursor: text.length } };
    });
    on("prompt.edit", (_$, e) => ({
      text: e.inputText,
      cursor: e.inputText.length,
      decorations: [{ start: 0, end: 1, underline: true }],
    }));

    const result = await toDraftEvents($.prompt).edit(toEditInput(text));

    expect(result).toEqual({
      text,
      cursor: text.length,
      decorations: [
        { start: 0, end: 1, underline: true },
        { start: 0, end: 3, color: "#000001", bold: true },
        {
          start: 5,
          end: 8,
          color: "#000002",
          backgroundColor: "#111111",
        },
        { start: 5, end: 6, dimColor: true },
        { start: 7, end: 8, dimColor: true },
        { start: 9, end: 14, bold: true },
        { start: 9, end: 11, dimColor: true },
        { start: 12, end: 14, dimColor: true },
        {
          start: 16,
          end: 26,
          color: "#000003",
          backgroundColor: "#111111",
        },
        { start: 16, end: 19, dimColor: true },
        { start: 19, end: 26, color: "#000007" },
        {
          start: 27,
          end: 32,
          color: "#000003",
          backgroundColor: "#111111",
        },
        { start: 27, end: 30, color: "#000005", italic: true },
        { start: 30, end: 32, color: "#AAAAAA" },
        {
          start: 33,
          end: 36,
          color: "#000003",
          backgroundColor: "#111111",
        },
        { start: 33, end: 36, dimColor: true },
      ],
    });
    expect(paints).toEqual([]);
  });

  test("[positive] `/`で始まる下書きを編集すると装飾を追加しない", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.edit", (_$, e) => ({
      text: e.inputText,
      cursor: e.inputText.length,
    }));

    const result = await toDraftEvents($.prompt).edit(toEditInput("/a **b**"));

    expect(result).toEqual({ text: "/a **b**", cursor: 8, decorations: [] });
  });

  test("[positive] シェルモードのヒント行を描画した後に下書きを編集すると装飾を追加しない", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.edit", (_$, e) => ({
      text: e.inputText,
      cursor: e.inputText.length,
    }));
    const hint = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "PromptHint",
      requestId: "hint",
      props: { isDraft: false, isWorking: false, hint: "", isShellMode: true },
    });
    await hint.drawn();

    const result = await toDraftEvents($.prompt).edit(toEditInput("**a**"));

    expect(result).toEqual({ text: "**a**", cursor: 5, decorations: [] });
    await hint.unmount();
  });

  test("[positive] シェルモードではないヒント行を描画し直した後に下書きを編集すると装飾を返す", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.edit", (_$, e) => ({
      text: e.inputText,
      cursor: e.inputText.length,
    }));
    const shellHint = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "PromptHint",
      requestId: "shell-hint",
      props: { isDraft: false, isWorking: false, hint: "", isShellMode: true },
    });
    await shellHint.drawn();
    await shellHint.unmount();
    const hint = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "PromptHint",
      requestId: "hint",
      props: { isDraft: false, isWorking: false, hint: "" },
    });
    await hint.drawn();

    const result = await toDraftEvents($.prompt).edit(toEditInput("**a**"));

    expect(result).toEqual({
      text: "**a**",
      cursor: 5,
      decorations: [
        { start: 0, end: 5, bold: true },
        { start: 0, end: 2, dimColor: true },
        { start: 3, end: 5, dimColor: true },
      ],
    });
    await hint.unmount();
  });

  test("[positive] 解析が上限の時間までに終わらない長さの下書きを編集すると装飾を追加しない", async ($, on) => {
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.edit", (_$, e) => ({
      text: e.inputText,
      cursor: e.inputText.length,
    }));

    const result = await toDraftEvents($.prompt).edit(toEditInput(LONG_DRAFT));

    expect(result).toEqual({
      text: LONG_DRAFT,
      cursor: LONG_DRAFT.length,
      decorations: [],
    });
  });
});

describe("prompt.change", () => {
  test("[positive] 履歴から下書きを呼び出すと入力欄から読み取った下書きにテーマの配色の装飾を付ける", async ($, on) => {
    const paints: PromptPaintArgs[] = [];
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.read", () => ({ value: { text: "`b`", cursor: 3 } }));
    on("prompt.paint", (_$, e) => {
      paints.push(e);

      return { value: { isPainted: true, text: "`b`", cursor: 3 } };
    });
    on("prompt.change", (_$, e) => ({ text: e.text }));

    const result = await toDraftEvents($.prompt).change({
      text: "**a**",
      cursor: 5,
      origin: { kind: "history" },
    });

    expect(result).toEqual({ text: "**a**" });
    expect(paints).toEqual([{
      text: "`b`",
      decorations: [
        {
          start: 0,
          end: 3,
          color: "#000002",
          backgroundColor: "#111111",
        },
        { start: 0, end: 1, dimColor: true },
        { start: 2, end: 3, dimColor: true },
      ],
    }]);
  });

  test("[positive] 履歴から呼び出した下書きを装飾した後に2回編集すると入力欄に付けた装飾を1回だけ消去する", async ($, on) => {
    const paints: PromptPaintArgs[] = [];
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.read", () => ({ value: { text: "a", cursor: 1 } }));
    on("prompt.paint", (_$, e) => {
      paints.push(e);

      return { value: { isPainted: true, text: "a", cursor: 1 } };
    });
    on("prompt.change", (_$, e) => ({ text: e.text }));
    on("prompt.edit", (_$, e) => ({
      text: e.inputText,
      cursor: e.inputText.length,
    }));
    await toDraftEvents($.prompt).change({
      text: "a",
      cursor: 1,
      origin: { kind: "history" },
    });

    await toDraftEvents($.prompt).edit(toEditInput("ab"));
    await toDraftEvents($.prompt).edit(toEditInput("abc"));

    expect(paints).toEqual([
      { text: "a", decorations: [] },
      { decorations: [] },
    ]);
  });

  test("[positive] 入力欄が装飾を受け付けなかった後に編集すると入力欄の装飾を消去しない", async ($, on) => {
    const paints: PromptPaintArgs[] = [];
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.read", () => ({ value: { text: "a", cursor: 1 } }));
    on("prompt.paint", (_$, e) => {
      paints.push(e);

      return { value: { isPainted: false, text: "", cursor: 0 } };
    });
    on("prompt.change", (_$, e) => ({ text: e.text }));
    on("prompt.edit", (_$, e) => ({
      text: e.inputText,
      cursor: e.inputText.length,
    }));
    await toDraftEvents($.prompt).change({
      text: "a",
      cursor: 1,
      origin: { kind: "history" },
    });

    await toDraftEvents($.prompt).edit(toEditInput("ab"));

    expect(paints).toEqual([{ text: "a", decorations: [] }]);
  });

  test("[positive] 解析が上限の時間までに終わらない長さの下書きを履歴から呼び出すと入力欄に空の装飾を付ける", async ($, on) => {
    const paints: PromptPaintArgs[] = [];
    on("config.list", () => ({ value: toConfigRows("dark") }));
    on("fs.read", { path: THEME_PATH }, () => ({ value: THEME }));
    on("prompt.read", () => ({ value: { text: LONG_DRAFT, cursor: 0 } }));
    on("prompt.paint", (_$, e) => {
      paints.push(e);

      return { value: { isPainted: true, text: LONG_DRAFT, cursor: 0 } };
    });
    on("prompt.change", (_$, e) => ({ text: e.text }));

    await toDraftEvents($.prompt).change({
      text: LONG_DRAFT,
      cursor: 0,
      origin: { kind: "history" },
    });

    expect(paints).toEqual([{ text: LONG_DRAFT, decorations: [] }]);
  });
});
