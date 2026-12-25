# Latin Modern Roman

The Quiet rail experiment pairs KP Equation with the unmodified
`lmroman10-regular.otf` and `lmroman10-italic.otf` from Latin Modern
2.005 (TeX Live, `fonts/opentype/public/lm`). Copyright 2003–2021
B. Jackowski and J. M. Nowacki on behalf of TeX Users Groups.
See [GUST Font License](GUST-FONT-LICENSE.txt) and the
[complete distribution](https://ctan.org/pkg/lm).

## Passage comparisons

The fixed-line passage includes the unmodified Latin Modern display cut
`passage/lmroman17-regular.otf` under the GUST license above. The other
unmodified TeX Live fonts in this directory have individual SIL Open Font
License notices.

- CMU Bright (`cmunbmr.otf`) — [Computer Modern Unicode](passage/cm-unicode-OFL.txt)
- Montserrat Light (`Montserrat-Light.otf`) — [Montserrat](passage/montserrat-OFL.txt)
- STIX Two Text (`STIXTwoText-Regular.otf`) — [STIX Fonts](passage/stix2-otf-OFL.txt)

Source Serif 4 Light comes from the existing `@fontsource/source-serif-4` package.

# Kinetic Press New Computer Modern Mono web subsets

The opt-in math layout lab measures Regular in a prepared fraction. Its
power-grid comparison also uses 13 outlines and bounds from that same
Regular subset. Regenerate `kp-grid-mono.generated.json` with
`python3 scripts/extract-math-grid-mono.py` (fontTools 4.61.1) or add
`--check` to verify the data and source fingerprint. The derived grid
subset retains the license and attribution below. Book
and Bold remain rollback material. Internal Studio and the Animation Catalogue
use the platform system sans stack and do not ship these files in their
production closure.

These files are derived from New Computer Modern 8.1.1 by Antonis
Tsolomitis, downloaded from the official CTAN distribution:

https://ctan.org/pkg/newcomputermodern

The complete, unmodified upstream work can be obtained from that page or
from its canonical release directory:

https://download.gnu.org.ua/release/newcm/

The Mono faces are distributed under the GUST Font License. See
`GUST-FONT-LICENSE.txt` in this directory.

## KP modifications

On 2026-08-05, Kinetic Press:

- retained the Regular, Book, and Bold Mono 10 faces;
- subset them to Latin prose, combining marks, punctuation, currency,
  arrows, common mathematical operators, and geometric symbols;
- converted the selected glyphs from OTF to WOFF;
- renamed the files, family, full names, unique identifiers, and PostScript
  names so these derived webfonts cannot be mistaken for upstream files.

The CSS family is `Kinetic Press New Computer Modern Mono`. Regular is the
default reading face and serves 300 through 400, Book serves 500, and Bold
serves 600 through 900.

Original OTF SHA-256 checksums:

- `NewCMMono10-Regular.otf`: `1a1582279205c4307407a2da27b646a6ef9381fe35aeecfe783a1bb8e13b5977`
- `NewCMMono10-Book.otf`: `d5f2398e5198ea4112270fc6700130170c42c093c5c6af6fc19fe905def8953c`
- `NewCMMono10-Bold.otf`: `f651c3856b8dd5b8483b855e583e8e831f078ae60d39861c6142ecc9df1f34c4`
