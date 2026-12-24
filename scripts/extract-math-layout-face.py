"""Recover KP Equation data from the specified local Latin Modern Math 1.959 face."""

import argparse
import hashlib
import json
from pathlib import Path
from string import ascii_letters, digits

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

SOURCE = "6075562b771f8b82f0c179e363389684f2dd09de30038269e2628e504bd7be0f"
OUT = Path(__file__).resolve().parents[1] / "src/assets/fonts/kp-equation"
VERTICAL = "√()[]{}|∥⌊⌋⌈⌉⟨⟩∫∬∭∮∑∏⋃⋂⨁⨂⋁⋀"
COMMON = "+−=×÷⋅±∓≈≠<>≤≥→↦⇒⇔∂∇∞′.,:;!%∈∉∅∩∪∝∼…⋯⋮⋱ℝℤℕℂℙ"
GREEK = "αβγδεζηθικλμνξοπρςστυφχψω"
CAPS = "ΓΔΘΛΞΠΣΥΦΨΩ"
ALPHABET = ascii_letters + digits + GREEK + CAPS + COMMON + VERTICAL


def italic(c):
    if c == "h":
        return 0x210E
    if c in GREEK:
        return 0x1D6FC + GREEK.index(c)
    return 0x1D434 + ord(c) - ord("A") if c.isupper() else 0x1D44E + ord(c) - ord("a")


def script_alternates(font):
    gsub = font["GSUB"].table
    result = {}
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag == "ssty":
            for index in record.Feature.LookupListIndex:
                for sub in gsub.LookupList.Lookup[index].SubTable:
                    result.update(sub.alternates)
    return result


def vertical_entries(table, cmap):
    variants, parts = {}, {}
    for c in VERTICAL:
        glyph = cmap[c]
        index = table.VertGlyphCoverage.glyphs.index(glyph)
        entry = table.VertGlyphConstruction[index]
        variants[c] = [{"id": rec.VariantGlyph, "span": rec.AdvanceMeasurement}
                       for rec in entry.MathGlyphVariantRecord]
        if entry.GlyphAssembly:
            parts[c] = [{"id": p.glyph, "start": p.StartConnectorLength, "end": p.EndConnectorLength,
                         "span": p.FullAdvance, "extend": bool(p.PartFlags & 1)}
                        for p in entry.GlyphAssembly.PartRecords]
    return variants, parts


def number(n):
    return int(n) if int(n) == n else round(n, 5)


def recover(font):
    math = font["MATH"].table
    cmap = font.getBestCmap()
    roman = {c: cmap[ord(c)] for c in ALPHABET}
    variables = {c: cmap[italic(c)] for c in ascii_letters + GREEK}
    variants, parts = vertical_entries(math.MathVariants, roman)
    scripts = script_alternates(font)
    selected = set(roman.values()) | set(variables.values())
    script = {name: scripts[name] for name in sorted(selected) if name in scripts}
    selected.update(g for entries in script.values() for g in entries)
    for group in [variants, parts]:
        selected.update(row["id"] for entries in group.values() for row in entries)

    info = math.MathGlyphInfo.MathItalicsCorrectionInfo
    corrections = dict(zip(info.Coverage.glyphs, [v.Value for v in info.ItalicsCorrection]))
    shapes = font.getGlyphSet()
    glyphs, outlines = {}, {}
    for name in sorted(selected):
        bounds = BoundsPen(shapes)
        shapes[name].draw(bounds)
        pen = SVGPathPen(shapes, ntos=lambda v: str(number(v)))
        shapes[name].draw(pen)
        if not bounds.bounds or not pen.getCommands():
            raise ValueError("Missing ink for " + name)
        left, bottom, right, top = map(number, bounds.bounds)
        advance, bearing = font["hmtx"][name]
        glyphs[name] = {"advance": advance, "bearing": bearing, "left": left, "right": right,
                        "bottom": bottom, "top": top, "italic": corrections.get(name, 0)}
        outlines[name] = pen.getCommands()

    constants = {k: getattr(v, "Value", v) for k, v in vars(math.MathConstants).items()}
    metrics = {
        "face": "KP Equation", "derivedFrom": "Latin Modern Math 1.959",
        "copyright": font["name"].getDebugName(0), "sourceSha256": SOURCE,
        "units": font["head"].unitsPerEm, "constants": constants,
        "minOverlap": math.MathVariants.MinConnectorOverlap,
        "roman": roman, "variables": variables, "script": script,
        "variants": variants, "parts": parts, "glyphs": glyphs
    }
    return metrics, outlines


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def document(data):
    # Preserve a diffable record for each glyph without changing any outline.
    body = []
    for name, value in data.items():
        if isinstance(value, dict):
            entries = [f"    {encode(k)}: {encode(v)}" for k, v in value.items()]
            payload = "{\n" + ",\n".join(entries) + "\n  }"
        else:
            payload = encode(value)
        body.append(f"  {encode(name)}: {payload}")
    return "{\n" + ",\n".join(body) + "\n}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("font", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if hashlib.sha256(args.font.read_bytes()).hexdigest() != SOURCE:
        parser.error("Use the unmodified latinmodern-math.otf identified in the KP Equation manifest.")
    with TTFont(args.font) as font:
        metrics, paths = recover(font)
    for key, content in [("metrics", metrics), ("outlines", paths)]:
        path = OUT / f"kp-equation-{key}.generated.json"
        serialized = document(content)
        if args.check:
            if path.read_text(encoding="utf-8") != serialized:
                parser.error("Data mismatch in " + str(path))
        else:
            OUT.mkdir(exist_ok=True)
            path.write_text(serialized, encoding="utf-8")
        print(path.name, len(serialized.encode("utf-8")), "bytes")
    print(len(paths), "glyphs,", len(metrics["constants"]), "constants")


if __name__ == "__main__":
    main()
