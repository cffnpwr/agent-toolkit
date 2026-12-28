import type { ConfigRow } from "claude-code";

import { describe, expect, test } from "claude-code/testing";

const PLUGIN_NAME = "more-highlights";
const MAX_DRAWN_CHARACTERS = 100_000;
const PREFIX_LENGTH = 2;
const SUMMARY_MARK_LENGTH = 10;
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
});
