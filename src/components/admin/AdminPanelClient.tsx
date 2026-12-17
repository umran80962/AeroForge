"use client";

import React, { useMemo, useState } from "react";
import {
  LayoutDashboard,
  Plane,
  Cpu,
  Package,
  Users,
  Upload,
  Plus,
  Trash2,
  MapPin,
  Check,
  AlertTriangle,
} from "lucide-react";
import { LazyModelViewer } from "@/components/3d/LazyModelViewer";
import type {
  ComponentType,
  ContactStatus,
  DroneCategory,
  Hotspot3D,
  OrderStatus,
  UserRole,
} from "@/types/domain";

type AdminTab = "overview" | "drones" | "components" | "orders" | "users";

export interface AdminDrone {
  id: number;
  slug: string;
  name: string;
  category: DroneCategory;
  tagline: string;
  description: string;
  price: number;
  stock: number;
  specsJson: string;
  glbUrl: string;
  posterUrl: string;
  hotspotsJson: string;
  featured: boolean;
}

export interface AdminComponent {
  id: number;
  slug: string;
  name: string;
  type: ComponentType;
  price: number;
  stock: number;
  weightGrams: number;
  specsJson: string;
  compatibilityJson: string;
  glbUrl: string;
  posterUrl: string;
  hotspotsJson: string;
}

export interface AdminOrder {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
  items: Array<{
    id: number;
    nameSnapshot: string;
    assemblyOption: string | null;
    unitPrice: number;
    quantity: number;
  }>;
}

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  orderCount: number;
}

export interface AdminMessageRow {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  adminReply: string | null;
  createdAt: string;
}

export interface AdminBuildRow {
  id: number;
  name: string;
  totalWeightGrams: number;
  thrustToWeightRatio: number;
  totalPrice: number;
  createdAt: string;
}

