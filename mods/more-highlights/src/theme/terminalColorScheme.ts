import type { EngineInterface } from "claude-code";

import type { ColorScheme } from "./colorScheme.ts";

import { toTerminalColorScheme } from "./terminalReply.ts";

const SCRIPT_FILE_NAME = "terminalColorScheme.sh";
const SCRIPT_TIME_LIMIT = 5000;
const REPLY_FILE_PREFIX = "more-highlights-terminal-reply-";

type QueryTerminal = () => Promise<ColorScheme | undefined>;

export type TerminalReader = {
  read: () => Promise<ColorScheme | undefined>;
  refresh: (query: QueryTerminal) => Promise<boolean>;
};

export const queryTerminalColorScheme = async (
  $: EngineInterface,
): Promise<ColorScheme | undefined> => {
  const { scratchpadDir } = await $.session.info();
  if (scratchpadDir === undefined) {
    return undefined;
  }

  // 複数の問い合わせが同じファイルを読み書きしないように、問い合わせごとに別のファイルを使用
  const replyFileName = `${REPLY_FILE_PREFIX}${globalThis.crypto.randomUUID()}`;
  const replyPath = `${scratchpadDir}/${replyFileName}`;
  const { exitCode } = await $.process.run(
    ["sh", `${$.plugin.root}/${SCRIPT_FILE_NAME}`, replyPath],
    { terminal: true, timeoutMs: SCRIPT_TIME_LIMIT },
  );
  if (exitCode !== 0) {
    return undefined;
  }

  const reply = await $.fs.read(replyPath);
  await $.fs.remove(replyPath);

  return toTerminalColorScheme(reply);
};

export const createTerminalReader = (): TerminalReader => {
  let colorScheme: Promise<ColorScheme | undefined> = Promise.resolve(
    undefined,
  );
  let isSilent = false;

  const query = async (
    queryTerminal: QueryTerminal,
    lastColorScheme: ColorScheme | undefined,
  ): Promise<ColorScheme | undefined> => {
    if (isSilent) {
      return lastColorScheme;
    }

    try {
      const queriedColorScheme = await queryTerminal();
      // 背景色を取得できない端末への問い合わせは描画と入力を停止させるだけのため、以降は問い合わせない
      isSilent = queriedColorScheme === undefined;

      return queriedColorScheme ?? lastColorScheme;
    } catch {
      // 端末を子プロセスへ渡せない間はClaude Codeが実行を拒否するため、前回の結果を使用
      return lastColorScheme;
    }
  };

  return {
    read: () => colorScheme,
    refresh: async (queryTerminal) => {
      const lastColorScheme = colorScheme;
      const queriedColorScheme = lastColorScheme.then((last) => {
        return query(queryTerminal, last);
      });
      // 問い合わせの結果が出るまで描画を待たせるため、結果が出る前に`colorScheme`を置き換え
      colorScheme = queriedColorScheme;

      return (await queriedColorScheme) !== (await lastColorScheme);
    },
  };
};
