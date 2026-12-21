import argparse
import os
import sys
import urllib.request
from PIL import Image, ImageDraw

GIT_ROOT = r"C:\Users\Aadil\Desktop\bharat-quick-commerce"
WORK_ROOT = r"C:\Users\Aadil\Desktop\new project"

DENSITIES = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}


def load_image(local_path: str, remote_url: str) -> Image.Image:
    if local_path and os.path.exists(local_path):
        return Image.open(local_path).convert("RGBA")
    req = urllib.request.Request(
        remote_url,
        headers={"User-Agent": "BharatBasket-IconSync/1.0"},
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        from io import BytesIO
        return Image.open(BytesIO(resp.read())).convert("RGBA")


def is_dark_or_white(rgba):
    r, g, b, a = rgba
    if a < 20:
        return True
    is_black = r < 25 and g < 25 and b < 25
    is_white = r > 240 and g > 240 and b > 240
    return is_black or is_white


def clean_corners_and_sample_bg(img: Image.Image):
    w, h = img.size
    # Sample near top-center edge so outer adaptive background matches seamlessly
    sample_pts = [
        (w // 2, max(2, int(h * 0.04))),
        (max(2, int(w * 0.04)), h // 2),
        (max(1, int(w * 0.14)), max(1, int(h * 0.14))),
    ]
    bg_rgb = (255, 255, 255)
    for px_coord in sample_pts:
        px = img.getpixel(px_coord)
        if not is_dark_or_white(px):
            bg_rgb = (px[0], px[1], px[2])
            break

    corner = img.getpixel((0, 0))
    # If corners have opaque black/white framing different from inner border, round-clip slightly
    if corner[3] > 20 and is_dark_or_white(corner):
        mask = Image.new("L", (w, h), 0)
        draw = ImageDraw.Draw(mask)
        radius = int(min(w, h) * 0.22)
        inset = max(2, int(min(w, h) * 0.015))
        draw.rounded_rectangle([inset, inset, w - inset, h - inset], radius=radius, fill=255)
        cleaned = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        cleaned.paste(img, (0, 0), mask)
        return cleaned, bg_rgb

    return img, bg_rgb


def composite_centered(bg_rgba, src_img: Image.Image, canvas_size: tuple, scale_ratio: float, round_clip: bool = False):
    cw, ch = canvas_size
    base = Image.new("RGBA", (cw, ch), bg_rgba)
    target_dim = max(1, int(min(cw, ch) * scale_ratio))
    sw, sh = src_img.size
    ratio = min(target_dim / sw, target_dim / sh)
    nw = max(1, int(round(sw * ratio)))
    nh = max(1, int(round(sh * ratio)))
    resized = src_img.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = (cw - nw) // 2
    oy = (ch - nh) // 2
    base.paste(resized, (ox, oy), resized)

    if round_clip:
        mask = Image.new("L", (cw, ch), 0)
        draw = ImageDraw.Draw(mask)
        draw.ellipse([0, 0, cw - 1, ch - 1], fill=255)
        out = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        out.paste(base, (0, 0), mask)
        return out
    return base


def apply_app_icons(app_dir: str, raw_img: Image.Image):
    clean_img, bg_rgb = clean_corners_and_sample_bg(raw_img)
    bg_hex = "#{:02X}{:02X}{:02X}".format(*bg_rgb)
    bg_opaque = (*bg_rgb, 255)

    for root in (GIT_ROOT, WORK_ROOT):
        res_dir = os.path.join(root, app_dir, "android", "app", "src", "main", "res")
        pub_dir = os.path.join(root, app_dir, "public")
        if not os.path.exists(res_dir):
            continue

        # 1. Update adaptive icon background color
        bg_xml_path = os.path.join(res_dir, "values", "ic_launcher_background.xml")
        os.makedirs(os.path.dirname(bg_xml_path), exist_ok=True)
        with open(bg_xml_path, "w", encoding="utf-8") as f:
            f.write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{bg_hex}</color>\n</resources>\n')

        # 2. Generate mipmap-* launcher & adaptive foreground icons
        for density, (base_sz, fg_sz) in DENSITIES.items():
            d_dir = os.path.join(res_dir, density)
            os.makedirs(d_dir, exist_ok=True)

            launcher_sq = composite_centered(bg_opaque, clean_img, (base_sz, base_sz), 0.90, round_clip=False)
            launcher_sq.convert("RGB").save(os.path.join(d_dir, "ic_launcher.png"), format="PNG")

            launcher_rnd = composite_centered(bg_opaque, clean_img, (base_sz, base_sz), 0.80, round_clip=True)
            launcher_rnd.save(os.path.join(d_dir, "ic_launcher_round.png"), format="PNG")

            # Adaptive foreground sits inside 72/108 (~66.7%) safe zone so corners are never cropped
            fg_img = composite_centered((0, 0, 0, 0), clean_img, (fg_sz, fg_sz), 0.68, round_clip=False)
            fg_img.save(os.path.join(d_dir, "ic_launcher_foreground.png"), format="PNG")

        # 3. Regenerate splash.png across drawable* folders preserving exact dimensions
        for entry in os.listdir(res_dir):
            if entry == "drawable" or entry.startswith("drawable-port") or entry.startswith("drawable-land"):
                sp_path = os.path.join(res_dir, entry, "splash.png")
                if os.path.exists(sp_path):
                    with Image.open(sp_path) as existing_sp:
                        sw, sh = existing_sp.size
                    sp = composite_centered(bg_opaque, clean_img, (sw, sh), 0.42, round_clip=False)
                    sp.convert("RGB").save(sp_path, format="PNG")

        # 4. Update web public/logo.png, public/logo.webp, public/favicon.ico
        os.makedirs(pub_dir, exist_ok=True)
        web_512 = composite_centered((0, 0, 0, 0), clean_img, (512, 512), 1.0, round_clip=False)
        web_512.save(os.path.join(pub_dir, "logo.png"), format="PNG")
        web_512.save(os.path.join(pub_dir, "logo.webp"), format="WEBP", quality=92)
        web_512.save(os.path.join(pub_dir, "favicon.ico"), format="ICO", sizes=[(64, 64), (32, 32), (16, 16)])

    print(f"ICON_GEN_OK app={app_dir} bg={bg_hex}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", default="https://bharat-backend-ccd0.onrender.com/api")
    parser.add_argument("--customer-logo", default="")
    parser.add_argument("--seller-logo", default="")
    args = parser.parse_args()

    cust_img = load_image(args.customer_logo, f"{args.api.rstrip('/')}/customer/logo/customer.png")
    sell_img = load_image(args.seller_logo, f"{args.api.rstrip('/')}/customer/logo/seller.png")

    apply_app_icons("client-customer", cust_img)
    apply_app_icons("client-seller", sell_img)


if __name__ == "__main__":
    main()
