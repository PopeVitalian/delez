#!/usr/bin/env python3
"""pre_tool hook "guard" (strict): blokira nevarne ukaze in pisanje v
zaščitene datoteke. Seznam je dokumentiran v AGENTS.md (razdelek
"Zaščitene datoteke in nevarni ukazi").

Na stdin prejme JSON payload hooka. Odločitev sporoči z exit 0 in
{"decision": "deny", "reason": ...} na stdout. Ob interni napaki
izstopi z 0 brez odločitve (fail-open), da hook ne blokira vsega.
"""
import json
import re
import sys

NEVARNI_UKAZI = [
    (r"\brm\s+[^;|&]*-[a-zA-Z]*r[a-zA-Z]*f", "rm -rf (rekurzivno brisanje)"),
    (r"\brm\s+[^;|&]*-[a-zA-Z]*f[a-zA-Z]*r", "rm -fr (rekurzivno brisanje)"),
    (r"\bgit\s+push\b[^;|&]*(--force|\s-f\b)", "git push --force"),
    (r"\bgit\s+reset\s+--hard", "git reset --hard"),
    (r"\bgit\s+clean\s+-[a-zA-Z]*f[a-zA-Z]*d", "git clean -fd"),
    (r"\bdotnet\s+ef\s+database\s+drop", "dotnet ef database drop"),
    (r"\bdocker\s+(compose\s+down|system\s+prune)\b[^;|&]*-[a-zA-Z]*v", "docker ... -v (brisanje podatkov)"),
    (r"\bmkfs\b", "mkfs"),
    (r"\bdd\b[^;|&]*of=/dev/", "dd na /dev"),
    (r"\b(cat|less|more|head|tail|nl|cp|mv|scp)\b[^;|&]*\.env(\s|\.|$)", "dostop do .env prek shella"),
    (r">\s*/dev/sd[a-z]", "pisanje na disk"),
]

ZASCITENE_DATOTEKE = [
    (r"(^|/)backend/Data/Migrations/", "migracije (samo prek dotnet ef migrations add)"),
    (r"(^|/)\.github/workflows/", "CI cevovod"),
    (r"(^|/)\.env(\.|$)", ".env datoteka"),
    (r"(^|/)secrets\.json$", "secrets.json"),
    (r"\.(pem|key)$", "zasebni ključ"),
    (r"(^|/)id_(rsa|ed25519)", "SSH ključ"),
    (r"(^|/)docker-compose\.yml$", "docker-compose.yml"),
    (r"(^|/)backend/appsettings[^/]*\.json$", "appsettings (konfiguracija okolja)"),
    (r"\.csproj$", "projektna datoteka (.csproj)"),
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
        for vzorec, opis in NEVARNI_UKAZI:
            if re.search(vzorec, cmd):
                deny(
                    f"Nevaren ukaz ({opis}) je blokiran (hook guard, glej AGENTS.md). "
                    "Če ga res potrebuješ, ga poženi ročno izven agenta."
                )
    elif tool.endswith("edit") or tool.endswith("write_file"):
        path = tool_input.get("file_path", "")
        if path.endswith(".env.example"):
            return
        for vzorec, kaj in ZASCITENE_DATOTEKE:
            if re.search(vzorec, path):
                deny(
                    f"{path}: spreminjanje ({kaj}) je dovoljeno samo z izrecno "
                    "potrditvijo uporabnika (glej AGENTS.md)."
                )


try:
    main()
except Exception:
    # fail-open: hook ne sme blokirati vseh klicev zaradi interne napake
    pass
