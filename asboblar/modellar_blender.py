"""Blender (bpy) bilan mashina va manzara modellarini yasaydi -> web/modellar/*.glb

O'yinni o'ynash uchun kerak emas: tayyor modellar papkada bor.
Modelni o'zgartirmoqchi bo'lsangiz:  Python 3.13 da  pip install bpy  va shu faylni ishga tushiring.
O'lchamlar metrda. O'yinda mashina burni -Z tomonda, tepa +Y.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector, noise

CHIQISH = Path(__file__).resolve().parent.parent / "web" / "modellar"
RASM = Path(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1] != "-" else None      # berilsa, tekshirish uchun rasm ham chizadi

RANGLAR = {                                 # nom: (rang, metall, g'adir-budirlik)
    "rang": ((.8, .8, .8), .35, .28), "oyna": ((.03, .045, .06), .1, .06), "qora": ((.018, .018, .022), 0, .55),
    "xrom": ((.75, .75, .78), 1, .2), "chiroq": ((1, .95, .8), 0, .2), "stop": ((.75, .01, .01), 0, .25),
    "disk": ((.55, .56, .6), 1, .3), "shina": ((.02, .02, .022), 0, .9), "oq": ((.9, .9, .9), 0, .5),
    "poya": ((.16, .085, .04), 0, .95), "barg": ((.09, .22, .05), 0, .9), "kaktus": ((.08, .2, .07), 0, .8),
    "archa": ((.035, .12, .07), 0, .9), "qor": ((.9, .94, 1), 0, .7), "tosh": ((.32, .22, .16), 0, .95),
    "konus": ((.95, .2, .02), 0, .55), "bochka": ((.7, .06, .03), .3, .45), "sariq": ((.95, .6, .05), 0, .5),
}
MAT = {}


def tozala():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT.clear()


def mat(nom):
    if nom not in MAT:
        rang, metall, gadir = RANGLAR[nom]
        m = bpy.data.materials.new(nom)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*rang, 1)
        b.inputs["Metallic"].default_value = metall
        b.inputs["Roughness"].default_value = gadir
        MAT[nom] = m
    return MAT[nom]


def g(x, y, z):                             # o'yin koordinatasi -> Blender koordinatasi
    return Vector((x, -z, y))


def jism(nom, nuqta, yuz, matlar, yuz_mat=None, silliq=True):
    me = bpy.data.meshes.new(nom)
    me.from_pydata(nuqta, [], yuz)
    for m in matlar:
        me.materials.append(mat(m))
    for i, p in enumerate(me.polygons):
        p.material_index = yuz_mat[i] if yuz_mat else 0
        p.use_smooth = silliq
    o = bpy.data.objects.new(nom, me)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return o


def modifikator(o, tur, **k):
    m = o.modifiers.new(tur, tur)
    for a, b in k.items():
        setattr(m, a, b)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def loft(nom, halqalar, matlar, tanla, daraja=2):
    """Yarim kesimlarni (x>=0) ko'zgu qilib, bir-biriga ulab, silliq jism yasaydi."""
    toliq = []
    for z, yarim in halqalar:                # birinchi va oxirgi nuqta o'rtada (x=0) yotadi
        toliq.append([g(x, y, z) for x, y in yarim] + [g(-x, y, z) for x, y in reversed(yarim[1:-1])])
    n = len(toliq[0])
    nuqta = [p for h in toliq for p in h]
    yuz, ym = [], []
    for s in range(len(toliq) - 1):
        for i in range(n):
            j = (i + 1) % n
            yuz.append((s * n + i, s * n + j, (s + 1) * n + j, (s + 1) * n + i))
            yarim_i = i if i < len(halqalar[0][1]) - 1 else n - 1 - i
            ym.append(tanla(s, yarim_i))
    yuz += [tuple(range(n)), tuple(range((len(toliq) - 1) * n, len(toliq) * n))]
    ym += [tanla(-1, 0), tanla(-2, 0)]
    o = jism(nom, nuqta, yuz, matlar, ym)
    if daraja:
        modifikator(o, "SUBSURF", levels=daraja, render_levels=daraja)
    return o


