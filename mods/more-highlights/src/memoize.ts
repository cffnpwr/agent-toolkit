export const memoize = <Value extends NonNullable<unknown>>(
  compute: (key: string) => Value,
  limit: number,
): (key: string) => Value => {
  const entries = new Map<string, Value>();

  return (key) => {
    const value = entries.get(key) ?? compute(key);

    // `entries`の先頭を最も古く参照されたキーにするため、参照されたキーを末尾へ移動
    entries.delete(key);
    entries.set(key, value);

    const oldest = entries.keys().next();
    if (entries.size > limit && !oldest.done) {
      entries.delete(oldest.value);
    }

    return value;
  };
};
