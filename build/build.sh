#!/usr/bin/env bash
# Genera dist/JuegosForja-Setup.exe y dist/JuegosForja.zip.
# Requiere: git, npm, python3, zip y makensis (NSIS 3).
set -euo pipefail
export LC_ALL=C.UTF-8

NODE_VERSION=22.24.0
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$REPO/dist"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
STAGE="$TMP/stage"
GEN="$TMP/gen"
mkdir -p "$STAGE/node" "$GEN" "$TMP/npm" "$DIST"

# 1. Archivos del repo (incluye nuevos sin commit; excluye lo ignorado: saves/, datos, etc.)
cd "$REPO"
git ls-files -z --cached --others --exclude-standard -- Jugar.bat README.md GUIAS.html games |
  while IFS= read -r -d '' f; do
    if [ -f "$f" ]; then cp --parents -- "$f" "$STAGE/"; fi
  done

# 2. Node.js portátil para Windows
(cd "$TMP/npm" && npm pack "node-win-x64@$NODE_VERSION" --silent >/dev/null && tar -xzf ./*.tgz)
cp "$TMP/npm/package/bin/node.exe" "$STAGE/node/"
cp "$REPO/build/NODE-LICENSE.txt" "$STAGE/node/LICENSE"

# 3. Secciones del instalador y lista de desinstalación, a partir de lo preparado
python3 -I - "$STAGE" "$GEN" <<'PY'
import sys
from pathlib import Path

stage, gen = Path(sys.argv[1]), Path(sys.argv[2])
esc = lambda s: s.replace('$', '$$')
win = lambda p: esc(str(p.relative_to(stage)).replace('/', '\\'))
files = sorted(p for p in stage.rglob('*') if p.is_file())

def seccion(titulo, ident, archivos, fija=False):
    out = [f'Section "{esc(titulo)}" {ident}']
    if fija:
        out.append('  SectionIn RO')
    actual = None
    for f in archivos:
        if f.parent != actual:
            actual = f.parent
            sub = '' if actual == stage else '\\' + win(actual)
            out.append(f'  SetOutPath "$INSTDIR{sub}"')
        out.append(f'  File "{esc(str(f))}"')
    return out + ['SectionEnd', '']

core = [f for f in files if f.relative_to(stage).parts[0] != 'games']
core.sort(key=lambda f: (str(f.parent), f.name))
lines = seccion('Lanzador y Node.js (obligatorio)', 'SecBase', core, fija=True)
for i, d in enumerate(sorted(p for p in (stage / 'games').iterdir() if p.is_dir())):
    nombre = d / 'nombre.txt'
    titulo = nombre.read_text(encoding='utf-8').strip() if nombre.is_file() else d.name
    propios = sorted((f for f in files if d in f.parents), key=lambda f: (str(f.parent), f.name))
    lines += seccion(titulo, f'SecJuego{i}', propios)
(gen / 'secciones.nsh').write_text('\n'.join(lines) + '\n', encoding='utf-8')

quitar = [f'Delete "$INSTDIR\\{win(f)}"' for f in files]
dirs = sorted((p for p in stage.rglob('*') if p.is_dir()), key=lambda p: (-len(p.parts), str(p)))
quitar += [f'RMDir "$INSTDIR\\{win(d)}"' for d in dirs]
(gen / 'desinstalar.nsh').write_text('\n'.join(quitar) + '\n', encoding='utf-8')
PY

# 4. Empaquetar
rm -f "$DIST/JuegosForja-Setup.exe" "$DIST/JuegosForja.zip"
makensis -V2 -INPUTCHARSET UTF8 "-DSTAGE=$STAGE" "-DGEN=$GEN" \
  "-DOUTFILE=$DIST/JuegosForja-Setup.exe" "$REPO/build/installer.nsi"
(cd "$STAGE" && zip -qr9 "$DIST/JuegosForja.zip" .)

ls -lh "$DIST"
