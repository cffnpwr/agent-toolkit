import { object, parse, string } from "valibot";

import type { ColorScheme } from "./colorScheme.ts";

const RGB_REPLY_PATTERN = /\]11;rgba?:(?<red>[\da-f]{1,4})\/(?<green>[\da-f]{1,4})\/(?<blue>[\da-f]{1,4})(?![\da-f])/iu;
const HEX_REPLY_PATTERN = /\]11;#(?<red>[\da-f]{2})(?<green>[\da-f]{2})(?<blue>[\da-f]{2})(?![\da-f])/iu;
const RADIX = 16;
const RED_WEIGHT = 0.2126;
const GREEN_WEIGHT = 0.7152;
const BLUE_WEIGHT = 0.0722;
const LIGHT_LUMA_THRESHOLD = 0.5;
const ChannelDigitsSchema = object({
  red: string(),
  green: string(),
  blue: string(),
});

const toLevel = (digits: string): number => {
  return Number.parseInt(digits, RADIX) / ((RADIX ** digits.length) - 1);
};

export const toTerminalColorScheme = (
  reply: string,
): ColorScheme | undefined => {
  const match = RGB_REPLY_PATTERN.exec(reply) ?? HEX_REPLY_PATTERN.exec(reply);
  if (match === null) {
    return undefined;
  }

  const { red, green, blue } = parse(ChannelDigitsSchema, match.groups);
  const luma = (RED_WEIGHT * toLevel(red))
    + (GREEN_WEIGHT * toLevel(green))
    + (BLUE_WEIGHT * toLevel(blue));

  return luma > LIGHT_LUMA_THRESHOLD ? "light" : "dark";
};
