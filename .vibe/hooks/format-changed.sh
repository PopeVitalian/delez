#!/bin/sh
# post_tool hook "format-changed": after a source file is edited, run the
# formatter/linter only on that file.
#   frontend/src/**/*.js, *.vue -> eslint --fix
#   backend/**/*.cs             -> dotnet format backend --include <file>
#   backend.tests/**/*.cs       -> dotnet format backend.tests --include <file>
# Reads the JSON hook payload on stdin and takes tool_input.file_path from it.
# Emits a structured JSON with additional_context when the formatter changed
# something or reported errors, so the agent immediately sees the lint output.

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
            '{hook_specific_output:{additional_context:("[format-changed] eslint " + $f + ":\n" + $o)}}'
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
            '{hook_specific_output:{additional_context:("[format-changed] dotnet format " + $f + ":\n" + $o)}}'
        fi
        ;;
    esac
    ;;
esac

exit 0
