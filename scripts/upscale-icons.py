#!/usr/bin/env python3
"""Generate public/icons-hd/: smoothed 4x copies of the pixel-art icons.

The game's own icons are tiny (balls 50 px, passives 25-27 px), so the site
showed them upscaled at non-integer factors with nearest-neighbour, which
looks jagged. Each icon up to MAX_SMALL px is enlarged 4x with Scale2x
(EPX/AdvMAME2x) applied twice — a pixel-art-aware filter that rounds
diagonal edges without blurring — and the browser then downsamples it
smoothly. Larger art (the base-game portraits) is copied unchanged. The
originals in public/icons/ are untouched.

Usage (needs numpy + Pillow): python3 scripts/upscale-icons.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

SRC = Path('public/icons')
DST = Path('public/icons-hd')
MAX_SMALL = 128


def scale2x(a: np.ndarray) -> np.ndarray:
    h, w, _ = a.shape
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge')
    P, A, B, C, D = p[1:-1, 1:-1], p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1]
    eq = lambda x, y: np.all(x == y, axis=2)
    o = np.zeros((h * 2, w * 2, 4), np.uint8)
    o[0::2, 0::2] = np.where((eq(C, A) & ~eq(C, D) & ~eq(A, B))[..., None], A, P)
    o[0::2, 1::2] = np.where((eq(A, B) & ~eq(A, C) & ~eq(B, D))[..., None], B, P)
    o[1::2, 0::2] = np.where((eq(D, C) & ~eq(D, B) & ~eq(C, A))[..., None], C, P)
    o[1::2, 1::2] = np.where((eq(B, D) & ~eq(B, A) & ~eq(D, C))[..., None], D, P)
    return o


def main() -> None:
    count = 0
    for src in sorted(SRC.rglob('*.png')):
        dst = DST / src.relative_to(SRC)
        dst.parent.mkdir(parents=True, exist_ok=True)
        im = Image.open(src).convert('RGBA')
        if max(im.size) <= MAX_SMALL:
            im = Image.fromarray(scale2x(scale2x(np.array(im))))
        im.save(dst, optimize=True)
        count += 1
    print(f'{count} icons written to {DST}')


if __name__ == '__main__':
    main()
