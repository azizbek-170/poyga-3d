"""Eski videokartalar uchun modellarning yengil nusxasini yasaydi (PAST sifat).
Ishlatish: python yengil_modellar.py sport klassik jip daraxt archa kaktus qoya konus bochka shinalar"""
import sys
from pathlib import Path
import bpy

ULUSH = {"daraxt": .22, "archa": .4, "kaktus": .35, "qoya": .35, "konus": .15, "bochka": .3, "shinalar": .2}      # uchburchaklarning qancha qismi qoladi
PAPKA = Path(__file__).resolve().parent.parent / "web" / "modellar"
for nom in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(PAPKA / f"{nom}.glb"))
    soni = 0
    for o in [o for o in bpy.data.objects if o.type == "MESH"]:
        bpy.context.view_layer.objects.active = o
        b = o.modifiers.new("payvand", "WELD")
        b.merge_threshold = .0005
        d = o.modifiers.new("kamaytir", "DECIMATE")
        d.ratio = ULUSH[nom] if nom in ULUSH else .3 if o.name.startswith("kuzov") else .22
        bpy.ops.object.modifier_apply(modifier="payvand")
        bpy.ops.object.modifier_apply(modifier="kamaytir")
        if o.data.has_custom_normals:
            with bpy.context.temp_override(object=o, active_object=o):
                bpy.ops.mesh.customdata_custom_splitnormals_clear()
        o.data.shade_smooth()
        with bpy.context.temp_override(object=o, active_object=o, selected_editable_objects=[o]):
            bpy.ops.object.shade_smooth_by_angle(angle=.7)
        soni += sum(len(p.vertices) - 2 for p in o.data.polygons)
    yol = PAPKA / f"{nom}_past.glb"
    bpy.ops.export_scene.gltf(filepath=str(yol), export_format="GLB", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False, export_animations=False)
    print(nom, soni, "uchburchak", yol.stat().st_size // 1024, "KB")
