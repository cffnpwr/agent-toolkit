import {
  afterEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";

import type { EngineInterface } from "claude-code";

import type { ColorScheme } from "./colorScheme.ts";

import {
  createTerminalReader,
  queryTerminalColorScheme,
} from "./terminalColorScheme.ts";

const LIGHT_REPLY = "\u001B]11;rgb:eeee/eeee/eeee\u001B\\\u001B[?62;22c";
const REPLY_ID = "00000000-0000-4000-8000-000000000000";
const REPLY_PATH = `/scratchpad/more-highlights-terminal-reply-${REPLY_ID}`;
const RUN_CALL: RunCall = [
  ["sh", "/root/terminalColorScheme.sh", REPLY_PATH],
  { terminal: true, timeoutMs: 5000 },
];

type RunCall = [
  argv: readonly string[],
  init: { terminal: true; timeoutMs: number; },
];

type FileCall = [operation: "read" | "remove", path: string];

type QueryCase = {
  title: string;
  sessionInfo: { scratchpadDir?: string; };
  exitCode: number;
  colorScheme: ColorScheme | undefined;
  runCalls: RunCall[];
  fileCalls: FileCall[];
};

afterEach(() => {
  mock.restore();
});

describe("queryTerminalColorScheme", () => {
  test.each<QueryCase>([
    {
      title: "スクリプトが成功し応答が明るい色のとき応答のファイルを読み取ってから削除し明るい配色になる",
      sessionInfo: { scratchpadDir: "/scratchpad" },
      exitCode: 0,
      colorScheme: "light",
      runCalls: [RUN_CALL],
      fileCalls: [["read", REPLY_PATH], ["remove", REPLY_PATH]],
    },
    {
      title: "スクリプトが失敗したとき応答のファイルを読み取らず配色なしになる",
      sessionInfo: { scratchpadDir: "/scratchpad" },
      exitCode: 1,
      colorScheme: undefined,
      runCalls: [RUN_CALL],
      fileCalls: [],
    },
    {
      title: "セッションに一時ディレクトリが無いときスクリプトを実行せず配色なしになる",
      sessionInfo: {},
      exitCode: 0,
      colorScheme: undefined,
      runCalls: [],
      fileCalls: [],
    },
  ])("[positive] $title", async ({
    sessionInfo,
    exitCode,
    colorScheme,
    runCalls,
    fileCalls,
  }) => {
    spyOn(globalThis.crypto, "randomUUID").mockReturnValue(REPLY_ID);
    const run = mock((..._call: RunCall) => Promise.resolve({ exitCode }));
    const accessFile = mock((..._call: FileCall) => {});

    const $ = {
      fs: {
        read: (path: string) => {
          accessFile("read", path);

          return Promise.resolve(LIGHT_REPLY);
        },
        remove: (path: string) => {
          accessFile("remove", path);

          return Promise.resolve();
        },
      },
      plugin: { root: "/root" },
      process: { run },
      session: { info: () => Promise.resolve(sessionInfo) },
    };

    // 使用するメソッドだけを差し替えた`$`を渡すため、`EngineInterface`へ型を変換
    const result = await queryTerminalColorScheme(
      $ as unknown as EngineInterface,
    );

    expect(result).toBe(colorScheme);
    expect(run.mock.calls).toEqual(runCalls);
    expect(accessFile.mock.calls).toEqual(fileCalls);
  });
});

describe("createTerminalReader", () => {
  test("[positive] 問い合わせの前に読み取ると配色なしになる", async () => {
    const reader = createTerminalReader();

    const result = await reader.read();

    expect(result).toBeUndefined();
  });

  test("[positive] 問い合わせの結果が前回と異なると変化ありを返し結果の配色を読み取れる", async () => {
    const reader = createTerminalReader();

    const isChanged = await reader.refresh(() => Promise.resolve("light"));
    const colorScheme = await reader.read();

    expect(isChanged).toBe(true);
    expect(colorScheme).toBe("light");
  });

  test("[positive] 問い合わせの結果が前回と同じとき変化なしを返す", async () => {
    const reader = createTerminalReader();
    await reader.refresh(() => Promise.resolve("light"));

    const isChanged = await reader.refresh(() => Promise.resolve("light"));
    const colorScheme = await reader.read();

    expect(isChanged).toBe(false);
    expect(colorScheme).toBe("light");
  });

  test("[positive] 問い合わせの結果が出る前に読み取ると結果の配色を読み取れる", async () => {
    const reader = createTerminalReader();
    const { promise, resolve } = Promise.withResolvers<ColorScheme>();
    const refreshed = reader.refresh(() => promise);

    const colorScheme = reader.read();
    resolve("light");

    expect(await refreshed).toBe(true);
    expect(await colorScheme).toBe("light");
  });

  test("[positive] 端末が応答しなかった後は前回の配色のまま再び問い合わせない", async () => {
    const reader = createTerminalReader();
    await reader.refresh(() => Promise.resolve("light"));
    const queryTerminal = mock((): Promise<ColorScheme | undefined> => {
      return Promise.resolve(queryTerminal.mock.calls.length > 1
        ? "dark"
        : undefined);
    });

    const isChangedBySilence = await reader.refresh(queryTerminal);
    const isChangedByRetry = await reader.refresh(queryTerminal);
    const colorScheme = await reader.read();

    expect(isChangedBySilence).toBe(false);
    expect(isChangedByRetry).toBe(false);
    expect(colorScheme).toBe("light");
    expect(queryTerminal.mock.calls).toEqual([[]]);
  });

  test("[positive] 問い合わせが拒否された後は前回の配色のまま次の問い合わせを行なう", async () => {
    const reader = createTerminalReader();
    await reader.refresh(() => Promise.resolve("light"));
    const queryTerminal = mock((): Promise<ColorScheme | undefined> => {
      return queryTerminal.mock.calls.length > 1
        ? Promise.resolve("dark")
        : Promise.reject(new Error("the terminal is held"));
    });

    const isChangedByRefusal = await reader.refresh(queryTerminal);
    const refusedColorScheme = await reader.read();
    const isChangedByRetry = await reader.refresh(queryTerminal);
    const colorScheme = await reader.read();

    expect(isChangedByRefusal).toBe(false);
    expect(refusedColorScheme).toBe("light");
    expect(isChangedByRetry).toBe(true);
    expect(colorScheme).toBe("dark");
    expect(queryTerminal.mock.calls).toEqual([[], []]);
  });
});
