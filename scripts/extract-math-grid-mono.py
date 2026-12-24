"""Extract only the grid's digits, minus and variables from the local KP Mono face."""

import argparse
import hashlib
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "src/assets/fonts"
SOURCE = DIR / "kp-new-computer-modern-mono-regular.woff"
OUT = DIR / "kp-grid-mono.generated.json"
DIGEST = "5172e672b8a9b5e6b4ffa636198d8200ef36951d5d2269967a4f59d4cdd94d3c"


def recover(font):
    if font["head"].unitsPerEm != 1000:
        raise ValueError("This fixture needs 1,000 units per em.")
    glyphs = font.getGlyphSet()
    shapes = {}
    for char in "xy0123456789−":
        name = font.getBestCmap()[ord(char)]
        path = SVGPathPen(glyphs)
        bounds = BoundsPen(glyphs)
        glyphs[name].draw(path)
        glyphs[name].draw(bounds)
        left, bottom, right, top = bounds.bounds
        shapes[char] = dict(id="mono." + name, width=font["hmtx"][name][0], left=left, right=right,
                            rise=top, depth=-bottom, d=path.getCommands())
    return dict(source=DIGEST, units=1000, shapes=shapes)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != DIGEST:
        parser.error("Supply the checked Regular subset identified by the grid.")
    with TTFont(SOURCE) as font:
        data = json.dumps(recover(font), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if OUT.read_text(encoding="utf-8") != data:
            parser.error("KP Mono grid data mismatch.")
    else:
        OUT.write_text(data, encoding="utf-8")
    print(OUT.name, len(data.encode("utf-8")), "bytes")


if __name__ == "__main__":
    main()
