import { describe, expect, test } from "claude-code/testing";

const PLUGIN_NAME = "more-highlights";

describe("register", () => {
  test("[positive] 返信ブロックを描画するとエンジンの描画がそのまま表示される", async ($, on) => {
    on("ui.render", ($, e) => {
      const { Text } = $.ui.resolve(e);

      return <Text>engine</Text>;
    });

    const ui = await $.ui.mount({
      plugin: PLUGIN_NAME,
      surface: "terminal",
      component: "AssistantMessage",
      requestId: "message",
      props: { text: "**bold**", isFirstOfReply: true },
    });

    expect((await ui.find({ type: "Text" }))?.text).toBe("engine");
    await ui.unmount();
  });
});
