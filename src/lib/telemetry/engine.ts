import type {
  CompatibilityIssue,
  ComponentCompatibility,
  ComponentType,
  TelemetryReport,
} from "@/types/domain";

export interface SelectedComponentInput {
  id: number;
  name: string;
  type: ComponentType;
  price: number;
  weightGrams: number;
  compatibility: ComponentCompatibility;
}

export interface BuildComponentsSelection {
  frame: SelectedComponentInput | null;
  motor: SelectedComponentInput | null;
  propeller: SelectedComponentInput | null;
  stack: SelectedComponentInput | null;
  camera: SelectedComponentInput | null;
  vtx: SelectedComponentInput | null;
  battery: SelectedComponentInput | null;
}

export function parseCompatibility(jsonStr: string): ComponentCompatibility {
  try {
    return JSON.parse(jsonStr) as ComponentCompatibility;
  } catch {
    return {};
  }
}

export function evaluateBuildTelemetry(
  selection: BuildComponentsSelection
): TelemetryReport {
  const { frame, motor, propeller, stack, camera, vtx, battery } = selection;
  const issues: CompatibilityIssue[] = [];

  // Calculate AUW (4x motors, 4x props, 1x everything else)
  const totalWeightGrams = Number(
    (
      (frame?.weightGrams ?? 0) +
      (motor?.weightGrams ?? 0) * 4 +
      (propeller?.weightGrams ?? 0) * 4 +
      (stack?.weightGrams ?? 0) +
      (camera?.weightGrams ?? 0) +
      (vtx?.weightGrams ?? 0) +
      (battery?.weightGrams ?? 0)
    ).toFixed(1)
  );

  const totalPrice = Number(
    (
      (frame?.price ?? 0) +
      (motor?.price ?? 0) * 4 +
      (propeller?.price ?? 0) * 4 +
      (stack?.price ?? 0) +
      (camera?.price ?? 0) +
      (vtx?.price ?? 0) +
      (battery?.price ?? 0)
    ).toFixed(2)
  );

  // Compatibility checks
  const frameC = frame?.compatibility;
  const motorC = motor?.compatibility;
  const propC = propeller?.compatibility;
  const stackC = stack?.compatibility;
  const camC = camera?.compatibility;
  const vtxC = vtx?.compatibility;
  const batC = battery?.compatibility;

  if (frame && propeller && frameC?.propMaxInch && propC?.propSizeInch) {
    if (propC.propSizeInch > frameC.propMaxInch) {
      issues.push({
        severity: "ERROR",
        code: "PROP_TOO_LARGE",
        title: `${propC.propSizeInch}" propellers exceed ${frameC.propMaxInch}" frame clearance`,
        detail: `${propeller.name} will strike the standoffs or arms on ${frame.name}. Select a ${frameC.propMaxInch}" or smaller propeller.`,
        involvedTypes: ["FRAME", "PROPELLER"],
      });
    } else if (
      frameC.frameSizeInch &&
      propC.propSizeInch < frameC.frameSizeInch - 1.6
    ) {
      issues.push({
        severity: "WARNING",
        code: "PROP_UNDERSIZED",
        title: `Undersized ${propC.propSizeInch}" props on ${frameC.frameSizeInch}" airframe`,
        detail: `Disk loading will be high; flight efficiency and responsiveness improve with props closer to ${frameC.propMaxInch}".`,
        involvedTypes: ["FRAME", "PROPELLER"],
      });
    }
  }

  if (frame && motor && frameC?.motorMountPatterns && motorC?.motorMountPattern) {
    if (!frameC.motorMountPatterns.includes(motorC.motorMountPattern)) {
      issues.push({
        severity: "ERROR",
        code: "MOTOR_MOUNT_MISMATCH",
        title: `${motorC.motorMountPattern}mm motor pattern incompatible with frame`,
        detail: `${frame.name} accepts ${frameC.motorMountPatterns.join(" / ")}mm motor mounts, while ${motor.name} uses ${motorC.motorMountPattern}mm.`,
        involvedTypes: ["FRAME", "MOTOR"],
      });
    }
  }

  if (frame && stack && frameC?.stackMountMm && stackC?.stackMountSizeMm) {
    if (!frameC.stackMountMm.includes(stackC.stackMountSizeMm)) {
      issues.push({
        severity: "ERROR",
        code: "STACK_MOUNT_MISMATCH",
        title: `${stackC.stackMountSizeMm}mm stack does not fit frame mount`,
        detail: `${frame.name} supports ${frameC.stackMountMm.join(" / ")}mm flight stack spacing, not ${stackC.stackMountSizeMm}mm.`,
        involvedTypes: ["FRAME", "FC_ESC_STACK"],
      });
    }
  }

  if (frame && camera && frameC?.cameraMountWidthMm && camC?.cameraWidthMm) {
    if (!frameC.cameraMountWidthMm.includes(camC.cameraWidthMm)) {
      issues.push({
        severity: "WARNING",
        code: "CAMERA_WIDTH_MISMATCH",
        title: `${camC.cameraWidthMm}mm camera width differs from frame cage (${frameC.cameraMountWidthMm.join("/")}mm)`,
        detail: `May require 3D-printed TPU adapter shims or an external gimbal plate on ${frame.name}.`,
        involvedTypes: ["FRAME", "CAMERA_GIMBAL"],
      });
    }
  }

  if (stack && battery && batC?.batteryCellsS) {
    const cells = batC.batteryCellsS;
    if (stackC?.maxCellsS && cells > stackC.maxCellsS) {
      issues.push({
        severity: "ERROR",
        code: "STACK_OVERVOLTAGE",
        title: `${cells}S battery exceeds ${stackC.maxCellsS}S stack rating`,
        detail: `${battery.name} (${(cells * 4.2).toFixed(1)}V peak) will damage ${stack.name} (max ${stackC.maxCellsS}S).`,
        involvedTypes: ["FC_ESC_STACK", "BATTERY"],
      });
    } else if (stackC?.minCellsS && cells < stackC.minCellsS) {
      issues.push({
        severity: "ERROR",
        code: "STACK_UNDERVOLTAGE",
        title: `${cells}S battery below ${stackC.minCellsS}S stack minimum`,
        detail: `${stack.name} requires at least ${stackC.minCellsS}S to power onboard BEC regulators reliably.`,
        involvedTypes: ["FC_ESC_STACK", "BATTERY"],
      });
    }
  }

  if (motor && battery && batC?.batteryCellsS && motorC?.supportedCellsS) {
    const cells = batC.batteryCellsS;
    const maxSupported = Math.max(...motorC.supportedCellsS);
    const minSupported = Math.min(...motorC.supportedCellsS);

    if (cells > maxSupported) {
      issues.push({
        severity: "ERROR",
        code: "MOTOR_OVERVOLTAGE_KV",
        title: `${cells}S battery incompatible with ${motorC.kv ?? ""}KV ${maxSupported}S motor`,
        detail: `Running ${cells}S on ${motor.name} (rated up to ${maxSupported}S) causes excessive RPM, stator saturation, and winding failure.`,
        involvedTypes: ["MOTOR", "BATTERY"],
      });
    } else if (cells < minSupported) {
      issues.push({
        severity: "WARNING",
        code: "MOTOR_UNDERVOLTAGE",
        title: `${cells}S pack under-drives ${minSupported}S-tuned motor`,
        detail: `${motor.name} (${motorC.kv ?? ""}KV) is wound for ${motorC.supportedCellsS.join("S/")}S; thrust will drop significantly on ${cells}S.`,
        involvedTypes: ["MOTOR", "BATTERY"],
      });
    }
  }

  if (camera && vtx && camC?.systemType && vtxC?.vtxProtocol) {
    if (camC.systemType === "ANALOG" && vtxC.vtxProtocol === "O3_DIGITAL") {
      issues.push({
        severity: "WARNING",
        code: "CAM_VTX_PROTOCOL_NOTE",
        title: "Analog camera paired with Digital HD VTX unit",
        detail: `${vtx.name} natively expects a digital MIPI camera feed; swap to a Digital HD camera for full 1080p/4K link.`,
        involvedTypes: ["CAMERA_GIMBAL", "VTX_RECEIVER"],
      });
    }
  }

  // Thrust estimation
  let voltageFactor = 1.0;
  if (motorC?.supportedCellsS && batC?.batteryCellsS) {
    const maxMotorS = Math.max(...motorC.supportedCellsS);
    if (batC.batteryCellsS < maxMotorS) {
      voltageFactor = Math.max(0.55, batC.batteryCellsS / maxMotorS);
    }
  }

  const baseMotorThrust = motorC?.thrustGrams ?? 0;
  const propMult = propC?.thrustMultiplier ?? 1.0;
  const estimatedThrustGrams = Math.round(
    4 * baseMotorThrust * propMult * voltageFactor
  );

  const thrustToWeightRatio =
    totalWeightGrams > 0 && estimatedThrustGrams > 0
      ? Number((estimatedThrustGrams / totalWeightGrams).toFixed(2))
      : 0;

  if (
    frame &&
    motor &&
    propeller &&
    battery &&
    thrustToWeightRatio > 0 &&
    thrustToWeightRatio < 1.8
  ) {
    issues.push({
      severity: "ERROR",
      code: "LOW_THRUST_RATIO",
      title: `Insufficient thrust-to-weight ratio (${thrustToWeightRatio}:1)`,
      detail:
        "Multirotors require at least 1.8:1 (2.5:1+ recommended) for stable hover and wind authority. Choose higher-thrust motors or a lighter battery.",
      involvedTypes: ["MOTOR", "PROPELLER", "BATTERY", "FRAME"],
    });
  }

  // Power & Flight Time Estimation
  const propSize = propC?.propSizeInch ?? frameC?.frameSizeInch ?? 5;
  const hoverWattsPerGram =
    propSize >= 7 ? 0.118 : propSize <= 3 ? 0.195 : 0.142;
  const powerDrawHoverWatts =
    totalWeightGrams > 0 ? Math.round(totalWeightGrams * hoverWattsPerGram) : 0;

  let estimatedFlightMins = 0;
  if (batC?.capacityMah && batC?.batteryCellsS && powerDrawHoverWatts > 0) {
    const nominalVoltage = batC.batteryCellsS * 3.7;
    const batteryWh = (batC.capacityMah / 1000) * nominalVoltage;
    const usableWh = batteryWh * 0.82; // keep 18% reserve for LiPo health
    estimatedFlightMins = Number(
      Math.max(1.5, Math.min(48, (usableWh / powerDrawHoverWatts) * 60)).toFixed(1)
    );
  }

  // Check sub-250g boundary notice
  if (
    frameC?.frameClass === "MICRO" &&
    totalWeightGrams > 249 &&
    totalWeightGrams <= 285
  ) {
    issues.push({
      severity: "WARNING",
      code: "OVER_250G_REGULATORY",
      title: `Build is ${totalWeightGrams}g — just above the 250g registration threshold`,
      detail:
        "Swap to a lighter LiPo battery or naked camera to qualify under sub-250g micro regulations.",
      involvedTypes: ["BATTERY", "CAMERA_GIMBAL"],
    });
  }

  let flightProfileLabel = "Incomplete Configuration";
  if (thrustToWeightRatio > 0) {
    if (thrustToWeightRatio < 1.8) {
      flightProfileLabel = "Underpowered (Unsafe)";
    } else if (thrustToWeightRatio < 3.0) {
      flightProfileLabel = "Heavy Lift / Endurance";
    } else if (thrustToWeightRatio < 4.5) {
      flightProfileLabel = "Cinematic / Long-Range";
    } else if (thrustToWeightRatio < 6.8) {
      flightProfileLabel = "Freestyle Ready";
    } else {
      flightProfileLabel = "Competition Racing";
    }
  }

  const hasErrors = issues.some((i) => i.severity === "ERROR");

  return {
    totalWeightGrams,
    estimatedThrustGrams,
    thrustToWeightRatio,
    estimatedFlightMins,
    totalPrice,
    flightProfileLabel,
    powerDrawHoverWatts,
    issues,
    isValid:
      Boolean(frame && motor && propeller && stack && camera && vtx && battery) &&
      !hasErrors,
  };
}
