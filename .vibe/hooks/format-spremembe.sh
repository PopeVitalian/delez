#!/bin/sh
# post_tool hook "format-spremembe": po urejanju izvorne datoteke požene
# formatter/linter samo na tej datoteki.
#   frontend/src/**/*.js, *.vue -> eslint --fix
#   backend/**/*.cs             -> dotnet format backend --include <datoteka>
#   backend.tests/**/*.cs       -> dotnet format backend.tests --include <datoteka>
# Na stdin prejme JSON payload hooka; ime datoteke prebere iz tool_input.file_path.
# Vrne strukturiran JSON z additional_context, če je formatter kaj popravil
# ali če je poročil napake (tako agent takoj vidi izhod lint/format).

payload=$(cat)
file=$(printf '%s' "$payload" | jq -r '.tool_input.file_path // empty')
[ -n "$file" ] || exit 0

case "$file" in
  frontend/src/*)
    case "$file" in
      *.js|*.vue)
        rel=${file#frontend/}
        out=$(cd frontend && npx eslint --fix "$rel" 2>&1)
        rc=$?
        if [ "$rc" -ne 0 ] || [ -n "$out" ]; then
          jq -n --arg f "$file" --arg o "$out" \
            '{hook_specific_output:{additional_context:("[format-spremembe] eslint " + $f + ":\n" + $o)}}'
        fi
        ;;
    esac
    ;;
  backend/*|backend.tests/*)
    case "$file" in
      *.cs)
        export DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1
        command -v dotnet >/dev/null 2>&1 || PATH="$HOME/.dotnet:$PATH"
        proj=backend
        case "$file" in backend.tests/*) proj=backend.tests ;; esac
        out=$(dotnet format "$proj" --include "$file" 2>&1)
        rc=$?
        if [ "$rc" -ne 0 ] || [ -n "$out" ]; then
          jq -n --arg f "$file" --arg o "$out" \
            '{hook_specific_output:{additional_context:("[format-spremembe] dotnet format " + $f + ":\n" + $o)}}'
        fi
        ;;
    esac
    ;;
esac

exit 0
