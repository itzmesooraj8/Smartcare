"""Run with PYTHONPATH=. and test configuration from smartcare-backend."""
from pathlib import Path
import re
from app.main import app

root = Path(__file__).resolve().parents[2]
lines = ["# SmartCare rebuild inventory", "", "## React routes", ""]
source = (root / "src/App.tsx").read_text(encoding="utf8")
for path in re.findall(r'<Route\s+path="([^"]+)"', source):
    lines.append(f"- `{path}`")
lines.extend(["", "## FastAPI routes", ""])
for path, operations in sorted(app.openapi()["paths"].items()):
    for method in operations:
        lines.append(f"- `{method.upper()} {path}`")
for file in (root / "smartcare-backend/app").rglob("*.py"):
    for path in re.findall(r'@router.websocket\("([^"]+)"', file.read_text(encoding="utf8")):
        lines.append(f"- `WS {path}`")
lines.extend(["", "## Environment names detected statically", "",
              "Dynamic names and hosting configuration require separate review.", ""])
names = {"LIVEKIT_API_KEY", "LIVEKIT_API_SECRET", "LIVEKIT_URL"}
for folder in ("src", "smartcare-backend/app"):
    for file in (root / folder).rglob("*"):
        if file.suffix in {".ts", ".tsx", ".py"}:
            source = file.read_text(encoding="utf8")
            names.update(re.findall(r"""(?:import\.meta\.env\.|getenv\(["']|environ.get\(["']|settings\.)([A-Z][A-Z_0-9]+)""", source))
lines.extend(f"- `{name}`" for name in sorted(names) if not name.endswith("_"))
(root / "docs/rebuild-inventory.md").write_text("\n".join(lines)+"\n", encoding="utf8")
