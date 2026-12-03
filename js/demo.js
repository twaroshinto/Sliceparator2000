/* Example data (made up, but in Bambu Studio's structure) — to try the tool without your own files. */
"use strict";
const Demo = (() => {
  const base = {
    version: "02.04.00.70", from: "project",
    printer_settings_id: "Bambu Lab P1S 0.4 nozzle", printer_model: "Bambu Lab P1S",
    nozzle_diameter: ["0.4"], print_settings_id: "0.20mm Standard @BBL X1C",
    layer_height: "0.2", initial_layer_print_height: "0.2", line_width: "0.42", outer_wall_line_width: "0.42",
    initial_layer_line_width: "0.5", wall_loops: "2", top_shell_layers: "5", bottom_shell_layers: "3",
    sparse_infill_density: "15%", sparse_infill_pattern: "grid", wall_generator: "arachne",
    wall_sequence: "inner wall/outer wall", seam_position: "aligned", enable_overhang_speed: "1",
    outer_wall_speed: "200", inner_wall_speed: "300", sparse_infill_speed: "270", top_surface_speed: "200",
    initial_layer_speed: "50", travel_speed: "500", bridge_speed: "50",
    default_acceleration: "10000", outer_wall_acceleration: "5000", initial_layer_acceleration: "500",
    enable_support: "0", support_type: "normal(auto)", support_threshold_angle: "30", support_top_z_distance: "0.2",
    brim_type: "auto_brim", brim_width: "5", brim_object_gap: "0.1", curr_bed_type: "Textured PEI Plate",
    retraction_length: ["0.8"], z_hop: ["0.4"], print_sequence: "by layer", spiral_mode: "0",
    ironing_type: "no ironing", xy_hole_compensation: "0", elefant_foot_compensation: "0.15",
    machine_start_gcode: "M17\nM104 S{nozzle_temperature_initial_layer[0]}\nG28\n; ...",
    filament_settings_id: ["Bambu PLA Basic @BBL X1C"], filament_type: ["PLA"], filament_colour: ["#E8E8E8"],
    nozzle_temperature: ["220"], nozzle_temperature_initial_layer: ["220"], textured_plate_temp: ["55"],
    textured_plate_temp_initial_layer: ["55"], hot_plate_temp: ["55"], filament_flow_ratio: ["0.98"],
    filament_max_volumetric_speed: ["21"], fan_min_speed: ["100"], fan_max_speed: ["100"],
    slow_down_layer_time: ["8"], slow_down_for_layer_cooling: ["1"], overhang_fan_speed: ["100"],
    additional_cooling_fan_speed: ["70"], close_fan_the_first_x_layers: ["1"],
    different_settings_to_system: ["", "", ""],
  };

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const md = (o) => Object.entries(o || {}).map(([k, v]) => `<metadata key="${k}" value="${esc(v)}"/>`).join("");
  const modelXml = (objects, plates) => `<?xml version="1.0" encoding="UTF-8"?><config>
    ${objects.map((o) => `<object id="${o.id}"><metadata key="name" value="${esc(o.name)}"/>${md(o.ov)}
      <part id="1" subtype="normal_part"><metadata key="name" value="${esc(o.name)}"/></part>
      ${(o.mods || []).map((m, i) => `<part id="${i + 2}" subtype="modifier_part"><metadata key="name" value="${esc(m.name)}"/>${md(m.ov)}</part>`).join("")}
    </object>`).join("")}
    ${plates.map((p) => `<plate><metadata key="plater_id" value="${p.id}"/><metadata key="plater_name" value="${esc(p.name || "")}"/>${md(p.ov)}
      ${p.objs.map((id) => `<model_instance><metadata key="object_id" value="${id}"/><metadata key="instance_id" value="0"/></model_instance>`).join("")}
    </plate>`).join("")}</config>`;

  const sliceXml = (plates) => `<?xml version="1.0" encoding="UTF-8"?><config>${plates.map((p) => `<plate>
    <metadata key="index" value="${p.id}"/><metadata key="prediction" value="${p.t}"/><metadata key="weight" value="${p.w}"/>
    ${(p.warn || []).map((w) => `<warning msg="${esc(w)}" level="1"/>`).join("")}</plate>`).join("")}</config>`;

  // ---- tiny geometry kit: axis-aligned boxes as triangles (outward CCW winding)
  const FACES = [
    [[0, 0, 0], [0, 1, 0], [1, 1, 0]], [[0, 0, 0], [1, 1, 0], [1, 0, 0]],
    [[0, 0, 1], [1, 0, 1], [1, 1, 1]], [[0, 0, 1], [1, 1, 1], [0, 1, 1]],
    [[0, 0, 0], [1, 0, 0], [1, 0, 1]], [[0, 0, 0], [1, 0, 1], [0, 0, 1]],
    [[0, 1, 0], [0, 1, 1], [1, 1, 1]], [[0, 1, 0], [1, 1, 1], [1, 1, 0]],
    [[0, 0, 0], [0, 0, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 1], [0, 1, 0]],
    [[1, 0, 0], [1, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1], [1, 0, 1]],
  ];
  function boxes(list) {
    const out = new Float32Array(list.length * 12 * 9);
    let o = 0;
    for (const [x0, y0, z0, x1, y1, z1] of list) {
      for (const f of FACES) for (const [a, b, c] of f) { out[o++] = a ? x1 : x0; out[o++] = b ? y1 : y0; out[o++] = c ? z1 : z0; }
    }
    return out;
  }
  // U-shaped cable holder (base + two arms) and an L-shaped wall hook, placed side by side
  const holder = (dx) => boxes([[dx, 0, 0, dx + 40, 22, 4], [dx, 0, 4, dx + 6, 22, 24], [dx + 34, 0, 4, dx + 40, 22, 24], [dx, 0, 24, dx + 14, 22, 28], [dx + 26, 0, 24, dx + 40, 22, 28]]);
  const hook = (dx) => boxes([[dx, 0, 0, dx + 18, 5, 45], [dx, 5, 0, dx + 18, 30, 5], [dx, 25, 5, dx + 18, 30, 14]]);
  const holderMod = (dx) => boxes([[dx - 1, -1, 0, dx + 41, 23, 8]]);

  function projects() {
    const t = I18n.t;
    const H = t("demoHolder"), K = t("demoHook"), MOD = t("demoMod");

    const good = Parse3MF.build({
      fileName: t("demoGood"), slicer: "Bambu Studio 02.04.00.70 (demo)", global: base,
      modelSettings: modelXml(
        [{ id: "2", name: H }, { id: "5", name: K, ov: { wall_loops: "4" } }],
        [{ id: "1", name: t("demoPlate"), objs: ["2", "5"] }]),
      sliceInfo: sliceXml([{ id: "1", t: 3720, w: 24.1 }]),
      geometry: () => ({ plates: new Map([["1", [
        { objId: "2", partId: "1", subtype: "normal_part", name: H, objName: H, color: "#E8E8E8", tris: holder(0) },
        { objId: "5", partId: "1", subtype: "normal_part", name: K, objName: K, color: "#E8E8E8", tris: hook(60) },
      ]]]), stride: 1 }),
    });

    const badGlobal = {
      ...base,
      outer_wall_speed: "300", outer_wall_acceleration: "10000", enable_overhang_speed: "0", brim_type: "no_brim", brim_width: "8",
      support_top_z_distance: "0.15", support_interface_top_layers: "3",
      filament_settings_id: ["Generic PETG @BBL X1C"], filament_type: ["PETG"], filament_colour: ["#1E88E5"],
      nozzle_temperature: ["235"], nozzle_temperature_initial_layer: ["240"], textured_plate_temp: ["70"],
      textured_plate_temp_initial_layer: ["70"], filament_flow_ratio: ["0.95"], filament_max_volumetric_speed: ["16"],
      fan_min_speed: ["20"], fan_max_speed: ["40"], slow_down_layer_time: ["4"], additional_cooling_fan_speed: ["0"],
      different_settings_to_system: ["outer_wall_speed;outer_wall_acceleration;enable_overhang_speed;brim_type", "slow_down_layer_time", ""],
    };
    const bad = Parse3MF.build({
      fileName: t("demoBad"), slicer: "Bambu Studio 02.04.00.70 (demo)", global: badGlobal,
      modelSettings: modelXml(
        [{ id: "2", name: H, ov: { sparse_infill_density: "10%" }, mods: [{ name: MOD, ov: { wall_loops: "5", sparse_infill_density: "40%" } }] },
         { id: "7", name: K, ov: { wall_loops: "4", enable_support: "1", support_top_z_distance: "0.28" } }],
        [{ id: "1", name: t("demoPlate"), objs: ["2", "7"] }]),
      sliceInfo: sliceXml([{ id: "1", t: 3100, w: 23.6, warn: [t("demoWarn")] }]),
      geometry: () => ({ plates: new Map([["1", [
        { objId: "2", partId: "1", subtype: "normal_part", name: H, objName: H, color: "#1E88E5", tris: holder(0) },
        { objId: "2", partId: "2", subtype: "modifier_part", name: MOD, objName: H, color: "#f59e0b", tris: holderMod(0) },
        { objId: "7", partId: "1", subtype: "normal_part", name: K, objName: K, color: "#1E88E5", tris: hook(60) },
      ]]]), stride: 1 }),
    });

    // Pre-rated so the group analysis has something to show right away.
    const tags = {};
    for (const it of good.items) if (it.kind === "object") tags[it.uid] = "good";
    for (const it of bad.items) if (it.kind === "object") tags[it.uid] = "bad";
    return { list: [good, bad], tags };
  }

  return { projects };
})();
