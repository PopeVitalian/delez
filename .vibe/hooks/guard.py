#!/usr/bin/env python3
"""pre_tool hook "guard" (strict): blocks dangerous commands and writes to
protected files. The lists are documented in AGENTS.md ("Protected files
and dangerous commands").

Reads the JSON hook payload on stdin. Reports its decision with exit code 0
and {"decision": "deny", "reason": ...} on stdout. On an internal error it
exits 0 without a decision (fail-open), so the hook never blocks everything.
"""
import json
import re
import sys

DANGEROUS_COMMANDS = [
    (r"\brm\s+[^;|&]*-[a-zA-Z]*r[a-zA-Z]*f", "rm -rf (recursive delete)"),
    (r"\brm\s+[^;|&]*-[a-zA-Z]*f[a-zA-Z]*r", "rm -fr (recursive delete)"),
    (r"\bgit\s+push\b[^;|&]*(--force|\s-f\b)", "git push --force"),
    (r"\bgit\s+reset\s+--hard", "git reset --hard"),
    (r"\bgit\s+clean\s+-[a-zA-Z]*f[a-zA-Z]*d", "git clean -fd"),
    (r"\bdotnet\s+ef\s+database\s+drop", "dotnet ef database drop"),
    (r"\bdocker\s+(compose\s+down|system\s+prune)\b[^;|&]*-[a-zA-Z]*v", "docker ... -v (deletes data)"),
    (r"\bmkfs\b", "mkfs"),
    (r"\bdd\b[^;|&]*of=/dev/", "dd onto /dev"),
    (r"\b(cat|less|more|head|tail|nl|cp|mv|scp)\b[^;|&]*\.env(\s|\.|$)", "accessing .env through the shell"),
    (r">\s*/dev/sd[a-z]", "writing to a disk"),
]

PROTECTED_FILES = [
    (r"(^|/)backend/Data/Migrations/", "migrations (only via dotnet ef migrations add)"),
    (r"(^|/)\.github/workflows/", "CI pipeline"),
    (r"(^|/)\.env(\.|$)", ".env file"),
    (r"(^|/)secrets\.json$", "secrets.json"),
    (r"\.(pem|key)$", "private key"),
    (r"(^|/)id_(rsa|ed25519)", "SSH key"),
    (r"(^|/)docker-compose\.yml$", "docker-compose.yml"),
    (r"(^|/)backend/appsettings[^/]*\.json$", "appsettings (environment config)"),
    (r"\.csproj$", "project file (.csproj)"),
]


def deny(reason: str) -> None:
    print(json.dumps({"decision": "deny", "reason": reason}))
    sys.exit(0)


def main() -> None:
    payload = json.load(sys.stdin)
    tool = payload.get("tool_name", "")
    tool_input = payload.get("tool_input") or {}

    if tool.endswith("bash") or tool.endswith("process_start"):
        cmd = tool_input.get("command", "")
        for pattern, what in DANGEROUS_COMMANDS:
            if re.search(pattern, cmd):
                deny(
                    f"Dangerous command ({what}) is blocked (guard hook, see AGENTS.md). "
                    "If you really need it, run it manually outside the agent."
                )
    elif tool.endswith("edit") or tool.endswith("write_file"):
        path = tool_input.get("file_path", "")
        if path.endswith(".env.example"):
            return
        for pattern, what in PROTECTED_FILES:
            if re.search(pattern, path):
                deny(
                    f"{path}: modifying {what} requires explicit user confirmation "
                    "(see AGENTS.md)."
                )


try:
    main()
except Exception:
    # fail-open: the hook must not block every call because of an internal error
    pass
