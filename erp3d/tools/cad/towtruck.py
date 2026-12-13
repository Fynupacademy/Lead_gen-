"""Dépanneuse à plateau basculant (mm, avant = +X, sol z=0). Pièces nommées : le moteur 3D anime « bed », « beaconA/B », « wheel_* »."""
import build123d as bd
from cad import model


def blk(label, color, cx, cy, cz, dx, dy, dz, fil=0.0):
    p = bd.Pos(cx, cy, cz) * bd.Box(dx, dy, dz)
    if fil:
        p = bd.fillet(p.edges(), min(fil, min(dx, dy, dz) * 0.45))
    p.label = label
    p.color = color
    return p


def wheel(label, x, y):
    ax = bd.Rot(90, 0, 0)
    tyre = bd.fillet((ax * bd.Cylinder(520, 360)).edges(), 70)
    rim = ax * bd.Cylinder(300, 372)
    hub = ax * bd.Cylinder(110, 400)
    bolts = [bd.Pos(250 * bd.cos(a * 0.0174533), 0, 250 * bd.sin(a * 0.0174533)) * (ax * bd.Cylinder(22, 410)) for a in range(0, 360, 72)]
    tyre.label, tyre.color = "tyre", "#15171b"
    rim.label, rim.color = "rim", "#c9d1d8"
    hub.label, hub.color = "hub", "#6b7480"
    for b in bolts:
        b.label, b.color = "bolt", "#3a444f"
    c = bd.Compound(children=[tyre, rim, hub] + bolts)
    c.label = label
    return bd.Pos(x, y, 520) * c


@model
def towtruck():
    WH, DK, SIL = "#f4f6f8", "#2b3440", "#c9d1d8"
    parts = [blk("chassis", DK, 0, 0, 680, 6000, 1700, 240, 40)]
    # cabine : bas arrondi + habitacle vitré
    parts += [blk("cab_low", WH, 2150, 0, 1450, 1900, 2050, 700, 160),
              blk("cab_up", WH, 1900, 0, 2250, 1500, 1960, 900, 200),
              blk("stripe", "#e5412a", 2150, 0, 1450, 1910, 2060, 150, 20),
              blk("windshield", "#1d2c3a", 2655, 0, 2300, 40, 1600, 640, 20),
              blk("window_l", "#1d2c3a", 1850, 985, 2300, 900, 30, 600, 15), blk("window_r", "#1d2c3a", 1850, -985, 2300, 900, 30, 600, 15),
              blk("bumper", "#3a444f", 3160, 0, 760, 170, 2000, 260, 60), blk("grille", "#14171b", 3120, 0, 1500, 40, 900, 260, 20),
              blk("headlight_l", "#fff2c0", 3125, 700, 1450, 40, 380, 170, 15), blk("headlight_r", "#fff2c0", 3125, -700, 1450, 40, 380, 170, 15),
              blk("mirror_l", DK, 2550, 1180, 2200, 140, 40, 300, 10), blk("mirror_r", DK, 2550, -1180, 2200, 140, 40, 300, 10),
              blk("lightbar", "#2b3036", 1900, 0, 2760, 420, 1500, 120, 25),
              blk("beaconA", "#ffa000", 1900, -450, 2870, 300, 500, 110, 25), blk("beaconB", "#ffa000", 1900, 450, 2870, 300, 500, 110, 25)]
    for s in (1, -1):
        parts.append(blk("mudguard_r", "#2b3440", -1750, s * 1030, 1085, 2450, 440, 40, 18))
        parts.append(blk("step", "#3a444f", 1250, s * 1060, 950, 600, 200, 40, 10))
    stack = bd.Pos(1050, 1000, 1850) * bd.Cylinder(60, 2100)
    stack.label, stack.color = "exhaust", SIL
    parts.append(stack)
    tank = bd.Pos(0, 0, 430) * (bd.Rot(90, 0, 0) * bd.Cylinder(240, 1500))
    tank.label, tank.color = "tank", "#6b7480"
    parts.append(tank)
    # plateau (animé)
    bed = [blk("deck", "#39424e", -1000, 0, 870, 4000, 2100, 140, 30),
           blk("rail_l", "#e5412a", -1000, 1000, 1050, 4000, 100, 220, 30), blk("rail_r", "#e5412a", -1000, -1000, 1050, 4000, 100, 220, 30),
           blk("headboard", "#39424e", -80, 0, 1250, 140, 2100, 600, 40),
           blk("stripe_back", "#ffc400", -2980, 0, 1000, 40, 2100, 90, 10)]
    winch = bd.Pos(-200, 0, 1100) * (bd.Rot(90, 0, 0) * bd.Cylinder(110, 1300))
    winch.label, winch.color = "winch", SIL
    bed.append(winch)
    for k in range(5):
        r = blk("strap_%d" % k, "#d9382c", -2400 + k * 500, 0, 945, 60, 1900, 20, 5)
        bed.append(r)
    bd_ = bd.Compound(children=bed)
    bd_.label = "bed"
    parts.append(bd_)
    for lbl, x in (("wheel_f", 2300), ("wheel_r1", -1200), ("wheel_r2", -2300)):
        for s in (1, -1):
            parts.append(wheel(lbl, x, s * 1030))
    return bd.Compound(children=parts)


if __name__ == "__main__":
    h = towtruck()
