/* Dane przykładowe (zmyślone, ale w strukturze Bambu Studio) — żeby obejrzeć narzędzie bez własnych plików. */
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
    machine_start_gcode: "M17\nM104 S{nozzle_temperature_initial_layer[0]}\nG28\n; ... (skrócone)",
    filament_settings_id: ["Bambu PLA Basic @BBL X1C"], filament_type: ["PLA"], filament_colour: ["#F2F2F2"],
    nozzle_temperature: ["220"], nozzle_temperature_initial_layer: ["220"], textured_plate_temp: ["55"],
    textured_plate_temp_initial_layer: ["55"], hot_plate_temp: ["55"], filament_flow_ratio: ["0.98"],
    filament_max_volumetric_speed: ["21"], fan_min_speed: ["100"], fan_max_speed: ["100"],
    slow_down_layer_time: ["8"], slow_down_for_layer_cooling: ["1"], overhang_fan_speed: ["100"],
    additional_cooling_fan_speed: ["70"], close_fan_the_first_x_layers: ["1"],
    different_settings_to_system: ["", "", ""],
  };

  const modelXml = (objects, plates) => `<?xml version="1.0" encoding="UTF-8"?><config>
    ${objects.map((o) => `<object id="${o.id}"><metadata key="name" value="${o.name}"/>
      ${Object.entries(o.ov || {}).map(([k, v]) => `<metadata key="${k}" value="${v}"/>`).join("")}
      <part id="1" subtype="normal_part"><metadata key="name" value="${o.name}"/></part>
      ${(o.mods || []).map((m, i) => `<part id="${i + 2}" subtype="modifier_part"><metadata key="name" value="${m.name}"/>
        ${Object.entries(m.ov).map(([k, v]) => `<metadata key="${k}" value="${v}"/>`).join("")}</part>`).join("")}
    </object>`).join("")}
    ${plates.map((p) => `<plate><metadata key="plater_id" value="${p.id}"/><metadata key="plater_name" value="${p.name || ""}"/>
      ${Object.entries(p.ov || {}).map(([k, v]) => `<metadata key="${k}" value="${v}"/>`).join("")}
      ${p.objs.map((id) => `<model_instance><metadata key="object_id" value="${id}"/><metadata key="instance_id" value="0"/></model_instance>`).join("")}
    </plate>`).join("")}</config>`;

  const sliceXml = (plates) => `<?xml version="1.0" encoding="UTF-8"?><config>${plates.map((p) => `<plate>
    <metadata key="index" value="${p.id}"/><metadata key="prediction" value="${p.t}"/><metadata key="weight" value="${p.w}"/>
    ${(p.warn || []).map((w) => `<warning msg="${w}" level="1"/>`).join("")}</plate>`).join("")}</config>`;

  function projects() {
    const good = Parse3MF.build({
      fileName: "uchwyt_dobry_PLA.3mf", slicer: "Bambu Studio 02.04.00.70 (demo)", global: base,
      modelSettings: modelXml(
        [{ id: "2", name: "Uchwyt na kabel" }, { id: "5", name: "Hak ścienny", ov: { wall_loops: "4" } }],
        [{ id: "1", name: "uchwyty", objs: ["2", "5"] }]),
      sliceInfo: sliceXml([{ id: "1", t: 3720, w: 24.1 }]),
    });

    const bad = Parse3MF.build({
      fileName: "uchwyt_zly_PETG.3mf", slicer: "Bambu Studio 02.04.00.70 (demo)",
      global: {
        ...base, print_settings_id: "0.20mm Standard @BBL X1C",
        outer_wall_speed: "300", outer_wall_acceleration: "10000", enable_overhang_speed: "0", brim_type: "no_brim",
        sparse_infill_pattern: "grid",
        filament_settings_id: ["Generic PETG @BBL X1C"], filament_type: ["PETG"], filament_colour: ["#1E88E5"],
        nozzle_temperature: ["235"], nozzle_temperature_initial_layer: ["240"], textured_plate_temp: ["70"],
        textured_plate_temp_initial_layer: ["70"], filament_flow_ratio: ["0.95"], filament_max_volumetric_speed: ["16"],
        fan_min_speed: ["20"], fan_max_speed: ["40"], slow_down_layer_time: ["4"], additional_cooling_fan_speed: ["0"],
        different_settings_to_system: ["outer_wall_speed;outer_wall_acceleration;enable_overhang_speed;brim_type", "slow_down_layer_time", ""],
      },
      modelSettings: modelXml(
        [{ id: "2", name: "Uchwyt na kabel", ov: { sparse_infill_density: "10%" },
          mods: [{ name: "Wzmocnienie otworu", ov: { wall_loops: "5", sparse_infill_density: "40%" } }] },
         { id: "7", name: "Hak ścienny", ov: { wall_loops: "4", enable_support: "1", support_top_z_distance: "0.28" } }],
        [{ id: "1", name: "uchwyty", objs: ["2", "7"] }]),
      sliceInfo: sliceXml([{ id: "1", t: 3100, w: 23.6, warn: ["Wykryto nawisy bez podpór na obiekcie: Uchwyt na kabel"] }]),
    });

    // Wstępne oceny, żeby od razu było widać analizę grupową.
    const tags = {};
    for (const it of good.items) if (it.kind === "object") tags[it.uid] = "good";
    for (const it of bad.items) if (it.kind === "object") tags[it.uid] = "bad";
    return { list: [good, bad], tags };
  }

  return { projects };
})();
