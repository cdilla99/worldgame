"""Archive the already-built portal game with index.html at the ZIP root."""
from pathlib import Path
import json
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / 'portal-build'
DESTINATION = ROOT / 'portal-submission'

if not (BUILD / 'index.html').is_file():
    raise SystemExit('Run npm run build:portal first.')

DESTINATION.mkdir(exist_ok=True)
archive_path = DESTINATION / 'earthling-basic-launch.zip'
files = sorted(path for path in BUILD.rglob('*') if path.is_file())
if len(files) > 1500 or sum(path.stat().st_size for path in files) > 20_000_000:
    raise SystemExit('The portal package exceeds the checked mobile limits.')

with zipfile.ZipFile(archive_path, 'w', zipfile.ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.relative_to(BUILD).as_posix())

print(json.dumps({'archive': str(archive_path), 'files': len(files),
                  'compressed_bytes': archive_path.stat().st_size}))
