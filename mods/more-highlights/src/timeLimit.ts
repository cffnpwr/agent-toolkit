type HookBudget = {
  ms: number;
  remainingMs: number;
};

export const hasReachedTimeLimit = (
  { ms, remainingMs }: HookBudget,
  limit: number,
): boolean => {
  return ms - remainingMs >= limit;
};
