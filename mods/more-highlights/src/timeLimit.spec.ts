import { describe, expect, test } from "bun:test";

import { hasReachedTimeLimit } from "./timeLimit.ts";

describe("hasReachedTimeLimit", () => {
  test("[positive] 使用した時間が上限より1ミリ秒短いとき上限に達していないと判定する", () => {
    const budget = { ms: 10_000, remainingMs: 9951 };

    const result = hasReachedTimeLimit(budget, 50);

    expect(result).toBe(false);
  });

  test("[positive] 使用した時間が上限と同じとき上限に達したと判定する", () => {
    const budget = { ms: 10_000, remainingMs: 9950 };

    const result = hasReachedTimeLimit(budget, 50);

    expect(result).toBe(true);
  });

  test("[positive] 時間を計測しないフックのとき上限に達していないと判定する", () => {
    const budget = { ms: 0, remainingMs: Infinity };

    const result = hasReachedTimeLimit(budget, 50);

    expect(result).toBe(false);
  });
});
