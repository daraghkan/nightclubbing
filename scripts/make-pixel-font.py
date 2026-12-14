# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.61.1", "brotli==1.2.0"]
# ///
# Builds the game's text font from Fusion Pixel 8px proportional (SIL Open Font Licence 1.1,
# https://github.com/TakWolf/fusion-pixel-font), keeping only Latin letters and punctuation, with a
# narrower word space. There is no bold: thickening 4-pixel-wide glyphs fills their counters, so 0 and $ stop reading.
#
#   uv run scripts/make-pixel-font.py path/to/fusion-pixel-8px-proportional-latin.ttf
#
# Writes public/fonts/FusionPixel8.woff2.

import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

OUT = Path(__file__).resolve().parent.parent / "public" / "fonts"
# Printable ASCII plus the few other characters in the game's text: these must all be there.
CHARS = [chr(c) for c in range(0x20, 0x7F)] + list("−·×–—¢’‘“”…©é°•")
# Accented Latin and punctuation, kept where the source has them, for names players type.
EXTRA = [*range(0xA0, 0x250), *range(0x2010, 0x203B)]


def subset(source: Path) -> TTFont:
    font = TTFont(source)
    options = Options()
    options.layout_features = []
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.drop_tables += ["DSIG"]
    subsetter = Subsetter(options=options)
    available = font.getBestCmap()
    subsetter.populate(text="".join(CHARS), unicodes=[c for c in EXTRA if c in available])
    subsetter.subset(font)
    missing = [c for c in CHARS if ord(c) not in font.getBestCmap()]
    if missing:
        raise SystemExit(f"Source font lacks: {' '.join(missing)}")
    # The source's word space is 5 pixels, as wide as a letter; 3 keeps words together on a phone.
    pixel = font["head"].unitsPerEm // 8
    space = font.getBestCmap()[ord(" ")]
    font["hmtx"][space] = (3 * pixel, 0)
    return font


def save(font: TTFont, name: str) -> None:
    font.flavor = "woff2"
    path = OUT / name
    font.save(path)
    print(f"{path.relative_to(OUT.parent.parent)}: {path.stat().st_size} bytes")


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: uv run scripts/make-pixel-font.py fusion-pixel-8px-proportional-latin.ttf")
    source = Path(sys.argv[1])
    save(subset(source), "FusionPixel8.woff2")


main()
