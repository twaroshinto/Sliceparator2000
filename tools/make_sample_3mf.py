#!/usr/bin/env python3
"""Tworzy dwa przykładowe projekty 3MF w strukturze Bambu Studio (do testów Slicer Diff).

Użycie: python3 tools/make_sample_3mf.py KATALOG_WYJŚCIOWY
Zawierają ustawienia i prostą geometrię (kostka + modyfikator), ale nie są pełnymi projektami dla slicera.
"""
import json
import struct
import sys
import zipfile
import zlib
from pathlib import Path


def png(w=64, h=64, rgb=(0, 174, 66)):
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


BASE = {
    "version": "02.04.00.70", "from": "project",
    "printer_settings_id": "Bambu Lab X1 Carbon 0.4 nozzle", "printer_model": "Bambu Lab X1 Carbon",
    "nozzle_diameter": ["0.4"], "print_settings_id": "0.20mm Standard @BBL X1C",
    "layer_height": "0.2", "wall_loops": "2", "sparse_infill_density": "15%", "outer_wall_speed": "200",
    "outer_wall_acceleration": "5000", "enable_support": "0", "brim_type": "auto_brim",
    "machine_max_acceleration_x": ["20000", "20000"],
    "filament_settings_id": ["Bambu PLA Basic @BBL X1C", "Bambu PETG HF @BBL X1C"],
    "filament_type": ["PLA", "PETG"], "filament_colour": ["#FFFFFF", "#FF0000"],
    "nozzle_temperature": ["220", "245"], "slow_down_layer_time": ["8", "6"],
    "different_settings_to_system": ["outer_wall_speed", "", "", ""],
}

def box_mesh(x0, y0, z0, x1, y1, z1, oid):
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    # vertex index = x + 2*y + 4*z (0/1 each); outward CCW triangles
    f = [(0, 2, 3), (0, 3, 1), (4, 5, 7), (4, 7, 6), (0, 1, 5), (0, 5, 4),
         (2, 6, 7), (2, 7, 3), (0, 4, 6), (0, 6, 2), (1, 3, 7), (1, 7, 5)]
    vs = "".join(f'<vertex x="{a}" y="{b}" z="{c}"/>' for a, b, c in v)
    ts = "".join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>' for a, b, c in f)
    return f'<object id="{oid}" type="model"><mesh><vertices>{vs}</vertices><triangles>{ts}</triangles></mesh></object>'


SUB_MODEL = ('<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" '
             'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>'
             + box_mesh(-10, -10, -10, 10, 10, 10, 1) + box_mesh(-12, -12, 4, 12, 12, 12, 2)
             + "</resources></model>")

ROOT_MODEL = """<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"
  xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06">
 <resources>
  <object id="2" type="model">
   <components>
    <component p:path="/3D/Objects/object_1.model" objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>
    <component p:path="/3D/Objects/object_1.model" objectid="2" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>
   </components>
  </object>
 </resources>
 <build>
  <item objectid="2" transform="1 0 0 0 1 0 0 0 1 128 128 10" printable="1"/>
 </build>
</model>
"""

RELS = ('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>'
        '</Relationships>')

MODEL = """<?xml version="1.0" encoding="UTF-8"?>
<config>
  <object id="2">
    <metadata key="name" value="Kostka"/>
    <metadata key="extruder" value="{ext}"/>
    {obj_ov}
    <part id="1" subtype="normal_part">
      <metadata key="name" value="Kostka"/>
      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
    </part>
    <part id="2" subtype="modifier_part">
      <metadata key="name" value="Modyfikator - góra"/>
      <metadata key="sparse_infill_density" value="50%"/>
    </part>
  </object>
  <plate>
    <metadata key="plater_id" value="1"/>
    <metadata key="plater_name" value="testowa"/>
    <metadata key="curr_bed_type" value="{bed}"/>
    <metadata key="thumbnail_file" value="Metadata/plate_1.png"/>
    <model_instance>
      <metadata key="object_id" value="2"/>
      <metadata key="instance_id" value="0"/>
    </model_instance>
  </plate>
</config>
"""

SLICE = """<?xml version="1.0" encoding="UTF-8"?>
<config><plate><metadata key="index" value="1"/><metadata key="prediction" value="{t}"/>
<metadata key="weight" value="12.5"/>{warn}</plate></config>
"""


def write(path, settings, ext, obj_ov, bed, t, warn, color):
    ov = "\n    ".join(f'<metadata key="{k}" value="{v}"/>' for k, v in obj_ov.items())
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0"?><Types/>')
        z.writestr("_rels/.rels", RELS)
        z.writestr("3D/3dmodel.model", ROOT_MODEL)
        z.writestr("3D/Objects/object_1.model", SUB_MODEL)
        z.writestr("Metadata/project_settings.config", json.dumps(settings, indent=4))
        z.writestr("Metadata/model_settings.config", MODEL.format(ext=ext, obj_ov=ov, bed=bed))
        z.writestr("Metadata/slice_info.config", SLICE.format(t=t, warn=warn))
        z.writestr("Metadata/plate_1.png", png(rgb=color), compress_type=zipfile.ZIP_STORED)
        z.writestr("Metadata/layer_config_ranges.xml",
                   '<objects><object id="1"><range min_z="10" max_z="20">'
                   '<option opt_key="layer_height">0.12</option></range></object></objects>')


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    out.mkdir(parents=True, exist_ok=True)
    write(out / "kostka_dobra.3mf", BASE, 1, {"wall_loops": "3"}, "Textured PEI Plate", 1800, "", (0, 174, 66))
    bad = dict(BASE, outer_wall_speed="320", outer_wall_acceleration="10000")
    write(out / "kostka_zla.3mf", bad, 2, {"enable_support": "1"}, "Cool Plate", 1500,
          '<warning msg="Temperatura stołu niezgodna z filamentem" level="1"/>', (200, 60, 40))
    print("zapisano:", out / "kostka_dobra.3mf", out / "kostka_zla.3mf")


if __name__ == "__main__":
    main()
