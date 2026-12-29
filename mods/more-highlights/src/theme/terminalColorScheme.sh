#!/bin/sh
set -u

ESCAPE=$(printf '\033')
readonly ESCAPE
# 背景色に応答しない端末でも応答の待機を終了できるように、Primary DAの問い合わせを続けて送信
readonly QUERY="${ESCAPE}]11;?${ESCAPE}\\${ESCAPE}[c"
readonly PRIMARY_DA_REPLY_PREFIX="${ESCAPE}[?"
readonly REPLY_TIME_LIMIT_DECISECONDS=10
readonly FAILURE_EXIT_CODE=1

reply_path=$1

exec 3<>/dev/tty || exit "$FAILURE_EXIT_CODE"
terminal_mode=$(stty -g <&3) || exit "$FAILURE_EXIT_CODE"
# 端末の設定を復元する際の警告が画面に表示されないように標準エラー出力を破棄
trap 'stty "$terminal_mode" <&3 2>/dev/null' EXIT
# シグナルを受けた場合もEXITのtrapで端末の設定を復元できるように`exit`による終了へ変換
trap 'exit "$FAILURE_EXIT_CODE"' HUP INT TERM
# 応答が画面に表示されないように問い合わせの前にエコーを無効化
stty -echo -icanon min 0 time "$REPLY_TIME_LIMIT_DECISECONDS" <&3
printf '%s' "$QUERY" >&3

reply=
# 制限時間まで応答のない`dd`の読み取りは空の結果になるため、空の結果で待機を終了
while chunk=$(dd count=1 <&3 2>/dev/null) && [ -n "$chunk" ]; do
  reply=$reply$chunk
  case $reply in
  *"$PRIMARY_DA_REPLY_PREFIX"*c) break ;;
  esac
done

printf '%s' "$reply" >"$reply_path"
