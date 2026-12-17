export type UserRole = "USER" | "ADMIN";

export type DroneCategory =
  | "FPV_FREESTYLE"
  | "CINEMATIC_CAMERA"
  | "LONG_RANGE"
  | "AGRICULTURE_INDUSTRIAL"
  | "MICRO_TINYWHOOP"
  | "RACING";

export type ComponentType =
  | "FRAME"
  | "MOTOR"
  | "PROPELLER"
  | "FC_ESC_STACK"
  | "CAMERA_GIMBAL"
  | "VTX_RECEIVER"
  | "BATTERY";

export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "ASSEMBLING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type ContactStatus = "NEW" | "IN_PROGRESS" | "RESOLVED";

export interface Hotspot3D {
  id: string;
  label: string;
  detail: string;
  position: string; // e.g. "0.12m 0.04m -0.08m"
  normal: string;   // e.g. "0m 1m 0m"
}

export interface DroneSpecs {
  maxSpeedKmh: number;
  flightTimeMins: number;
  rangeKm: number;
  weightGrams: number;
  payloadGrams: number;
  cameraResolution: string;
  batteryConfig: string;
  protocol: string;
  wheelbaseMm: number;
}

export interface ComponentCompatibility {
  // Frame attributes
  frameSizeInch?: number;        // e.g. 5, 7, 3, 2.5
  propMaxInch?: number;          // max prop size supported by frame
  motorMountPatterns?: string[]; // e.g. ["16x16", "19x19"]
  stackMountMm?: number[];       // e.g. [20, 30.5]
  cameraMountWidthMm?: number[]; // e.g. [19, 20]
  recommendedCellsS?: number[];  // e.g. [4, 6]
  frameClass?: "MICRO" | "FREESTYLE" | "CINE" | "LONGRANGE" | "RACING" | "INDUSTRIAL";

  // Motor attributes
  motorMountPattern?: string;    // e.g. "16x16"
  kv?: number;                   // e.g. 1950
  supportedCellsS?: number[];    // e.g. [6] or [4, 6]
  thrustGrams?: number;          // per motor max thrust with matched prop
  statorSize?: string;           // e.g. "2306"
  maxWatts?: number;

  // Propeller attributes
  propSizeInch?: number;         // e.g. 5.1
  blades?: number;               // 2, 3, 5
  pitchInch?: number;            // e.g. 4.3
  thrustMultiplier?: number;     // 0.85..1.18 relative thrust factor

  // Stack attributes
  stackMountSizeMm?: number;     // 20 or 30.5 or 25.5
  escCurrentRatingA?: number;    // e.g. 55
  maxCellsS?: number;            // e.g. 6
  minCellsS?: number;            // e.g. 3

  // Camera attributes
  cameraWidthMm?: number;        // 14, 19, 20, 28
  systemType?: "DIGITAL_HD" | "ANALOG" | "GIMBAL_4K";
  cameraResolution?: string;

  // VTX/Receiver attributes
  vtxProtocol?: "O3_DIGITAL" | "HDZERO" | "ANALOG_58" | "ELRS_DUAL";
  maxOutputMw?: number;
  rxProtocol?: string;

  // Battery attributes
  batteryCellsS?: number;        // 1, 2, 4, 6
  capacityMah?: number;          // e.g. 1300
  cRating?: number;              // e.g. 130
  connector?: string;            // "XT60" | "XT30" | "BT2.0"
}

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface CompatibilityIssue {
  severity: "ERROR" | "WARNING";
  code: string;
  title: string;
  detail: string;
  involvedTypes: ComponentType[];
}

export interface TelemetryReport {
  totalWeightGrams: number;
  estimatedThrustGrams: number;
  thrustToWeightRatio: number;
  estimatedFlightMins: number;
  totalPrice: number;
  flightProfileLabel: string;
  powerDrawHoverWatts: number;
  issues: CompatibilityIssue[];
  isValid: boolean;
}
