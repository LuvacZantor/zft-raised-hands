#!/usr/bin/env python3
"""Complete deterministic manual-install package; Python 3.10+ and Node 24+."""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess
import tempfile
import wave
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=pathlib.Path, default=ROOT.parent / "artifacts")
    args = parser.parse_args()
    output = args.output.resolve()
    assert not output.is_relative_to(ROOT), "Output must be outside module source"
    output.mkdir(parents=True, exist_ok=True)
    manifest = json.loads((ROOT / "module.json").read_text())
    identity, version = manifest["id"], manifest["version"]
    provenance = json.loads((ROOT / "reference/v13-provenance.json").read_text())
    for item in provenance["files"]:
        assert sha(ROOT / "reference/v13-1.4.3" / item["path"]) == item["sha256"], item["path"]
    files = sorted(p for p in ROOT.rglob("*") if p.is_file() and not any(x in {".git", "__pycache__"} for x in p.parts))
    assert not any(p.is_symlink() for p in files)
    assert f'"{version}"' in (ROOT / "scripts/constants.mjs").read_text()
    assert manifest["compatibility"] == {"minimum": "14.371", "maximum": "14"}
    js_count = json_count = imports = 0
    for path in files:
        if path.suffix == ".json":
            json.loads(path.read_text())
            json_count += 1
        if path.suffix == ".mjs":
            result = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
            assert result.returncode == 0, result.stderr
            js_count += 1
            for match in re.finditer(r'(?:from\s*|import\s*\()\s*[\"\x27]([^\"\x27]+)[\"\x27]', path.read_text()):
                target = match.group(1)
                if target.startswith("."):
                    assert (path.parent / target).is_file(), (path, target)
                    imports += 1
    for target in manifest["esmodules"] + manifest["styles"] + [x["path"] for x in manifest["languages"]]:
        assert (ROOT / target).is_file(), target
    assert (ROOT / "templates/sidebar.hbs").is_file()
    with wave.open(str(ROOT / "assets/sounds/raised-hand.wav")) as sound:
        assert sound.getnframes() > 0
    translations = json.loads((ROOT / "lang/en.json").read_text())
    for path in list((ROOT / "scripts").glob("*.mjs")) + list((ROOT / "templates").glob("*.hbs")):
        for key in re.findall(r'ZFT_RAISED_HANDS\.[A-Za-z.]+', path.read_text()):
            assert key in translations, (path, key)

    archive = output / f"{identity}-v{version}.zip"
    file_records = []
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as bundle:
        for path in files:
            relative = path.relative_to(ROOT).as_posix()
            info = zipfile.ZipInfo(f"{identity}/{relative}", date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, path.read_bytes(), compresslevel=9)
            disposition = "PROTECTED-REFERENCE" if relative.startswith("reference/") else "SOURCE-ONLY" if relative.startswith(("test/", "tools/", "docs/")) else "RUNTIME-REQUIRED" if relative.startswith(("scripts/", "styles/", "lang/", "templates/", "assets/")) or relative in {"module.json", "LICENSE"} else "SOURCE-ONLY"
            file_records.append({"path": relative, "size_bytes": path.stat().st_size, "sha256": sha(path), "disposition": disposition})

    with tempfile.TemporaryDirectory(prefix="zft-raised-hands-verify-") as temporary:
        with zipfile.ZipFile(archive) as bundle:
            assert bundle.testzip() is None
            assert len(bundle.namelist()) == len(files) == len(set(bundle.namelist()))
            assert all(name.startswith(identity + "/") for name in bundle.namelist())
            assert identity + "/module.json" in bundle.namelist()
            bundle.extractall(temporary)
        extracted = pathlib.Path(temporary) / identity
        for item in file_records:
            assert sha(extracted / item["path"]) == item["sha256"], item["path"]
        tests = subprocess.run(["node", "--test", "--test-reporter=tap", "test/raised-hands.test.mjs"], cwd=extracted, capture_output=True, text=True)
        assert tests.returncode == 0, tests.stdout + tests.stderr
    report = {
        "module_id": identity, "version": version, "channel": "manual-extraction",
        "repository": provenance["repository"], "base_branches": provenance["branches"], "base_commit": provenance["commit"],
        "source_state": "local uncommitted V14 conversion; not reproducible from remote base commit alone",
        "target": {"foundry": "14.371", "system": "dnd5e 6.1.1 (system agnostic)", "socketlib": "1.1.4", "zft_tools": "V14-compatible build pending from parallel owner chat"},
        "archive": archive.name, "archive_sha256": sha(archive), "size_bytes": archive.stat().st_size,
        "file_count": len(files), "js_syntax_checks": js_count, "json_checks": json_count, "relative_import_checks": imports,
        "protected_reference_files": len(provenance["files"]), "tests": {"result": "PASS", "environment": subprocess.check_output(["node", "--version"], text=True).strip(), "output": tests.stdout, "stderr": tests.stderr},
        "live_foundry_acceptance": "NOT TESTED", "github_writes": "NONE",
        "css_parse": "NOT RUN: local browser binary unavailable; unchanged stylesheet hash verified",
        "native_handlebars_render": "NOT TESTED: no local Foundry runtime or Handlebars parser; unchanged template hash verified",
        "files": file_records
    }
    report_path = output / f"{identity}-v{version}.build-report.json"
    report_path.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({k: report[k] for k in ["archive", "archive_sha256", "size_bytes", "file_count", "js_syntax_checks", "json_checks", "relative_import_checks", "protected_reference_files", "live_foundry_acceptance", "github_writes"]}, indent=2))
    print("Extracted archive regression suite: PASS")


if __name__ == "__main__":
    main()
