#!/usr/bin/env python3
"""MY-ECC: Infogen's security scan for packages, code, secrets and risky settings. Standard library only.

  python3 scan.py <project>                      every High finding blocks
  python3 scan.py <project> --base <old copy>    only High findings that are new since the old copy block

Exit codes: 0 nothing blocking, 1 blocking findings, 2 a check could not run (never reported as a pass).
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHECKS = {"packages": "Vulnerable packages", "code": "Code mistakes", "secrets": "Leaked keys", "settings": "Risky settings"}
SEMGREP_PACKS = ("p/javascript", "p/typescript", "p/python", "p/owasp-top-ten")
SEVERITY = {"critical": "high", "high": "high", "moderate": "medium", "low": "low", "info": "low",
            "ERROR": "high", "CRITICAL": "high", "HIGH": "high", "WARNING": "medium", "MEDIUM": "medium", "INFO": "low", "LOW": "low"}
MAX_BYTES, MAX_ROWS = 1_000_000, 50
HIDDEN = "Details are not shown because this repository is public. Run the scanner locally to see them."


class ScanError(Exception):
    """A check could not run."""


@dataclass(frozen=True)
class Finding:
    check: str
    severity: str
    rule: str
    where: str
    title: str
    line: int = 0
    evidence: str = ""  # only hashed into the id, never printed

    @property
    def id(self) -> str:
        return hashlib.sha256("\0".join((self.check, self.rule, self.where, self.evidence)).encode()).hexdigest()[:12]


@dataclass(frozen=True)
class Config:
    exclude: tuple[str, ...] = ()
    ignore: dict[str, str] = field(default_factory=dict)

    def skips(self, path: str) -> bool:
        return any(path == e or path.startswith(e.rstrip("/") + "/") for e in self.exclude)


def load_config(path: Path, today: date) -> Config:
    if not path.is_file():
        return Config()
    raw = json.loads(path.read_text())
    ignore = {}
    for item in raw.get("ignore", []):
        if not item.get("reason", "").strip():
            raise ScanError(f"config.json: ignored finding {item.get('id')} needs a reason")
        if date.fromisoformat(item.get("until", "9999-12-31")) >= today:
            ignore[item["id"]] = item["reason"]
    return Config(tuple(raw.get("exclude", [])), ignore)


def run(cmd: list[str], cwd: Path, timeout: int = 600) -> subprocess.CompletedProcess:
    try:
        return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, errors="replace", timeout=timeout)
    except (OSError, subprocess.TimeoutExpired) as e:
        raise ScanError(f"{cmd[0]} did not run: {type(e).__name__}") from e


def tracked_files(root: Path, cfg: Config) -> list[str]:
    out = run(["git", "ls-files", "-z"], root)
    if out.returncode:
        raise ScanError("git could not list the files")
    return [p for p in out.stdout.split("\0") if p and not cfg.skips(p) and (root / p).is_file() and not (root / p).is_symlink()]


def read(root: Path, path: str) -> str:
    data = (root / path).read_bytes()
    return "" if len(data) > MAX_BYTES or b"\0" in data[:8000] else data.decode("utf-8", "replace")


# ---- packages
def check_packages(root: Path, files: list[str]) -> list[Finding]:
    found = {}
    for lock in (f for f in files if Path(f).name == "package-lock.json"):
        with tempfile.TemporaryDirectory() as tmp:  # a copy, so the project's own npm settings are not used
            for name in ("package-lock.json", "package.json"):
                if (root / lock).with_name(name).is_file():
                    shutil.copy((root / lock).with_name(name), tmp)
            out = run(["npm", "audit", "--json", "--package-lock-only", "--registry=https://registry.npmjs.org"], Path(tmp))
        try:
            vulnerabilities = json.loads(out.stdout)["vulnerabilities"]
        except (ValueError, KeyError) as e:
            raise ScanError(f"npm could not check {lock}") from e
        for vuln in vulnerabilities.values():
            for via in (v for v in vuln["via"] if isinstance(v, dict)):
                f = Finding("packages", SEVERITY.get(via["severity"], "medium"), str(via["source"]), lock,
                            f"{via['name']} {via.get('range', '')}: {via['title']}", evidence=via["name"])
                found[f.id] = f
    return list(found.values())


# ---- code
def check_code(root: Path, files: list[str], cfg: Config) -> list[Finding]:
    if not files:
        return []
    # One job: with more, semgrep runs out of time on slow files and drops findings without saying so.
    cmd = ["semgrep", "scan", "--metrics=off", "--disable-version-check", "--json", "--quiet", "--jobs=1", f"--config={HERE / 'rules.yml'}"]
    cmd += [f"--config={p}" for p in SEMGREP_PACKS] + [f"--exclude={e.strip('/')}" for e in cfg.exclude] + ["."]
    out = run(cmd, root)
    try:
        result = json.loads(out.stdout)
        results, problems = result["results"], result["errors"]
    except (ValueError, KeyError) as e:
        raise ScanError("semgrep gave no readable result") from e
    if out.returncode not in (0, 1):
        raise ScanError(f"semgrep stopped with code {out.returncode}")
    allowed, found = set(files), {}
    for r in results:
        path = r["path"].removeprefix("./")
        if path not in allowed:
            continue
        lines = read(root, path).splitlines()[r["start"]["line"] - 1:r["end"]["line"]]
        f = Finding("code", SEVERITY.get(r["extra"]["severity"], "medium"), r["check_id"].split(".")[-1], path,
                    r["extra"]["message"].strip().split("\n")[0], r["start"]["line"], " ".join(" ".join(lines).split()))
        found.setdefault(f.id, f)
    for path in {p.get("path", "").removeprefix("./") for p in problems} & allowed:
        f = Finding("code", "low", "not-fully-checked", path, "Semgrep could not read or finish all of this file, so mistakes in it may be missed.")
        found[f.id] = f
    return list(found.values())


# ---- secrets
SECRETS = {
    "private-key": r"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----\s*[A-Za-z0-9+/=\\]{20,}",
    "aws-key": r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b",
    "github-token": r"\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b",
    "stripe-key": r"\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b",
    "stripe-webhook": r"\bwhsec_[A-Za-z0-9]{30,}\b",
    "google-key": r"\bAIza[0-9A-Za-z_-]{35}\b",
    "slack-token": r"\bxox[abprs]-[0-9A-Za-z-]{20,}",
    "ai-key": r"\bsk-(?:ant-|proj-|or-v1-)[A-Za-z0-9_-]{24,}",
    "nvidia-key": r"\bnvapi-[A-Za-z0-9_-]{40,}",
    "supabase-secret": r"\b(?:sb_secret_[A-Za-z0-9_-]{20,}|sbp_[a-f0-9]{40})\b",
    "vercel-blob-token": r"\bvercel_blob_rw_[A-Za-z0-9]{12,}_[A-Za-z0-9]{20,}\b",
    "meta-token": r"\bEAA[A-Za-z0-9]{80,}\b",
    "database-password": r"\bpostgres(?:ql)?://[^\s:/@'\"`$<{]+:[^\s@'\"`$<{]{6,}@(?!localhost|127\.0\.0\.1|db[:/]|host[:/])[\w.-]+",
}
SECRET_RE = {k: re.compile(v) for k, v in SECRETS.items()}
JWT_RE = re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{20,})\.[A-Za-z0-9_-]{20,}")
FAKE_RE = re.compile(r"example|placeholder|your[-_]|x{6,}|0{10,}|\.\.\.|dummy|changeme", re.I)
ENV_RE = re.compile(r"(^|/)\.env(\.(?!example$|sample$|template$|dist$)[\w.-]+)?$")


def is_service_role(jwt_body: str) -> bool:
    try:
        return json.loads(base64.urlsafe_b64decode(jwt_body + "=" * (-len(jwt_body) % 4))).get("role") == "service_role"
    except (ValueError, AttributeError):
        return False


def find_secrets(text: str, where: str) -> list[Finding]:
    hits = [(rule, m) for rule, rx in SECRET_RE.items() for m in rx.finditer(text) if not FAKE_RE.search(m.group())]
    hits += [("supabase-service-key", m) for m in JWT_RE.finditer(text) if is_service_role(m.group(1))]
    return [Finding("secrets", "high", rule, where, f"A {rule.replace('-', ' ')} is in the code. Cancel it at the provider, then remove it.",
                    text.count("\n", 0, m.start()) + 1, hashlib.sha256(m.group().encode()).hexdigest()) for rule, m in hits]


def secrets_in_commits(root: Path, base_ref: str, cfg: Config) -> list[Finding]:
    """A key that was added and removed again is still in the history."""
    out = run(["git", "log", "-p", "--no-color", "--no-ext-diff", "--format=", f"{base_ref}..HEAD"], root)
    if out.returncode:
        raise ScanError("git could not read the commits")
    path, added = "", {}
    for line in out.stdout.splitlines():
        if line.startswith("+++ b/"):
            path = line[6:]
        elif line.startswith("+") and not cfg.skips(path):
            added.setdefault(path, []).append(line[1:])
    return [Finding(f.check, f.severity, f.rule, f"{p} (earlier commit)", f.title, 0, f.evidence)
            for p, lines in added.items() for f in find_secrets("\n".join(lines), p)]


def check_secrets(root: Path, files: list[str], base_ref: str, cfg: Config) -> list[Finding]:
    found = [Finding("secrets", "high", "env-file", f, "A settings file with real values is committed.") for f in files if ENV_RE.search(f)]
    found += [hit for f in files for hit in find_secrets(read(root, f), f)]
    if base_ref:
        seen = {f.evidence for f in found}
        found += [f for f in secrets_in_commits(root, base_ref, cfg) if f.evidence not in seen]
    return list({f.id: f for f in found}.values())


# ---- settings
PRIVATE_WORDS = r"receipts?|invoices?|documents?|passports?|statements?|contracts?|medical\w*|identit\w+"
PIPE_TO_SHELL = re.compile(r"(?:curl|wget)[^|;&\n]*\|\s*(?:sudo\s+)?(?:ba|z)?sh\b")
TABLE_RE = re.compile(r"create\s+table\s+(?:if\s+not\s+exists\s+)?(?:\"?public\"?\.)?\"?(\w+)\"?\s*\(", re.I)
RLS_RE = re.compile(r"alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(?:\"?public\"?\.)?\"?(\w+)\"?\s+enable\s+row\s+level\s+security", re.I)
AGENT_FILES = re.compile(r"(^|/)(\.claude/settings[\w.]*\.json|\.mcp\.json|\.cursor/mcp\.json|hooks\.json)$")
READ_SUFFIXES = (".json", ".ts", ".tsx", ".js", ".mjs", ".sql", ".yml", ".yaml", ".toml", "_headers", ".gitignore")


def settings_supabase(texts: dict[str, str]) -> list[Finding]:
    sql = {f: re.sub(r"--[^\n]*", "", t) for f, t in texts.items() if re.search(r"(^|/)supabase/migrations/.*\.sql$", f)}
    everything = "\n".join(sql.values())
    safe = {name.lower() for name in RLS_RE.findall(everything)}
    # A loop that switches protection on for a list of tables names them in quotes.
    for _, body in re.findall(r"\bdo\s+\$(\w*)\$(.*?)\$\1\$", everything, re.I | re.S):
        if re.search(r"enable\s+row\s+level\s+security", body, re.I):
            safe |= {w.lower() for w in re.findall(r"'(\w+)'", body)}
    return [Finding("settings", "high", "table-without-rls", f, f"Table {t} has no row level security, so anyone with the public key may read it.", evidence=t)
            for f, text in sql.items() for t in TABLE_RE.findall(text) if t.lower() not in safe]


def settings_storage(texts: dict[str, str]) -> list[Finding]:
    return [Finding("settings", "high", "private-files-in-public-store", f,
                    f"'{name}' files are saved in a public store. Anyone with the address can open them.", evidence=name)
            for f, t in texts.items() if f.endswith((".ts", ".tsx", ".js", ".mjs"))
            for m in re.finditer(r"vercelBlobStorage\(\{.*?collections:\s*\{([^}]*)\}", t, re.S)
            for name in re.findall(rf"\b({PRIVATE_WORDS})\b\s*:", m.group(1), re.I)]


def settings_headers(texts: dict[str, str]) -> list[Finding]:
    sites = [f for f in texts if re.fullmatch(r"(vercel\.json|next\.config\.\w+|netlify\.toml|_headers)", f)]
    if not sites:
        return []
    joined = "\n".join(t for f, t in texts.items() if f in sites or re.search(r"(^|/)(middleware|proxy)\.[jt]s$", f)).lower()
    wanted = {"Content-Security-Policy": ("content-security-policy",), "frame protection": ("frame-ancestors", "x-frame-options")}
    missing = [name for name, words in wanted.items() if not any(w in joined for w in words)]
    return [Finding("settings", "medium", "missing-headers", "site settings", f"The site does not set: {', '.join(missing)}.")] if missing else []


def settings_workflows(texts: dict[str, str]) -> list[Finding]:
    found = []
    for f, t in texts.items():
        if not (f.startswith(".github/workflows/") and f.endswith((".yml", ".yaml"))):
            continue
        if "pull_request_target" in t and "actions/checkout" in t:
            found.append(Finding("settings", "high", "workflow-runs-outside-code", f, "pull_request_target with a checkout can run a stranger's code with your secrets."))
        found += [Finding("settings", "medium", "action-not-pinned", f, f"{use} can change without notice. Pin it to a full commit id.", evidence=use)
                  for use in re.findall(r"uses:\s*([\w.-]+/[\w./-]+@\S+)", t) if not re.search(r"@[0-9a-f]{40}$", use)]
    return found


def settings_agents(texts: dict[str, str]) -> list[Finding]:
    found = []
    for f, t in texts.items():
        if not AGENT_FILES.search(f):
            continue
        if re.search(r"bypassPermissions|dangerously-skip-permissions", t):
            found.append(Finding("settings", "high", "agent-skips-approval", f, "The AI assistant is set to run without asking."))
        if PIPE_TO_SHELL.search(t):
            found.append(Finding("settings", "high", "agent-runs-download", f, "An AI assistant hook downloads and runs a script."))
    return found


def check_settings(root: Path, files: list[str]) -> list[Finding]:
    texts = {f: read(root, f) for f in files if f.endswith(READ_SUFFIXES)}
    found = [x for part in (settings_supabase, settings_storage, settings_headers, settings_workflows, settings_agents) for x in part(texts)]
    if "package.json" in files and not re.search(r"^\*{0,2}/?\.env", texts.get(".gitignore", ""), re.M):
        found.append(Finding("settings", "medium", "env-not-ignored", ".gitignore", ".env is not ignored, so keys could be committed by accident."))
    return found


# ---- result
def scan(root: Path, cfg: Config, base_ref: str = "") -> tuple[list[Finding], dict[str, str]]:
    files, found, errors = tracked_files(root, cfg), [], {}
    jobs = {"packages": lambda: check_packages(root, files), "code": lambda: check_code(root, files, cfg),
            "secrets": lambda: check_secrets(root, files, base_ref, cfg), "settings": lambda: check_settings(root, files)}
    for name, job in jobs.items():
        try:
            found += job()
        except ScanError as e:
            errors[name] = str(e)
    return found, errors


def clean(text: str, limit: int = 220) -> str:
    """Findings quote project files, so nothing in them may become a link, a mention or HTML."""
    text = " ".join(text.split())
    text = text if len(text) <= limit else text[: limit - 1] + "…"
    return re.sub(r"([\\`*_\[\]|~#])", r"\\\1", html.escape(text, quote=False)).replace("@", "@\u200b").replace("://", ":\u200b//")


def table(rows: list[Finding]) -> list[str]:
    order = {"high": 0, "medium": 1, "low": 2}
    rows = sorted(rows, key=lambda f: (order[f.severity], f.check, f.where))
    out = ["| Risk | Where | Problem | Id |", "|---|---|---|---|"]
    out += [f"| {f.severity.title()} | {clean(f.where)}{f':{f.line}' if f.line else ''} | {clean(f.title)} | {f.id} |" for f in rows[:MAX_ROWS]]
    return out + ([f"\n{len(rows) - MAX_ROWS} more are not shown."] if len(rows) > MAX_ROWS else [])


def report(new: list[Finding], old: list[Finding], ignored: dict[str, str], errors: dict[str, str], compared: bool, public: bool) -> tuple[str, int]:
    high = sum(f.severity == "high" for f in new)
    code = 2 if errors else 1 if high else 0
    head = {0: "✅ Nothing blocking found", 1: f"❌ {high} High finding{'' if high == 1 else 's'} to fix", 2: "⚠️ The scan is incomplete"}[code]
    out = ["<!-- my-ecc -->", f"## MY-ECC security scan: {head}", "", "| Check | New | Already there |" if compared else "| Check | Found | Note |", "|---|---|---|"]
    for key, name in CHECKS.items():
        count = [str(sum(f.check == key for f in group)) for group in (new, old)]
        cells = ("could not run", clean(errors[key])) if key in errors else (count[0], count[1] if compared else "")
        out.append(f"| {name} | {cells[0]} | {cells[1]} |")
    if new:
        out += ["", "### New in this change" if compared else "### Findings", ""] + (table(new) if compared or not public else [HIDDEN])
    if old:
        old_high = sum(f.severity == "high" for f in old)
        out += ["", f"<details><summary>Already there before this change: {len(old)} ({old_high} High)</summary>", ""]
        out += ([HIDDEN] if public else table(old)) + ["", "</details>"]
    if ignored:
        out += ["", "Ignored on purpose: " + "; ".join(f"{i} ({clean(reason, 100)})" for i, reason in ignored.items())]
    out += ["", "Only High findings block. A clean scan does not prove that the code is secure."]
    return "\n".join(out) + "\n", code


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="MY-ECC security scan")
    ap.add_argument("project", type=Path)
    ap.add_argument("--base", type=Path, help="a checkout of the code before the change")
    ap.add_argument("--base-ref", default="", help="commit before the change, to search the commits since then for keys")
    ap.add_argument("--config", type=Path, default=HERE / "config.json")
    ap.add_argument("--public", action="store_true", help="leave out details of problems that are already in a public repository")
    ap.add_argument("--out", type=Path)
    a = ap.parse_args(argv)
    if a.base_ref and not re.fullmatch(r"[0-9a-f]{7,40}", a.base_ref):
        ap.error("--base-ref must be a commit id")
    try:
        cfg = load_config(a.config, date.today())
        now, errors = scan(a.project.resolve(), cfg, a.base_ref)
        before, base_errors = scan(a.base.resolve(), cfg) if a.base else ([], {})
    except (ScanError, ValueError, KeyError) as e:
        print(f"The scan could not start: {e}", file=sys.stderr)
        return 2
    errors = {**{k: f"{v} (code before the change)" for k, v in base_errors.items()}, **errors}
    known = {f.id for f in before}
    kept = [f for f in now if f.id not in cfg.ignore]
    text, code = report([f for f in kept if f.id not in known], [f for f in kept if f.id in known],
                        {f.id: cfg.ignore[f.id] for f in now if f.id in cfg.ignore}, errors, bool(a.base), a.public)
    print(text)
    if a.out:
        a.out.write_text(text)
    return code


if __name__ == "__main__":
    sys.exit(main())
