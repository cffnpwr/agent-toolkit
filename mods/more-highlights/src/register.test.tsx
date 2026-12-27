import { describe, expect, test } from "claude-code/testing";

const PLUGIN_NAME = "more-highlights";
const MAX_DRAWN_CHARACTERS = 100_000;
const PREFIX_LENGTH = 2;
const SUMMARY_MARK_LENGTH = 10;

describe("AssistantMessage", () => {
  test("[positive] 端末で返信の最初のブロックを描画すると先頭の記号と入れ子の書体で描画する", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "# a **b *c*** ~d~", isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row" },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        {
          type: "Text",
          children: [
            {
              type: "Text",
              props: { weight: "bold" },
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
              ],
            },
          ],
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

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "a", isFirstOfReply: false, isSummary: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row" },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["  "] }],
        },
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
      part: { plugin: PLUGIN_NAME },
    });
    await ui.unmount();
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

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text, isFirstOfReply: true },
    });

    expect(await ui.drawn()).toEqual({
      type: "Box",
      props: { flexDirection: "row" },
      children: [
        {
          type: "Box",
          props: { flexShrink: 0 },
          children: [{ type: "Text", children: ["⏺ "] }],
        },
        { type: "Text", children: [text] },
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
});