export function AdminPanelClient({
  initialDrones,
  initialComponents,
  initialOrders,
  initialUsers,
  initialMessages,
  recentBuilds,
}: {
  initialDrones: AdminDrone[];
  initialComponents: AdminComponent[];
  initialOrders: AdminOrder[];
  initialUsers: AdminUserRow[];
  initialMessages: AdminMessageRow[];
  recentBuilds: AdminBuildRow[];
}) {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [dronesList, setDronesList] = useState(initialDrones);
  const [compsList, setCompsList] = useState(initialComponents);
  const [ordersList, setOrdersList] = useState(initialOrders);
  const [usersList, setUsersList] = useState(initialUsers);
  const [messagesList, setMessagesList] = useState(initialMessages);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Drone Editor & Hotspot Placer State
  const [editingDroneId, setEditingDroneId] = useState<number | null>(null);
  const [droneForm, setDroneForm] = useState({
    slug: "",
    name: "",
    category: "FPV_FREESTYLE" as DroneCategory,
    tagline: "",
    description: "",
    price: 599,
    stock: 10,
    glbUrl: "/models/drone-freestyle.glb",
    posterUrl: "/posters/apex-x5-pro.png",
    featured: false,
    specsJson: JSON.stringify({
      maxSpeedKmh: 160,
      flightTimeMins: 9,
      rangeKm: 4,
      weightGrams: 410,
      payloadGrams: 200,
      cameraResolution: "4K / 120fps",
      batteryConfig: "6S 1300mAh",
      protocol: "ELRS 2.4GHz",
      wheelbaseMm: 220,
    }),
    hotspots: [] as Hotspot3D[],
  });

  const [newHotspot, setNewHotspot] = useState({
    label: "",
    detail: "",
    position: "0m 0.03m 0.08m",
    normal: "0m 1m 0m",
  });

  // Component Editor State
  const [editingCompId, setEditingCompId] = useState<number | null>(null);
  const [compForm, setCompForm] = useState({
    slug: "",
    name: "",
    type: "FRAME" as ComponentType,
    price: 75,
    stock: 20,
    weightGrams: 115,
    glbUrl: "/models/frame-5inch.glb",
    posterUrl: "/posters/frame-5inch.png",
    specsJson: JSON.stringify({ wheelbaseMm: 222, material: "T700 Carbon" }),
    compatibilityJson: JSON.stringify({
      frameSizeInch: 5,
      propMaxInch: 5.2,
      motorMountPatterns: ["16x16", "19x19"],
      stackMountMm: [20, 30.5],
      cameraMountWidthMm: [19, 20],
    }),
  });

  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const kpis = useMemo(() => {
    const revenue = ordersList
      .filter((o) => o.status !== "CANCELLED")
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const lowStockDrones = dronesList.filter((d) => d.stock <= 6);
    const lowStockComps = compsList.filter((c) => c.stock <= 10);
    const statusCounts: Record<string, number> = {};
    for (const o of ordersList) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }
    return { revenue, lowStockDrones, lowStockComps, statusCounts };
  }, [ordersList, dronesList, compsList]);

  function notify(msg: string) {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  }

  async function handleFileUpload(
    file: File,
    onSuccess: (url: string) => void
  ) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (res.ok && data.url) {
      onSuccess(data.url);
      notify(`Uploaded asset: ${data.url}`);
    } else {
      notify(data.error || "Upload failed");
    }
  }

  function loadDroneIntoForm(d: AdminDrone) {
    setEditingDroneId(d.id);
    setDroneForm({
      slug: d.slug,
      name: d.name,
      category: d.category,
      tagline: d.tagline,
      description: d.description,
      price: d.price,
      stock: d.stock,
      glbUrl: d.glbUrl,
      posterUrl: d.posterUrl,
      featured: d.featured,
      specsJson: d.specsJson,
      hotspots: JSON.parse(d.hotspotsJson) as Hotspot3D[],
    });
  }

  async function handleSaveDrone(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...droneForm,
      price: Number(droneForm.price),
      stock: Number(droneForm.stock),
      hotspotsJson: JSON.stringify(droneForm.hotspots),
    };

    if (editingDroneId) {
      const res = await fetch(`/api/drones/${editingDroneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { drone?: AdminDrone; error?: string };
      if (res.ok && data.drone) {
        setDronesList((prev) =>
          prev.map((x) => (x.id === editingDroneId ? data.drone! : x))
        );
        notify(`Updated ${data.drone.name}`);
      } else {
        notify(data.error || "Update failed");
      }
    } else {
      const res = await fetch("/api/drones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { drone?: AdminDrone; error?: string };
      if (res.ok && data.drone) {
        setDronesList((prev) => [data.drone!, ...prev]);
        notify(`Created ${data.drone.name}`);
      } else {
        notify(data.error || "Creation failed");
      }
    }
  }

  async function handleDeleteDrone(id: number) {
    const res = await fetch(`/api/drones/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDronesList((prev) => prev.filter((d) => d.id !== id));
      if (editingDroneId === id) setEditingDroneId(null);
      notify("Deleted drone");
    }
  }

  function loadCompIntoForm(c: AdminComponent) {
    setEditingCompId(c.id);
    setCompForm({
      slug: c.slug,
      name: c.name,
      type: c.type,
      price: c.price,
      stock: c.stock,
      weightGrams: c.weightGrams,
      glbUrl: c.glbUrl,
      posterUrl: c.posterUrl,
      specsJson: c.specsJson,
      compatibilityJson: c.compatibilityJson,
    });
  }

  async function handleSaveComp(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...compForm,
      price: Number(compForm.price),
      stock: Number(compForm.stock),
      weightGrams: Number(compForm.weightGrams),
    };

    if (editingCompId) {
      const res = await fetch(`/api/components/${editingCompId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        component?: AdminComponent;
        error?: string;
      };
      if (res.ok && data.component) {
        setCompsList((prev) =>
          prev.map((x) => (x.id === editingCompId ? data.component! : x))
        );
        notify(`Updated ${data.component.name}`);
      } else {
        notify(data.error || "Update failed");
      }
    } else {
      const res = await fetch("/api/components", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        component?: AdminComponent;
        error?: string;
      };
      if (res.ok && data.component) {
        setCompsList((prev) => [data.component!, ...prev]);
        notify(`Created ${data.component.name}`);
      } else {
        notify(data.error || "Creation failed");
      }
    }
  }

  async function handleDeleteComp(id: number) {
    const res = await fetch(`/api/components/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCompsList((prev) => prev.filter((c) => c.id !== id));
      if (editingCompId === id) setEditingCompId(null);
      notify("Deleted component");
    }
  }

  async function handleOrderStatusChange(orderId: number, status: OrderStatus) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setOrdersList((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      notify(`Order #${orderId} updated to ${status}`);
    }
  }

  async function handleRoleChange(userId: number, role: UserRole) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role } : u))
      );
      notify(`User #${userId} role set to ${role}`);
    } else {
      notify(data.error || "Role update failed");
    }
  }

  async function handleReplyMessage(
    msgId: number,
    status: ContactStatus,
    adminReply: string
  ) {
    const res = await fetch(`/api/contact/${msgId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminReply }),
    });
    if (res.ok) {
      setMessagesList((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, status, adminReply } : m))
      );
      notify(`Message #${msgId} updated (${status})`);
    }
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "drones", label: "Drones & 3D Hotspots", icon: <Plane className="h-4 w-4" /> },
    { id: "components", label: "Components CRUD", icon: <Cpu className="h-4 w-4" /> },
    { id: "orders", label: "Orders Management", icon: <Package className="h-4 w-4" /> },
    { id: "users", label: "Users & Support", icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AeroForge Operations &amp; 3D Asset Studio
          </h1>
        </div>
        {statusMsg && (
          <div className="inline-flex items-center gap-1.5 rounded bg-slate-900 px-3 py-1.5 font-mono text-xs text-emerald-400">
            <Check className="h-3.5 w-3.5" />
            {statusMsg}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Admin sections"
            className="flex flex-row gap-1.5 overflow-x-auto rounded-md border border-slate-200 bg-white p-2 lg:flex-col"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <span className="font-mono text-[11px] text-slate-500">
                    TOTAL REVENUE
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                    ${kpis.revenue.toFixed(2)}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <span className="font-mono text-[11px] text-slate-500">
                    TOTAL ORDERS
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                    {ordersList.length}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <span className="font-mono text-[11px] text-slate-500">
                    RTF CATALOG
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                    {dronesList.length} drones
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <span className="font-mono text-[11px] text-slate-500">
                    MODULAR PARTS
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                    {compsList.length} SKUs
                  </p>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-md border border-slate-200 bg-white p-5">
                  <h2 className="font-mono text-xs font-bold uppercase text-slate-700">
                    Order Status Breakdown
                  </h2>
                  <div className="mt-4 space-y-2 font-mono text-xs">
                    {Object.entries(kpis.statusCounts).map(([st, cnt]) => (
                      <div key={st} className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="text-slate-600">{st}</span>
                        <span className="font-bold text-slate-900">{cnt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-5">
                  <h2 className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-amber-700">
                    <AlertTriangle className="h-4 w-4" />
                    Low-Stock Alerts
                  </h2>
                  <ul className="mt-3 space-y-2 text-xs">
                    {kpis.lowStockDrones.map((d) => (
                      <li key={d.id} className="flex justify-between font-mono">
                        <span className="text-slate-700">{d.name}</span>
                        <span className="font-bold text-rose-600">
                          {d.stock} left
                        </span>
                      </li>
                    ))}
                    {kpis.lowStockComps.map((c) => (
                      <li key={c.id} className="flex justify-between font-mono">
                        <span className="text-slate-700">{c.name}</span>
                        <span className="font-bold text-amber-700">
                          {c.stock} left
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-md border border-slate-200 bg-white p-5">
                <h2 className="font-mono text-xs font-bold uppercase text-slate-700">
                  Recent Custom Configurator Builds
                </h2>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {recentBuilds.map((b) => (
                    <div key={b.id} className="flex flex-wrap justify-between gap-2 py-2.5 font-mono">
                      <span className="font-bold text-slate-900">{b.name}</span>
                      <span className="text-slate-600">
                        {b.totalWeightGrams}g · {b.thrustToWeightRatio}:1 TWR · $
                        {b.totalPrice.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "drones" && (
            <div className="grid gap-6 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    RTF Catalog ({dronesList.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDroneId(null);
                      setDroneForm({
                        ...droneForm,
                        slug: `drone-${Date.now().toString().slice(-4)}`,
                        name: "",
                        tagline: "",
                        description: "",
                        hotspots: [],
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Drone
                  </button>
                </div>

                <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
                  {dronesList.map((d) => (
                    <div
                      key={d.id}
                      className={`flex items-center justify-between gap-2 rounded border p-3 text-xs ${
                        editingDroneId === d.id
                          ? "border-sky-600 bg-sky-50"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadDroneIntoForm(d)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-bold text-slate-900">
                          {d.name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          ${d.price} · {d.stock} stock · {d.category}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${d.name}`}
                        onClick={() => handleDeleteDrone(d.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 xl:col-span-7">
                <form
                  onSubmit={handleSaveDrone}
                  className="rounded-md border border-slate-200 bg-white p-5 space-y-4"
                >
                  <h2 className="font-mono text-xs font-bold uppercase text-slate-700">
                    {editingDroneId
                      ? `Editing Drone #${editingDroneId}`
                      : "Create New RTF Drone"}
                  </h2>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Slug
                      </label>
                      <input
                        required
                        disabled={Boolean(editingDroneId)}
                        value={droneForm.slug}
                        onChange={(e) =>
                          setDroneForm({ ...droneForm, slug: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Name
                      </label>
                      <input
                        required
                        value={droneForm.name}
                        onChange={(e) =>
                          setDroneForm({ ...droneForm, name: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Category
                      </label>
                      <select
                        value={droneForm.category}
                        onChange={(e) =>
                          setDroneForm({
                            ...droneForm,
                            category: e.target.value as DroneCategory,
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="FPV_FREESTYLE">FPV_FREESTYLE</option>
                        <option value="CINEMATIC_CAMERA">CINEMATIC_CAMERA</option>
                        <option value="LONG_RANGE">LONG_RANGE</option>
                        <option value="AGRICULTURE_INDUSTRIAL">AGRICULTURE_INDUSTRIAL</option>
                        <option value="MICRO_TINYWHOOP">MICRO_TINYWHOOP</option>
                        <option value="RACING">RACING</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Price ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={droneForm.price}
                          onChange={(e) =>
                            setDroneForm({
                              ...droneForm,
                              price: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Stock
                        </label>
                        <input
                          type="number"
                          required
                          value={droneForm.stock}
                          onChange={(e) =>
                            setDroneForm({
                              ...droneForm,
                              stock: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Tagline
                    </label>
                    <input
                      required
                      value={droneForm.tagline}
                      onChange={(e) =>
                        setDroneForm({ ...droneForm, tagline: e.target.value })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Description
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={droneForm.description}
                      onChange={(e) =>
                        setDroneForm({
                          ...droneForm,
                          description: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  {/* GLB & Poster Uploads */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        3D Model (.glb)
                      </label>
                      <input
                        value={droneForm.glbUrl}
                        onChange={(e) =>
                          setDroneForm({ ...droneForm, glbUrl: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-[11px]"
                      />
                      <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-slate-500">
                        <Upload className="h-3 w-3" />
                        Upload .glb
                        <input
                          type="file"
                          accept=".glb"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f)
                              handleFileUpload(f, (url) =>
                                setDroneForm((prev) => ({ ...prev, glbUrl: url }))
                              );
                          }}
                        />
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Poster Image
                      </label>
                      <input
                        value={droneForm.posterUrl}
                        onChange={(e) =>
                          setDroneForm({
                            ...droneForm,
                            posterUrl: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-[11px]"
                      />
                      <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-slate-500">
                        <Upload className="h-3 w-3" />
                        Upload Poster
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.svg"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f)
                              handleFileUpload(f, (url) =>
                                setDroneForm((prev) => ({
                                  ...prev,
                                  posterUrl: url,
                                }))
                              );
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Visual 3D Hotspot Coordinate Placer */}
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-700">
                        <MapPin className="h-3.5 w-3.5 text-amber-500" />
                        3D HOTSPOT PLACER (Click model surface to capture XYZ)
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {droneForm.hotspots.length} pins
                      </span>
                    </div>

                    <LazyModelViewer
                      glbUrl={droneForm.glbUrl}
                      posterUrl={droneForm.posterUrl}
                      alt={droneForm.name || "3D Preview"}
                      hotspots={droneForm.hotspots}
                      heightClass="h-[280px]"
                      showPresets={false}
                      onSceneClickCoordinates={(pos, normal) => {
                        setNewHotspot((prev) => ({
                          ...prev,
                          position: pos,
                          normal,
                        }));
                        notify(`Captured surface coordinate: ${pos}`);
                      }}
                    />

                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        placeholder="Hotspot label"
                        value={newHotspot.label}
                        onChange={(e) =>
                          setNewHotspot({ ...newHotspot, label: e.target.value })
                        }
                        className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        placeholder="Detail note"
                        value={newHotspot.detail}
                        onChange={(e) =>
                          setNewHotspot({
                            ...newHotspot,
                            detail: e.target.value,
                          })
                        }
                        className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <div className="flex gap-1.5">
                        <input
                          value={newHotspot.position}
                          onChange={(e) =>
                            setNewHotspot({
                              ...newHotspot,
                              position: e.target.value,
                            })
                          }
                          className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1.5 font-mono text-[10px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newHotspot.label.trim()) return;
                            setDroneForm((prev) => ({
                              ...prev,
                              hotspots: [
                                ...prev.hotspots,
                                {
                                  id: `pin-${Date.now()}`,
                                  label: newHotspot.label,
                                  detail: newHotspot.detail || "Inspected subsystem.",
                                  position: newHotspot.position,
                                  normal: newHotspot.normal,
                                },
                              ],
                            }));
                            setNewHotspot({
                              ...newHotspot,
                              label: "",
                              detail: "",
                            });
                          }}
                          className="rounded bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Add Pin
                        </button>
                      </div>
                    </div>

                    {droneForm.hotspots.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {droneForm.hotspots.map((hs) => (
                          <span
                            key={hs.id}
                            className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px]"
                          >
                            {hs.label}
                            <button
                              type="button"
                              onClick={() =>
                                setDroneForm((prev) => ({
                                  ...prev,
                                  hotspots: prev.hotspots.filter(
                                    (p) => p.id !== hs.id
                                  ),
                                }))
                              }
                              className="text-rose-600 font-bold"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    {editingDroneId ? "Save Drone Changes" : "Create Drone SKU"}
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === "components" && (
            <div className="grid gap-6 xl:grid-cols-12">
              <div className="space-y-3 xl:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    Modular Parts ({compsList.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCompId(null);
                      setCompForm({
                        ...compForm,
                        slug: `part-${Date.now().toString().slice(-4)}`,
                        name: "",
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Part
                  </button>
                </div>
                <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
                  {compsList.map((c) => (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between gap-2 rounded border p-3 text-xs ${
                        editingCompId === c.id
                          ? "border-sky-600 bg-sky-50"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadCompIntoForm(c)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-bold text-slate-900">
                          {c.name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {c.type} · ${c.price} · {c.weightGrams}g · {c.stock} stock
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteComp(c.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="xl:col-span-7">
                <form
                  onSubmit={handleSaveComp}
                  className="rounded-md border border-slate-200 bg-white p-5 space-y-4"
                >
                  <h2 className="font-mono text-xs font-bold uppercase text-slate-700">
                    {editingCompId
                      ? `Editing Component #${editingCompId}`
                      : "Create Component SKU"}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Slug
                      </label>
                      <input
                        required
                        disabled={Boolean(editingCompId)}
                        value={compForm.slug}
                        onChange={(e) =>
                          setCompForm({ ...compForm, slug: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Component Name
                      </label>
                      <input
                        required
                        value={compForm.name}
                        onChange={(e) =>
                          setCompForm({ ...compForm, name: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Type
                      </label>
                      <select
                        value={compForm.type}
                        onChange={(e) =>
                          setCompForm({
                            ...compForm,
                            type: e.target.value as ComponentType,
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="FRAME">FRAME</option>
                        <option value="MOTOR">MOTOR</option>
                        <option value="PROPELLER">PROPELLER</option>
                        <option value="FC_ESC_STACK">FC_ESC_STACK</option>
                        <option value="CAMERA_GIMBAL">CAMERA_GIMBAL</option>
                        <option value="VTX_RECEIVER">VTX_RECEIVER</option>
                        <option value="BATTERY">BATTERY</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Price ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={compForm.price}
                          onChange={(e) =>
                            setCompForm({
                              ...compForm,
                              price: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Mass (g)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          required
                          value={compForm.weightGrams}
                          onChange={(e) =>
                            setCompForm({
                              ...compForm,
                              weightGrams: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Stock
                        </label>
                        <input
                          type="number"
                          required
                          value={compForm.stock}
                          onChange={(e) =>
                            setCompForm({
                              ...compForm,
                              stock: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        GLB Asset URL
                      </label>
                      <input
                        value={compForm.glbUrl}
                        onChange={(e) =>
                          setCompForm({ ...compForm, glbUrl: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Poster URL
                      </label>
                      <input
                        value={compForm.posterUrl}
                        onChange={(e) =>
                          setCompForm({
                            ...compForm,
                            posterUrl: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-[11px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Specs JSON
                    </label>
                    <textarea
                      rows={2}
                      value={compForm.specsJson}
                      onChange={(e) =>
                        setCompForm({ ...compForm, specsJson: e.target.value })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Compatibility Rules JSON
                    </label>
                    <textarea
                      rows={3}
                      value={compForm.compatibilityJson}
                      onChange={(e) =>
                        setCompForm({
                          ...compForm,
                          compatibilityJson: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-[11px]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    {editingCompId
                      ? "Save Component Changes"
                      : "Create Component SKU"}
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Customer Orders & Assembly Queue ({ordersList.length})
              </h2>
              {ordersList.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-md border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {ord.orderNumber}
                      </span>
                      <span className="ml-3 font-mono text-xs text-slate-500">
                        {ord.createdAt} · {ord.paymentMethod}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        ${ord.totalAmount.toFixed(2)}
                      </span>
                      <select
                        aria-label={`Status for ${ord.orderNumber}`}
                        value={ord.status}
                        onChange={(e) =>
                          handleOrderStatusChange(
                            ord.id,
                            e.target.value as OrderStatus
                          )
                        }
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs font-semibold"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PAID">PAID</option>
                        <option value="ASSEMBLING">ASSEMBLING</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>
                  </div>
                  <ul className="space-y-1 font-mono text-xs text-slate-700">
                    {ord.items.map((it) => (
                      <li key={it.id} className="flex justify-between">
                        <span>
                          {it.quantity}x {it.nameSnapshot}
                        </span>
                        <span>${(it.unitPrice * it.quantity).toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {tab === "users" && (
            <div className="space-y-8">
              <div className="rounded-md border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900">
                  Registered Pilots & Roles
                </h2>
                <div className="mt-4 divide-y divide-slate-100 text-xs">
                  {usersList.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{u.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {u.email} · {u.orderCount} orders
                        </p>
                      </div>
                      <select
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        onChange={(e) =>
                          handleRoleChange(u.id, e.target.value as UserRole)
                        }
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs font-semibold"
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-base font-bold text-slate-900">
                  Support & Enterprise Inbox ({messagesList.length})
                </h2>
                {messagesList.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-md border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {m.subject}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {m.name} ({m.email}) · {m.createdAt}
                        </p>
                      </div>
                      <span className="rounded bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                        {m.status}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">
                      {m.message}
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        placeholder="Write engineering response..."
                        value={replyDrafts[m.id] ?? m.adminReply ?? ""}
                        onChange={(e) =>
                          setReplyDrafts({
                            ...replyDrafts,
                            [m.id]: e.target.value,
                          })
                        }
                        className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleReplyMessage(
                            m.id,
                            "RESOLVED",
                            replyDrafts[m.id] ?? m.adminReply ?? ""
                          )
                        }
                        className="rounded bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Reply & Resolve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
