from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1200, 630
img = Image.new('RGB', (W, H), '#0b1220')
d = ImageDraw.Draw(img)
for y in range(H):
    t = y / H
    d.line([(0, y), (W, y)], fill=(int(11 + 10 * t), int(18 + 14 * t), int(32 + 30 * t)))

glow = Image.new('RGB', (W, H), '#0b1220')
gd = ImageDraw.Draw(glow)
gd.ellipse([-260, -320, 520, 300], fill=(30, 48, 86))
gd.ellipse([820, -260, 1500, 340], fill=(48, 36, 74))
glow = glow.filter(ImageFilter.GaussianBlur(120))
img = Image.blend(img, glow, 0.55)
d = ImageDraw.Draw(img)

F = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
def font(sz):
    return ImageFont.truetype(F, sz)

d.rounded_rectangle([72, 66, 140, 134], radius=18, fill=(245, 196, 81))
d.text((106, 100), "O", font=font(42), fill=(18, 32, 58), anchor="mm", stroke_width=1, stroke_fill=(18, 32, 58))
d.text((158, 74), "OPIc 랩", font=font(30), fill=(233, 238, 251), stroke_width=1, stroke_fill=(233, 238, 251))
d.text((158, 112), "무료 · 실전 모의고사 · 등급별 분석", font=font(19), fill=(154, 171, 201))

d.text((72, 196), "OPIc 실전 모의고사", font=font(70), fill=(255, 255, 255), stroke_width=2, stroke_fill=(255, 255, 255))
d.text((72, 282), "등급별 4영역 분석 연습기", font=font(50), fill=(245, 196, 81), stroke_width=2, stroke_fill=(245, 196, 81))
d.text((72, 368), "15문항 · 40분 · 6파트 실제 서베이 · 250+ 자체 질문", font=font(24), fill=(197, 210, 234))

chips = ["NH", "IL", "IM1", "IM2", "IM3", "IH", "AL"]
x = 72
for c in chips:
    w = 78
    on = (c == "IM3")
    d.rounded_rectangle([x, 420, x + w, 466], radius=23, fill=(245, 196, 81) if on else (23, 35, 60),
                        outline=(245, 196, 81) if on else (50, 65, 95))
    d.text((x + w / 2, 443), c, font=font(22), fill=(18, 32, 58) if on else (207, 220, 243), anchor="mm",
           stroke_width=1 if on else 0, stroke_fill=(18, 32, 58))
    x += w + 12

d.text((72, 492), "NH·IL부터 AL까지, 목표 등급 대비 부족한 항목을 자동 진단", font=font(22), fill=(154, 171, 201))

cx0, cy0, cx1, cy1 = 828, 168, 1128, 492
d.rounded_rectangle([cx0, cy0, cx1, cy1], radius=22, fill=(20, 31, 56), outline=(50, 65, 95))
d.text((cx0 + 30, cy0 + 26), "예상 등급 구간", font=font(19), fill=(154, 171, 201))
d.text((cx0 + 28, cy0 + 54), "IM2~IM3", font=font(54), fill=(245, 196, 81), stroke_width=2, stroke_fill=(245, 196, 81))
for i, (lab, val) in enumerate([("과제 수행", 62), ("문맥·내용", 58), ("정확성", 66), ("유창성", 71)]):
    yy = cy0 + 138 + i * 44
    d.text((cx0 + 30, yy), lab, font=font(17), fill=(197, 210, 234))
    d.rounded_rectangle([cx0 + 120, yy + 6, cx1 - 28, yy + 18], radius=6, fill=(22, 34, 60))
    d.rounded_rectangle([cx0 + 120, yy + 6, cx0 + 120 + (cx1 - 28 - (cx0 + 120)) * val / 100, yy + 18], radius=6,
                        fill=(79, 209, 197) if i % 2 == 0 else (110, 168, 254))

d.text((72, 556), "mkkplus1-star.github.io/opic-practice", font=font(23), fill=(122, 140, 173))
d.text((W - 72, 562), "케미테크 노트", font=font(20), fill=(122, 140, 173), anchor="ra")

img.save("og-image.png", optimize=True)
print("saved", img.size)
