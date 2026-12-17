import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["USER", "ADMIN"] }).notNull().default("USER"),
  shippingAddressJson: text("shipping_address_json"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const drones = sqliteTable("drones", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category", {
    enum: [
      "FPV_FREESTYLE",
      "CINEMATIC_CAMERA",
      "LONG_RANGE",
      "AGRICULTURE_INDUSTRIAL",
      "MICRO_TINYWHOOP",
      "RACING",
    ],
  }).notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  price: real("price").notNull(),
  stock: integer("stock").notNull().default(0),
  specsJson: text("specs_json").notNull(),
  glbUrl: text("glb_url").notNull(),
  posterUrl: text("poster_url").notNull(),
  hotspotsJson: text("hotspots_json").notNull().default("[]"),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const components = sqliteTable("components", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  type: text("type", {
    enum: [
      "FRAME",
      "MOTOR",
      "PROPELLER",
      "FC_ESC_STACK",
      "CAMERA_GIMBAL",
      "VTX_RECEIVER",
      "BATTERY",
    ],
  }).notNull(),
  price: real("price").notNull(),
  stock: integer("stock").notNull().default(0),
  weightGrams: real("weight_grams").notNull(),
  specsJson: text("specs_json").notNull(),
  compatibilityJson: text("compatibility_json").notNull(),
  glbUrl: text("glb_url").notNull(),
  posterUrl: text("poster_url").notNull(),
  hotspotsJson: text("hotspots_json").notNull().default("[]"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const customBuilds = sqliteTable("custom_builds", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  frameId: integer("frame_id")
    .notNull()
    .references(() => components.id),
  motorId: integer("motor_id")
    .notNull()
    .references(() => components.id),
  propellerId: integer("propeller_id")
    .notNull()
    .references(() => components.id),
  stackId: integer("stack_id")
    .notNull()
    .references(() => components.id),
  cameraId: integer("camera_id")
    .notNull()
    .references(() => components.id),
  vtxId: integer("vtx_id")
    .notNull()
    .references(() => components.id),
  batteryId: integer("battery_id")
    .notNull()
    .references(() => components.id),
  totalWeightGrams: real("total_weight_grams").notNull(),
  estimatedThrustGrams: real("estimated_thrust_grams").notNull(),
  thrustToWeightRatio: real("thrust_to_weight_ratio").notNull(),
  estimatedFlightMins: real("estimated_flight_mins").notNull(),
  totalPrice: real("total_price").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  orderNumber: text("order_number").notNull().unique(),
  status: text("status", {
    enum: ["PENDING", "PAID", "ASSEMBLING", "SHIPPED", "DELIVERED", "CANCELLED"],
  })
    .notNull()
    .default("PAID"),
  totalAmount: real("total_amount").notNull(),
  shippingAddressJson: text("shipping_address_json").notNull(),
  paymentMethod: text("payment_method").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  droneId: integer("drone_id").references(() => drones.id, { onDelete: "set null" }),
  componentId: integer("component_id").references(() => components.id, {
    onDelete: "set null",
  }),
  customBuildId: integer("custom_build_id").references(() => customBuilds.id, {
    onDelete: "set null",
  }),
  itemType: text("item_type", {
    enum: ["DRONE", "COMPONENT", "CUSTOM_BUILD"],
  }).notNull(),
  nameSnapshot: text("name_snapshot").notNull(),
  assemblyOption: text("assembly_option"),
  unitPrice: real("unit_price").notNull(),
  quantity: integer("quantity").notNull().default(1),
});

export const contactMessages = sqliteTable("contact_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status", {
    enum: ["NEW", "IN_PROGRESS", "RESOLVED"],
  })
    .notNull()
    .default("NEW"),
  adminReply: text("admin_reply"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const chatLogs = sqliteTable("chat_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: text("session_id").notNull(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});
