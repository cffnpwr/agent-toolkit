import { describe, expect, mock, test } from "bun:test";

import { memoize } from "./memoize.ts";

describe("memoize", () => {
  test("[positive] 同じキーで2回呼び出すと渡した関数を1回だけ呼び出す", () => {
    const compute = mock((key: string) => key.toUpperCase());
    const computeOnce = memoize(compute, 2);

    const firstValue = computeOnce("a");
    const secondValue = computeOnce("a");

    expect(firstValue).toBe("A");
    expect(secondValue).toBe("A");
    expect(compute.mock.calls).toEqual([["a"]]);
  });

  test("[positive] 上限を超えると最も古く参照されたキーだけ渡した関数を再び呼び出す", () => {
    const compute = mock((key: string) => key.toUpperCase());
    const computeOnce = memoize(compute, 2);

    computeOnce("a");
    computeOnce("b");
    computeOnce("a");
    computeOnce("c");
    computeOnce("a");
    computeOnce("b");

    expect(compute.mock.calls).toEqual([["a"], ["b"], ["c"], ["b"]]);
  });
});
