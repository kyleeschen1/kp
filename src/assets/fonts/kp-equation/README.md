# KP Equation

This local experiment uses two derived data files. Kinetic Press extracted an alphabet, vertical variants, connector recipes, script alternates, measurements and vector paths from [Latin Modern Math](https://ctan.org/pkg/lm-math) 1.959 on 2026-12-24. The CTAN page provides the complete original distribution. The original authors are Bogusław Jackowski, Piotr Strzelczyk and Piotr Pianowski. Copyright 2012–2014 on behalf of the TeX users groups. The original authors maintain the upstream work. They have no responsibility for this separately named derivative.

The derived data files retain the [GUST Font License](../GUST-FONT-LICENSE.txt) and [LPPL 1.3c or later](https://www.latex-project.org/lppl/lppl-1-3c/). KP Equation is a modified geometry subset maintained in this repository. It has no installable font face. Both files are restricted to the math layout lab.

## Manifest

- `kp-equation-metrics.generated.json` contains the selected character map, advance widths, bearings, signed ink bounds, italic corrections, two script forms where defined and the [OpenType MATH](https://learn.microsoft.com/en-us/typography/opentype/spec/math) data used for vertical construction. The published measurements stay in font units except for percentages.
- `kp-equation-outlines.generated.json` contains SVG path commands in the upstream coordinate system. The key is a source glyph name. Place each path at its baseline with y reversed and scale by the em size divided by units per em. Load the outlines only when painting.
- `scripts/extract-math-layout-face.py` reproduces both files with fontTools 4.61. The program checks the source SHA-256 `6075562b771f8b82f0c179e363389684f2dd09de30038269e2628e504bd7be0f` before extraction.

Supply the original `latinmodern-math.otf` from the CTAN package or TeX Live. Check with `python3 scripts/extract-math-layout-face.py /path/to/latinmodern-math.otf --check`. Omit `--check` to regenerate. Ordinary builds and tests use the committed files and need neither Python nor an installed font.

The source data determines metrics and the permissible connector lengths. The lab chooses spacing, variant thresholds and how to distribute stretch. Keep those judgments open when comparing faces. This subset does not implement horizontal assemblies, general shaping, accents or all mathematical alphabets.
