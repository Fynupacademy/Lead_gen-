from build123d import *
# Pont élévateur 2 colonnes — unités : mètres. Axe X = entre colonnes, Y = profondeur, Z = haut (converti ensuite)
W = 2.6  # entraxe colonnes
H = 3.4
def column(x):
    with BuildPart() as c:
        with Locations((x, 0, 0)):
            Box(0.42, 0.34, 0.04, align=(Align.CENTER, Align.CENTER, Align.MIN))            # platine
            with Locations((0, 0, 0.04)):
                Box(0.26, 0.22, H - 0.06, align=(Align.CENTER, Align.CENTER, Align.MIN))     # fût
        fillet(c.edges().filter_by(Axis.Z).filter_by(lambda e: True), 0.012) if False else None
        with Locations((x, 0, H - 0.02)):
            Box(0.30, 0.26, 0.12, align=(Align.CENTER, Align.CENTER, Align.MIN))           # chapeau
        for dx in (-0.16, 0.16):
            for dy in (-0.12, 0.12):
                with Locations((x + dx, dy, 0.04)):
                    Cylinder(0.018, 0.02, align=(Align.CENTER, Align.CENTER, Align.MIN))   # boulons
    return c.part
frame = column(-W/2) + column(W/2)
with BuildPart() as top:
    with Locations((0, 0, H + 0.04)):
        Box(W + 0.30, 0.20, 0.10, align=(Align.CENTER, Align.CENTER, Align.MIN))          # portique
frame = frame + top.part
with BuildPart() as car:
    for sx in (-1, 1):
        x = sx * W / 2
        with Locations((x, 0, 0)):
            Box(0.34, 0.30, 0.34, align=(Align.CENTER, Align.CENTER, Align.MIN))           # chariot coulissant
        for sy in (-1, 1):
            with Locations((x, sy * 0.75, 0.12)):
                Box(0.12, 1.3, 0.10, align=(Align.CENTER, Align.CENTER, Align.MIN))        # bras
            with Locations((x, sy * 1.25, 0.22)):
                Cylinder(0.07, 0.06, align=(Align.CENTER, Align.CENTER, Align.MIN))        # patin
            with Locations((x, sy * 1.25, 0.285)):
                Cylinder(0.055, 0.04, align=(Align.CENTER, Align.CENTER, Align.MIN))       # vis du patin
carriage = car.part
for name, part in (("lift_frame", scale(frame, 1000)), ("lift_carriage", scale(carriage, 1000))):
    export_gltf(part, f"{name}.glb", binary=True, linear_deflection=4, angular_deflection=0.3)
    print(name, part.is_valid)
