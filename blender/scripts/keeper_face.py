"""Sculpt Silver's game face in head-local coordinates (X right, Y up, Z forward)."""

from math import cos, exp, hypot, pi, sin, sqrt

from mathutils import Vector
from mathutils.bvhtree import BVHTree


def smooth(x, low, high):
    t = min(1, max(0, (x - low) / (high - low)))
    return t * t * (3 - 2 * t)


def bell(t):
    return exp(-t * t)


# Eye coordinates are measured in the plane facing the game camera.
# Share a smooth socket between the cheek and both expressions.
normal = Vector((0, .45, .893)).normalized()


def socket(u, v, side):
    return -.018 - .076 * u - .097 * v - .012 * side - .018 * u * u


def sculpt(name, point, color):
    x, y, z = point
    if name.startswith('Ear'):
        side = 1 if x > 0 else -1
        top = .850 if side > 0 else .867
        height = smooth(y, .27, .88)
        # Widen and lower the last section around the ear's sloping centre line.
        t = max(0, 1 - (top - y) / .225)
        width = 1 + .48 * t * t
        axis = side * (.72 - .27 * (top - y))
        depth = -.274 - .019 * side + .56 * (top - y)
        return Vector((
            axis + (x - axis) * width + .034 * height * side - .065 * (1 - height) * side,
            y - .057 * t ** 3 - .025 * height,
            (depth + (z - depth) * width) * 1.13 + .05 * side * (x - side * .5),
        ))

    # Move the nose, lips and chin with the underlying mask.
    a = abs(x - .025)
    cheek = bell((a - .62) / .32) * bell((y + .125) / .29)
    pad = bell((a - .16) / .228) * bell((y + .025) / .162)
    jaw = bell((y + .225) / .224) * bell(a / .48)
    orbit = bell((a - .35) / .24) * bell((y - .2) / .17)
    relief = (
        .119 * jaw + .036 * pad + .044 * cheek - .021 * orbit
        + .042 * bell((a - .31) / .205) * bell((y + .072) / .151)
        + .058 * bell((y - .42) / .21) - .015 * bell((y - .095) / .13)
        + .021 * bell((y - .07) / .087) * bell(a / .1)
    )
    if name == 'Mask':
        silver = .32 * smooth(y, -.25, .54) + .28 * (1 - smooth(z, -.48, .5)) + .084 * cheek - .07 * pad
        tint = color.lerp(Vector((.29, .32, .36)), silver) * (1 - .21 * orbit)
        if y > .35 and z > .22:
            tint = tint.lerp(Vector((.56, .57, .56)), .28)
        cream = min(.38, (pad + jaw) * .32) * smooth(z, .32, .61) * (1 - smooth(y, .035, .2))
        color[:] = tint.lerp(Vector((.94, .91, .86)), cream)
    # Taper the broad lower cheeks and give the chin room below the muzzle.
    chin = smooth(-y, .09, .52)
    p = Vector((
        x * (.85 + .075 * smooth(y, -.4, .45)),
        y - .014 * cheek - .018 * jaw - .042 * chin,
        z * .932 + smooth(z, .1, .68) * (relief + .046 * chin),
    ))
    if name == 'Mask' and p.z > .3:
        u = (abs(p.x - .023) - .362) / .203
        v = ((p.y - .195) * normal.z - (p.z - .70) * normal.y) / .203
        weight = 1 - smooth(hypot(u, v), .98, 1.55)
        depth = (p.z - .70) / normal.z
        p += normal * weight * (socket(u, v, 1 if p.x > .023 else -1) - depth)
    return p


def tube(mesh, path, radius, color):
    verts, faces, colors = mesh
    sides = 6
    for i, p in enumerate(path):
        tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        up = tangent.cross(Vector((0, 0, 1))).normalized()
        front = up.cross(tangent)
        start = len(verts)
        for j in range(sides):
            angle = 2 * pi * j / sides
            verts.append(p + radius * (up * cos(angle) + front * sin(angle)))
            colors.append(color)
            if i:
                a, b = start + j, start + (j + 1) % sides
                faces.append((a - sides, b - sides, b, a))


def iris(u, v, side, curious):
    x = (u + .065) * side
    y = v - (.035 if curious else -.115)
    pupil = hypot(x / (.715 if curious else .47), y / (.76 if curious else .61))
    gold = Vector((.92, .62, .18)).lerp(Vector((.23, .115, .035)), smooth(v, -.8, .65))
    dark = Vector((.024, .013, .012))
    color = dark.lerp(gold, smooth(pupil, .95, 1.06) * (1 - smooth(hypot(u, v), .88, .99)))
    glint = 1 - smooth(hypot(x + .25, y - .22), .12, .20)
    spark = 1 - smooth(hypot(x - .22, y + .19), .035, .10)
    return color.lerp(Vector((1, .99, .94)), max(glint, spark))


def details(head):
    surface = BVHTree.FromPolygons(head[0], head[1], all_triangles=True)

    def depth(x, y):
        hit, _, _, _ = surface.ray_cast((x, y, 2), (0, 0, -1))
        return hit.z

    for side in (-1, 1):
        for k in range(4):
            x, y = .025 + side * (.17 + .012 * k), .014 - .032 * k
            z = depth(x, y)
            end = Vector((.025 + side * (1.12 - .058 * k), y + .055 - .061 * k, z + .073))
            start = Vector((x, y, z))
            control = Vector((.025 + .5 * side, y + .07, z + .13))
            path = [start.lerp(control, t).lerp(control.lerp(end, t), t) for t in (i / 12 for i in range(13))]
            tube(head, path, .0034 - .00038 * k, Vector((1, 1, .99)))

    for name in ('Eyes', 'Curious'):
        curious = name == 'Curious'
        verts, faces, colors = mesh = ([], [], [])
        columns, rows = 48, 28
        for side in (-1, 1):
            lids = [[], []]
            for i in range(columns + 1):
                u = 2 * i / columns - 1
                h = sqrt(1 - u * u)
                x = .023 + side * (.362 + .203 * u)
                tilt = 0 if curious else .12 * u
                low = -(.94 if curious else .72) * h
                high = (.94 if curious else .29) * h
                for j in range(rows + 1):
                    t = j / rows
                    v = low + (high - low) * t + tilt
                    origin = Vector((x, .195 + .203 * v / normal.z, .70))
                    bulge = .026 * (1 - u * u) * 4 * t * (1 - t)
                    point = origin + normal * (socket(u, v, side) + .012 + bulge)
                    n = len(verts)
                    verts.append(point)
                    colors.append(iris(u, v, side, curious))
                    if j in (0, rows):
                        lids[j // rows].append(verts[-1])
                    if i and j:
                        face = (n - rows - 2, n - 1, n, n - rows - 1)
                        faces.append(face if side > 0 else face[::-1])
            for path, radius in zip(lids, (.011, .011) if curious else (.008, .014)):
                tube(mesh, path, radius, Vector((.036, .021, .014)))
        yield name, mesh
