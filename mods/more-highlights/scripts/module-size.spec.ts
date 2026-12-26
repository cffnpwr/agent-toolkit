import { describe, expect, test } from "bun:test";

import { findSizeViolations } from "./module-size.ts";

const LIMITS = { moduleBytes: 100, totalBytes: 250 };

describe("findSizeViolations", () => {
  test("[positive] 全モジュールが上限と同じサイズのとき違反を返さない", () => {
    const modules = [
      { fileName: "register.js", bytes: 100 },
      { fileName: "chunks/vendor.js", bytes: 100 },
      { fileName: "chunks/shared.js", bytes: 50 },
    ];

    const violations = findSizeViolations(modules, LIMITS);

    expect(violations).toEqual([]);
  });

  test("[negative] 1モジュールが上限を超えるときそのモジュールの違反を返す", () => {
    const modules = [
      { fileName: "register.js", bytes: 10 },
      { fileName: "chunks/vendor.js", bytes: 101 },
    ];

    const violations = findSizeViolations(modules, LIMITS);

    expect(violations).toEqual([
      { kind: "module", fileName: "chunks/vendor.js", bytes: 101, limitBytes: 100 },
    ]);
  });

  test("[negative] 合計が上限を超えるとき合計の違反を返す", () => {
    const modules = [
      { fileName: "register.js", bytes: 100 },
      { fileName: "chunks/vendor.js", bytes: 100 },
      { fileName: "chunks/shared.js", bytes: 51 },
    ];

    const violations = findSizeViolations(modules, LIMITS);

    expect(violations).toEqual([{ kind: "total", bytes: 251, limitBytes: 250 }]);
  });
});
