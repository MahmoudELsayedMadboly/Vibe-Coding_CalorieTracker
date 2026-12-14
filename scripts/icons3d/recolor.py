# Recolors Mahmoud's chat and notes artwork to the app palette:
# blue/indigo -> app green, pink/red -> amber. Usage: python3 recolor.py in.png out.png
import colorsys, sys
from PIL import Image

def recolor(src, out):
    im = Image.open(src).convert("RGBA")
    px = im.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            hd = h * 360
            if s <= 0.12:
                continue
            if 190 <= hd <= 290:
                h, s = 155 / 360, min(1, s * 0.85)
            elif hd >= 290 or hd <= 40:
                h, s = 38 / 360, min(1, s * 1.05)
            r2, g2, b2 = colorsys.hsv_to_rgb(h, s, v)
            px[x, y] = (int(r2 * 255), int(g2 * 255), int(b2 * 255), a)
    im.save(out)

if __name__ == "__main__":
    recolor(sys.argv[1], sys.argv[2])