def quti(nom, m, w, h, d, x, y, z, faska=.03, bur=0):
    a, b, c = w / 2, h / 2, d / 2
    n = [g(sx * a, sy * b, sz * c) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    o = jism(nom, n, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [m], silliq=False)
    if faska:
        modifikator(o, "BEVEL", width=min(faska, w / 3, h / 3, d / 3), segments=2)
    o.rotation_euler.x = bur
    o.location = g(x, y, z)
    return o


def aylanma(nom, m, profil, qirra=24, oq="x", silliq=True):
    """Profilni (masofa, radius) o'q atrofida aylantiradi: g'ildirak, bochka, konus."""
    nuqta, yuz, k = [], [], len(profil)
    for i in range(qirra):
        b = i / qirra * math.tau
        for u, r in profil:
            nuqta.append(g(u, r * math.cos(b), r * math.sin(b)) if oq == "x" else g(r * math.cos(b), u, r * math.sin(b)))
    for i in range(qirra):
        j = (i + 1) % qirra
        for s in range(k - 1):
            yuz.append((i * k + s, j * k + s, j * k + s + 1, i * k + s + 1))
    o = jism(nom, nuqta, yuz, [m], silliq=silliq)
    modifikator(o, "WELD", merge_threshold=.0005)
    return o


def birlashtir(nom, royxat):
    bpy.ops.object.select_all(action="DESELECT")
    for o in royxat:
        o.select_set(True)
    bpy.context.view_layer.objects.active = royxat[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = nom
    return o


def soyala(obyektlar, yer=True, namuna=48):
    """Cycles bilan burchak soyalarini (AO) hisoblab, nuqta ranglariga yozadi."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = namuna
    sc.cycles.device = "CPU"
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    sc.world.light_settings.distance = 1.2
    taglik = quti("taglik", "qora", 30, .1, 30, 0, -.06, 0, 0) if yer else None
    for o in obyektlar:
        a = o.data.color_attributes.new("AO", "FLOAT_COLOR", "POINT")
        o.data.color_attributes.active_color = a
        o.data.color_attributes.render_color_index = 0
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    if taglik:
        bpy.data.objects.remove(taglik)


def saqla(nom, obyektlar):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obyektlar:
        o.select_set(True)
    CHIQISH.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(CHIQISH / f"{nom}.glb"), export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=True, export_animations=False, export_texcoords=False, export_vertex_color="ACTIVE",
                              export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
    uch = sum(len(p.vertices) - 2 for o in obyektlar for p in o.data.polygons)
    print(f"{nom}: {uch} uchburchak, {(CHIQISH / f'{nom}.glb').stat().st_size // 1024} KB", flush=True)


def rasmga_ol(nom, uzoq=7.5, baland=2.6, qaray=.7):
    if not RASM:
        return
    sc = bpy.context.scene
    quti("pol", "oq", 60, .1, 60, 0, -.05, 0, 0)
    k = bpy.data.objects.new("k", bpy.data.cameras.new("k"))
    q = bpy.data.objects.new("q", bpy.data.lights.new("q", "SUN"))
    q.data.energy, q.rotation_euler = 3.5, (.8, .3, .4)
    for o in (k, q):
        sc.collection.objects.link(o)
    sc.camera = k
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .65, .8, 1)
    sc.cycles.samples, sc.cycles.use_denoising = 12, False
    sc.render.resolution_x, sc.render.resolution_y = 300, 190
    for i, (x, z) in enumerate([(.62, -.78), (.62, .78)]):
        k.location = g(x * uzoq, baland, z * uzoq)
        k.rotation_euler = (g(0, qaray, 0) - k.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = str(RASM / f"{nom}{i}.png")
        bpy.ops.render.render(write_still=True)


# ───────────── MASHINALAR ─────────────
def kesim(w, past, yelka, tepa):            # kuzovning yarim kesimi
    return [(0, past), (w * .82, past), (w * .98, past + .1), (w, (past + yelka) / 2 + .04), (w * .96, yelka), (w * .74, tepa), (0, tepa + .03)]


def tom(w, y0, wt, y1):                     # salonning yarim kesimi
    return [(0, y0 - .1), (w * .8, y0 - .1), (w, y0), (wt, y1 - .1), (wt * .78, y1), (0, y1 + .02)]


#   stansiyalar: (z, yarim eni, pasti, yelkasi, tepasi)
TURLAR = {
    "sport": dict(
        kuzov=[(-2.36, .72, .3, .46, .5), (-2.25, .9, .24, .54, .6), (-1.95, 1.0, .2, .78, .7), (-1.45, 1.06, .2, .99, .78), (-.85, 1.0, .2, .84, .86),
               (0, .99, .2, .78, .9), (.8, 1.02, .2, .88, .94), (1.45, 1.09, .2, 1.02, .97), (2.0, 1.04, .26, .92, .98), (2.25, .96, .36, .86, .95), (2.32, .86, .44, .78, .88)],
        salon=[(-1.0, .78, .84, .55, .87), (-.2, .84, .88, .58, 1.26), (.05, .85, .9, .6, 1.29), (.55, .84, .92, .58, 1.27), (.65, .83, .92, .57, 1.25), (1.75, .7, .94, .5, .98)],
        gildirak=.41, eni=.34, oq=(-1.45, 1.42), iz=.93, tom=(1, 2, 3)),
    "klassik": dict(
        kuzov=[(-2.38, .86, .42, .74, .8), (-2.32, .94, .34, .8, .88), (-1.9, .99, .28, .92, .95), (-1.45, 1.02, .27, 1.0, .98), (-.7, .98, .27, .9, 1.0),
               (.2, .98, .27, .92, 1.0), (1.0, 1.0, .27, .97, 1.02), (1.5, 1.04, .27, 1.04, 1.02), (2.1, .98, .34, .94, 1.0), (2.36, .94, .42, .9, .98), (2.4, .9, .5, .86, .92)],
        salon=[(-.72, .82, .98, .66, 1.0), (-.12, .84, .99, .64, 1.4), (.1, .84, 1, .65, 1.44), (.75, .84, 1, .64, 1.43), (.9, .84, 1, .63, 1.41), (1.75, .78, 1, .6, 1.04)],
        gildirak=.42, eni=.32, oq=(-1.48, 1.45), iz=.9, tom=(1, 2, 3)),
    "jip": dict(
        kuzov=[(-2.15, .86, .62, 1.0, 1.08), (-2.1, .93, .55, 1.06, 1.16), (-1.8, .98, .5, 1.1, 1.22), (-1.3, 1.0, .5, 1.12, 1.25), (-.6, 1.0, .5, 1.14, 1.28),
               (.2, 1.0, .5, 1.16, 1.28), (1.0, 1.0, .5, 1.16, 1.28), (1.5, 1.0, .5, 1.16, 1.28), (2.0, .98, .55, 1.14, 1.27), (2.12, .94, .62, 1.1, 1.24)],
        salon=[(-.72, .9, 1.24, .8, 1.27), (-.42, .91, 1.25, .8, 1.82), (-.25, .91, 1.25, .81, 1.88), (.8, .91, 1.25, .81, 1.89), (.98, .91, 1.25, .81, 1.89), (1.85, .91, 1.25, .8, 1.86), (2.05, .9, 1.25, .78, 1.7)],
        gildirak=.52, eni=.36, oq=(-1.35, 1.35), iz=.95, tom=(1, 2, 3, 4)),
}


def mashina(tur):
    tozala()
    t = TURLAR[tur]
    kuzov = loft("kuzov", [(z, kesim(*q)) for z, *q in t["kuzov"]], ["rang", "qora"], lambda s, i: 1 if i == 0 else 0)
    r = t["gildirak"]
    for z in t["oq"]:                        # g'ildirak o'yiqlari
        for s in (-1, 1):
            o = aylanma("kesgich", "qora", [(s * .62, 0), (s * .62, r + .07), (s * 1.6, r + .07), (s * 1.6, 0)], 32)
            o.location = g(0, r, z)
            bpy.ops.object.transform_apply(location=True)
            m = kuzov.modifiers.new("b", "BOOLEAN")
            m.operation, m.object, m.solver = "DIFFERENCE", o, "EXACT"
            m.material_mode = "TRANSFER"
            bpy.context.view_layer.objects.active = kuzov
            bpy.ops.object.modifier_apply(modifier="b")
            bpy.data.objects.remove(o)
    T = t["tom"]
    salon = loft("salon", [(z, tom(*q)) for z, *q in t["salon"]], ["oyna", "rang", "qora"],
                 lambda s, i: 1 if (s in T and i >= 3) or (s == 3 and i == 2) else 0)
    q = [kuzov, salon]
    if tur == "sport":
        for s in (-1, 1):
            q += [quti("fara", "chiroq", .36, .07, .16, s * .68, .6, -2.18, .025, -.25), quti("ust", "qora", .06, .3, .16, s * .66, 1.08, 2.05),
                  quti("quvur", "xrom", .16, .1, .12, s * .5, .4, 2.32, .04), quti("havo", "qora", .1, .22, .5, s * 1.03, .62, .72, .04),
                  quti("kozgu", "rang", .2, .11, .12, s * .92, .97, -.5, .04)]
        q += [quti("qanot", "rang", 2.0, .05, .4, 0, 1.25, 2.1, .02, -.12), quti("lab", "qora", 1.8, .05, .3, 0, .2, -2.2, .02),
              quti("stop", "stop", 1.55, .06, .06, 0, .84, 2.3, .02), quti("diff", "qora", 1.3, .2, .2, 0, .36, 2.27), quti("panjara", "qora", 1.0, .13, .1, 0, .38, -2.33)]
    elif tur == "klassik":
        for s in (-1, 1):
            q += [quti("stop", "stop", .5, .13, .06, s * .58, .84, 2.42, .02), quti("yol", "qora", .26, .012, 1.5, s * .3, 1.012, -1.5, .004),
                  quti("quvur", "xrom", .12, .1, .16, s * .55, .36, 2.38, .04), quti("kozgu", "xrom", .2, .1, .1, s * .92, 1.06, -.45, .04)]
            for x in (.5, .73):
                f = aylanma("fara", "chiroq", [(-.03, .0), (-.03, .1), (.03, .1), (.03, 0)], 20)
                f.rotation_euler.z = math.pi / 2
                f.location = g(s * x, .72, -2.46)
                q.append(f)
        q += [quti("panjara", "qora", 1.72, .26, .1, 0, .72, -2.42), quti("bamper", "xrom", 1.86, .12, .12, 0, .52, -2.47, .04),
              quti("bamper2", "xrom", 1.86, .12, .12, 0, .55, 2.42, .04), quti("skup", "qora", .5, .09, .5, 0, 1.03, -1.3, .04)]
    else:
        for s in (-1, 1):
            f = aylanma("fara", "chiroq", [(-.03, 0), (-.03, .13), (.04, .12), (.04, 0)], 20)
            f.rotation_euler.z = math.pi / 2
            f.location = g(s * .66, 1.0, -2.14)
            q += [f, quti("stop", "stop", .13, .3, .06, s * .76, 1.0, 2.14, .02), quti("zina", "qora", .22, .07, 1.5, s * 1.03, .5, 0),
                  quti("kozgu", "qora", .2, .2, .1, s * .98, 1.38, -.55, .04), quti("reyka", "qora", .06, .06, 2.1, s * .66, 1.9, .8, .02)]
            for z in t["oq"]:                 # qora qanotlar
                q.append(aylanma("arka", "qora", [(s * .9, r + .09), (s * .9, r + .15), (s * 1.08, r + .13), (s * 1.08, r + .08)], 32))
                q[-1].location = g(0, r, z)
        for x in (-.54, -.18, .18, .54):
            q.append(quti("chiroq", "chiroq", .22, .13, .08, x, 1.97, -.3, .03))
        q += [quti("yog'och", "qora", 1.5, .07, .12, 0, 1.92, -.24, .02), quti("panjara", "qora", .9, .26, .06, 0, .98, -2.14), quti("bamper", "qora", 1.95, .2, .22, 0, .66, -2.2, .05),
              quti("bamper2", "qora", 1.9, .18, .2, 0, .66, 2.18, .05)]
        z = aylanma("zapas", "shina", [(-.12, .2), (-.12, .36), (-.08, .42), (.08, .42), (.12, .36), (.12, .2), (.1, 0)], 24)
        z.rotation_euler.z = math.pi / 2
        z.location = g(0, 1.12, 2.24)
        q.append(z)
    quvur = [o for o in q if o.name.startswith("arka")]        # o'yiqdan oshgan pastki yarmini kesamiz
    for o in quvur:
        me = o.data
        for v in me.vertices:
            v.co.z = max(v.co.z, -.12)
    kuzov = birlashtir("kuzov", q)

    e = t["eni"] / 2
    g1 = [aylanma("shina", "shina", [(-e, r * .66), (-e, r * .9), (-e * .8, r), (e * .8, r), (e, r * .9), (e, r * .66)], 32),
          aylanma("gardish", "disk", [(-e, r * .66), (e * .95, r * .67), (e * .8, r * .6), (-e * .2, r * .58)], 32),
          aylanma("tormoz", "qora", [(-e * .2, r * .6), (-e * .1, 0)], 24), aylanma("markaz", "disk", [(e * .2, r * .2), (e * .8, r * .15), (e * .82, 0)], 16)]
    for i in range(5 if tur == "sport" else 6 if tur == "jip" else 8):     # kegaylar
        n = 5 if tur == "sport" else 6 if tur == "jip" else 8
        k = quti("kegay", "disk", e * .35, r * .5, r * (.2 if n < 8 else .1), 0, 0, 0, .012)
        k.data.transform(k.matrix_basis)
        k.matrix_basis.identity()
        for v in k.data.vertices:
            v.co += Vector((e * .62, 0, r * .36))
        k.rotation_euler.x = i / n * math.tau
        g1.append(k)
    gil = birlashtir("gildirak", g1)
    # AO uchun g'ildiraklarni joyiga qo'yib turamiz
    nusxa = []
    for z in t["oq"]:
        for s in (-1, 1):
            o = gil.copy()
            bpy.context.collection.objects.link(o)
            o.location = g(s * t["iz"], r, z)
            o.rotation_euler.z = math.pi if s < 0 else 0
            nusxa.append(o)
    gil.location = g(0, 30, 0)
    soyala([kuzov, gil])
    gil.location = (0, 0, 0)
    saqla(tur, [kuzov, gil])
    gil.location = g(0, -30, 0)
    rasmga_ol(tur)


# ───────────── MANZARA ─────────────
def tosh(nom, m, r, y, daraja=2, kuch=.35, urug=0, yassi=1.0, x=0, z=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=daraja, radius=1)
    o = bpy.context.object
    for v in o.data.vertices:
        n = noise.noise(v.co * 1.6 + Vector((urug * 7.1, 0, 0)))
        v.co = v.co * r * (1 + kuch * n)
        v.co.z *= yassi
    o.data.materials.append(mat(m))
    for p in o.data.polygons:
        p.use_smooth = False
    o.location = g(x, y, z)
    o.name = nom
    return o


def manzara(nom, yasash, **k):
    tozala()
    o = birlashtir(nom, yasash())
    soyala([o], namuna=32)
    saqla(nom, [o])
    rasmga_ol(nom, **k)


def daraxt():
    q = [aylanma("poya", "poya", [(0, .34), (.5, .24), (2.4, .18), (3.6, .1)], 8, "y")]
    for i, (x, y, z, r) in enumerate([(0, 4.6, 0, 1.7), (1.0, 3.9, .4, 1.15), (-.95, 4.0, -.4, 1.2), (.1, 3.8, -1.0, 1.1), (-.2, 4.0, 1.05, 1.1), (.1, 5.7, .1, 1.1)]):
        q.append(tosh("barg", "barg", r, y, 2, .5, i, .85, x, z))
    return q


def archa():
    q = [aylanma("poya", "poya", [(0, .28), (1.6, .2)], 8, "y")]
    for i in range(5):
        r, y = 2.0 - i * .37, 1.1 + i * 1.25
        for m, dy, k in (("archa", 0, 1), ("qor", .16, .86)):
            o = aylanma("qavat", m, [(y + dy, r * k), (y + dy + 1.0, r * .45 * k), (y + dy + 1.9, .02)], 11, "y", False)
            for j, v in enumerate(o.data.vertices):
                b = math.atan2(v.co.y, v.co.x)
                d = 1 + .13 * math.sin(b * 5 + i * 2)
                v.co.x *= d
                v.co.y *= d
            q.append(o)
    return q


def kaktus():
    def ustun(x, z, r, y0, y1):
        o = aylanma("k", "kaktus", [(y0, r * .8), (y0 + .2, r), (y1 - r, r), (y1 - r * .35, r * .75), (y1, .02)], 16, "y")
        for i, v in enumerate(o.data.vertices):                       # qovurg'alar
            if (round(math.atan2(v.co.y, v.co.x) / math.tau * 16)) % 2:
                v.co.x *= .84
                v.co.y *= .84
        o.location = g(x, 0, z)
        return o
    q = [ustun(0, 0, .5, -.3, 6.4), ustun(1.5, 0, .32, 2.7, 5.2), ustun(-1.4, 0, .3, 2.0, 4.1)]
    for s, y in ((1, 2.9), (-1, 2.2)):
        a = aylanma("qol", "kaktus", [(0, .28), (1.35, .3)], 12, "x")
        a.location = g(0 if s > 0 else -1.35, y, 0)
        q.append(a)
    return q


def konus():
    return [quti("tag", "konus", .7, .06, .7, 0, .03, 0, .015), aylanma("k", "konus", [(.05, .27), (.32, .19)], 16, "y"),
            aylanma("k", "oq", [(.32, .19), (.52, .127)], 16, "y"), aylanma("k", "konus", [(.52, .127), (.78, .045), (.8, .0)], 16, "y")]


def bochka():
    p = [(0, 0), (0, .38), (.05, .4), (.36, .4), (.39, .425), (.42, .4)]
    return [aylanma("b", "bochka", p, 20, "y"), aylanma("b", "oq", [(.42, .4), (.72, .4)], 20, "y"),
            aylanma("b", "bochka", [(.72, .4), (.75, .425), (.78, .4), (1.09, .4), (1.14, .38), (1.1, .34), (1.1, 0)], 20, "y")]


def shinalar():
    q = []
    for i in range(3):
        y = .16 + i * .3
        q.append(aylanma("s", ["shina", "oq", "shina"][i], [(y - .14, .26), (y - .14, .44), (y - .08, .52), (y + .08, .52), (y + .14, .44), (y + .14, .26), (y - .14, .26)], 20, "y"))
    return q


def qoya():
    return [tosh("q", "tosh", 1.6, .5, 3, .8, 3, .8), tosh("q", "tosh", .9, .3, 2, .8, 5, .8, 1.6, .5)]


MANZARA = {                                 # nom: (yasovchi, rasm uchun kamera)
    "daraxt": (daraxt, 13, 5, 3), "archa": (archa, 15, 5, 4), "kaktus": (kaktus, 14, 4, 3), "qoya": (qoya, 8, 3, .5),
    "konus": (konus, 2.5, 1.2, .4), "bochka": (bochka, 3, 1.5, .5), "shinalar": (shinalar, 3, 1.5, .4),
}
for nom in sys.argv[2:] or [*TURLAR, *MANZARA]:      # nom berilsa, faqat o'sha model yasaladi
    if nom in TURLAR:
        mashina(nom)
    else:
        yasash, uzoq, baland, qaray = MANZARA[nom]
        manzara(nom, yasash, uzoq=uzoq, baland=baland, qaray=qaray)
