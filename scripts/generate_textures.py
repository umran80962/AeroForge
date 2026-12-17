import os
import math
from PIL import Image, ImageDraw

TEX_DIR = os.path.join(os.getcwd(), "public", "textures")
os.makedirs(TEX_DIR, exist_ok=True)


def generate_carbon_textures(size=256):
    # 2x2 twill carbon fiber weave
    albedo = Image.new("RGB", (size, size))
    normal = Image.new("RGB", (size, size))
    rough = Image.new("L", (size, size))

    ap = albedo.load()
    npix = normal.load()
    rp = rough.load()

    period = 16  # 4x4 tow pattern of 4px cells
    for y in range(size):
        for x in range(size):
            gx = (x // 4) % 4
            gy = (y // 4) % 4
            lx = (x % 4) / 4.0
            ly = (y % 4) / 4.0

            # 2x2 twill rule
            is_warp = ((gx + gy) % 4) < 2
            if is_warp:
                # vertical fiber bundle
                curve = math.sin(lx * math.pi)
                strand = 0.85 + 0.15 * math.sin(y * 1.6)
                shade = int(20 + 28 * curve * strand)
                nx = int(128 + 46 * math.cos(lx * math.pi))
                ny = 128
                nz = int(225 + 25 * curve)
                r_val = int(145 - 55 * curve)
            else:
                # horizontal fiber bundle
                curve = math.sin(ly * math.pi)
                strand = 0.85 + 0.15 * math.sin(x * 1.6)
                shade = int(16 + 24 * curve * strand)
                nx = 128
                ny = int(128 + 46 * math.cos(ly * math.pi))
                nz = int(225 + 25 * curve)
                r_val = int(165 - 55 * curve)

            ap[x, y] = (shade, shade + 2, shade + 5)
            npix[x, y] = (max(0, min(255, nx)), max(0, min(255, ny)), max(0, min(255, nz)))
            rp[x, y] = max(40, min(230, r_val))

    albedo.save(os.path.join(TEX_DIR, "carbon-albedo.png"))
    normal.save(os.path.join(TEX_DIR, "carbon-normal.png"))
    rough.save(os.path.join(TEX_DIR, "carbon-roughness.png"))


def generate_brushed_metal(size=256):
    rough = Image.new("L", (size, size))
    rp = rough.load()
    for y in range(size):
        streak = 85 + int(28 * math.sin(y * 0.7) + 18 * math.cos(y * 2.3))
        for x in range(size):
            micro = int(8 * math.sin(x * 0.15 + y * 0.9))
            rp[x, y] = max(40, min(160, streak + micro))
    rough.save(os.path.join(TEX_DIR, "alu-roughness.png"))


def generate_copper_normal(size=256):
    normal = Image.new("RGB", (size, size))
    npix = normal.load()
    for y in range(size):
        for x in range(size):
            # fine vertical wire windings
            phase = (x % 8) / 8.0
            nx = int(128 + 75 * math.cos(phase * math.pi * 2))
            ny = 128
            nz = int(210 + 40 * abs(math.sin(phase * math.pi)))
            npix[x, y] = (max(0, min(255, nx)), ny, min(255, nz))
    normal.save(os.path.join(TEX_DIR, "copper-normal.png"))


def generate_pcb_albedo(size=256):
    img = Image.new("RGB", (size, size), (14, 34, 30))
    draw = ImageDraw.Draw(img)

    # Subtle copper trace grid
    for i in range(16, size - 16, 16):
        draw.line([(16, i), (size - 16, i)], fill=(22, 58, 50), width=1)
        draw.line([(i, 16), (i, size - 16)], fill=(20, 50, 44), width=1)

    # Gold perimeter solder pads (ESC motor & power pads)
    gold = (218, 165, 48)
    for idx in range(6):
        px = 24 + idx * 38
        draw.rounded_rectangle([px, 8, px + 22, 26], radius=4, fill=gold)
        draw.rounded_rectangle([px, size - 26, px + 22, size - 8], radius=4, fill=gold)

    # Corner mounting holes with gold annular rings
    for cx, cy in [(22, 22), (size - 22, 22), (22, size - 22), (size - 22, size - 22)]:
        draw.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=gold)
        draw.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(10, 12, 16))

    # Central silkscreen box & traces
    draw.rectangle([72, 72, size - 72, size - 72], outline=(210, 220, 225), width=2)
    for k in range(88, size - 88, 12):
        draw.line([(k, 60), (k, 72)], fill=(195, 195, 200), width=2)
        draw.line([(k, size - 72), (k, size - 60)], fill=(195, 195, 200), width=2)

    img.save(os.path.join(TEX_DIR, "pcb-albedo.png"))


if __name__ == "__main__":
    generate_carbon_textures()
    generate_brushed_metal()
    generate_copper_normal()
    generate_pcb_albedo()
    print("Generated PBR textures in public/textures/")
