#!/bin/sh
# post_tool hook "format-changed": after an edit, format only the changed file
# (frontend/src -> eslint --fix, backend|backend.tests -> dotnet format --include).
# Reads the hook JSON payload on stdin (tool_input.file_path); emits
# additional_context when the formatter changed something or failed.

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
