"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, Wrench, ArrowUpRight, Sparkles } from "lucide-react";
import { IconAdvisorMark } from "@/components/brand/AeroForgeBrand";

interface DroneCardPayload {
  slug: string;
  name: string;
  price: number;
  category: string;
  tagline: string;
  posterUrl?: string;
}

interface BuildPresetPayload {
  name: string;
  frameId: number;
  motorId: number;
  propellerId: number;
  stackId: number;
  cameraId: number;
  vtxId: number;
  batteryId: number;
  totalPrice: number;
  totalWeightGrams: number;
  thrustToWeightRatio: number;
  estimatedFlightMins: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const STARTER_PROMPTS = [
  "Build me a sub-250g cinematic FPV drone under $450",
  "Compare 4S vs 6S LiPo for 5-inch freestyle",
  "Recommend a long-range mountain drone with 30+ min flight",
];

function parseAssistantContent(raw: string) {
  const droneCards: DroneCardPayload[] = [];
  const buildPresets: BuildPresetPayload[] = [];

  const cleaned = raw
    .replace(/\[\[DRONE_CARD:(\{.*?\})\]\]/g, (_m, json) => {
      try {
        droneCards.push(JSON.parse(json) as DroneCardPayload);
      } catch {
        // ignore partial JSON while streaming
      }
      return "";
    })
    .replace(/\[\[BUILD_PRESET:(\{.*?\})\]\]/g, (_m, json) => {
      try {
        buildPresets.push(JSON.parse(json) as BuildPresetPayload);
      } catch {
        // ignore partial JSON while streaming
      }
      return "";
    })
    // Hide incomplete marker tokens mid-stream
    .replace(/\[\[(?:DRONE_CARD|BUILD_PRESET):[^\]]*$/g, "")
    .trim();

  return { cleaned, droneCards, buildPresets };
}

export function AdvisorChatPanel({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "AeroForge Propulsion & Avionics Advisor ready. Ask about 4S vs 6S powertrains, regulatory weight classes, or give me a budget and mission profile to generate a verified 3D build.",
    },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [sessionId] = useState(() => `adv-${Date.now()}`);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const assistantId = `a-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    setStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          sessionId,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Advisor request failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data) as { delta?: string };
            if (parsed.delta) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + parsed.delta }
                    : m
                )
              );
            }
          } catch {
            // ignore chunk parse error
          }
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  "Unable to reach telemetry advisor right now. Please try again.",
              }
            : m
        )
      );
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div
      className={`flex flex-col ${
        compact ? "h-full" : "h-[640px] rounded-lg border border-slate-200 bg-white shadow-sm"
      }`}
    >
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((msg) => {
          if (msg.role === "user") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-lg bg-slate-900 px-3.5 py-2.5 text-sm text-white">
                  {msg.content}
                </div>
              </div>
            );
          }

          const { cleaned, droneCards, buildPresets } = parseAssistantContent(
            msg.content
          );

          return (
            <div key={msg.id} className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded bg-sky-100 text-sky-700">
                <IconAdvisorMark className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                  {cleaned || (streaming ? "Querying inventory & compatibility rules..." : "")}
                </div>

                {droneCards.map((dc) => (
                  <Link
                    key={dc.slug}
                    href={`/drones/${dc.slug}`}
                    onClick={onNavigate}
                    className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-2.5 transition-colors hover:border-sky-400"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {dc.posterUrl && (
                        <img
                          src={dc.posterUrl}
                          alt={dc.name}
                          className="h-11 w-16 rounded object-cover bg-slate-900"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {dc.name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-500">
                          ${dc.price.toFixed(0)} · {dc.category.replace("_", " ")}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-sky-600" />
                  </Link>
                ))}

                {buildPresets.map((bp, idx) => {
                  const params = new URLSearchParams({
                    name: bp.name,
                    frameId: String(bp.frameId),
                    motorId: String(bp.motorId),
                    propellerId: String(bp.propellerId),
                    stackId: String(bp.stackId),
                    cameraId: String(bp.cameraId),
                    vtxId: String(bp.vtxId),
                    batteryId: String(bp.batteryId),
                  });
                  return (
                    <div
                      key={`${bp.name}-${idx}`}
                      className="rounded-md border border-amber-300 bg-amber-50/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {bp.name}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-900">
                          ${bp.totalPrice.toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-600">
                        {bp.totalWeightGrams}g AUW · {bp.thrustToWeightRatio}:1 TWR ·{" "}
                        {bp.estimatedFlightMins} min flight
                      </p>
                      <Link
                        href={`/builder?${params.toString()}`}
                        onClick={onNavigate}
                        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                      >
                        <Wrench className="h-3.5 w-3.5 text-amber-400" />
                        Load Build in 3D Configurator
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {messages.length <= 2 && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-4 py-2.5">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p)}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-xs text-slate-700 hover:border-sky-300 hover:bg-sky-50"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-amber-500" />
              {p}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about builds, 4S/6S LiPo, or budget recommendations..."
          aria-label="Ask AI Drone Advisor"
          className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
        >
          <Send className="h-4 w-4 text-amber-400" />
          <span className="sr-only sm:not-sr-only">Send</span>
        </button>
      </form>
    </div>
  );
}
