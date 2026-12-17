import OpenAI from "openai";
import { gt } from "drizzle-orm";
import { db, drones, components, chatLogs } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { evaluateBuildTelemetry, parseCompatibility } from "@/lib/telemetry/engine";

interface ChatRequestBody {
  message: string;
  sessionId?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}

function buildLocalCatalogReply(
  query: string,
  allDrones: Array<typeof drones.$inferSelect>,
  allComps: Array<typeof components.$inferSelect>
): string {
  const q = query.toLowerCase();

  // Extract budget if mentioned (prioritize $amount or "under N" over "250g")
  const budgetMatch =
    q.match(/\$\s*(\d{2,4})/) || q.match(/(?:under|budget|max)\s+\$?(\d{2,4})/i);
  const budget = budgetMatch ? Number(budgetMatch[1]) : null;

  const isBuildRequest =
    q.includes("build") ||
    q.includes("custom") ||
    q.includes("config") ||
    q.includes("parts") ||
    q.includes("setup");

  const isSub250 = q.includes("250") || q.includes("sub-250") || q.includes("sub250") || q.includes("travel") || q.includes("indoor") || q.includes("whoop") || q.includes("cinewhoop");
  const isLongRange = q.includes("long range") || q.includes("long-range") || q.includes("mountain") || q.includes("alpine") || q.includes("endurance") || q.includes("7 inch") || q.includes("7\"");
  const isRacing = q.includes("rac") || q.includes("speed") || q.includes("fast") || q.includes("track");
  const isCinema = q.includes("cinem") || q.includes("film") || q.includes("gimbal") || q.includes("4k") || q.includes("smooth");
  const isIndustrial = q.includes("agri") || q.includes("industr") || q.includes("lidar") || q.includes("thermal") || q.includes("survey") || q.includes("mapping");
  const isBatteryQuestion = q.includes("4s") || q.includes("6s") || q.includes("lipo") || q.includes("battery") || q.includes("li-ion");
  const isFpvVsGps = q.includes("fpv") && (q.includes("gps") || q.includes("stabiliz"));

  const lines: string[] = [];

  if (isBatteryQuestion && !isBuildRequest) {
    lines.push(
      "**4S vs 6S LiPo & Li-Ion Engineering Guide:**\n" +
        "- **6S (22.2V nominal, 1800–2000KV on 5\"):** Lower current draw for the same wattage, dramatically reduced voltage sag on full-throttle punch-outs, and cooler ESC FETs.\n" +
        "- **4S (14.8V nominal, 2400–2600KV on 5\" or 3100KV on 3.5\"):** Lighter battery weight for sub-250g micro/cinewhoop builds and slightly softer throttle resolution.\n" +
        "- **6S 21700 Li-Ion (4000mAh+):** Highest energy density (Wh/kg) for 25–40 minute long-range cruise, but limited to ~45A continuous discharge — avoid aggressive freestyle punch-outs."
    );
  }

  if (isFpvVsGps) {
    lines.push(
      "**Acro FPV vs. GPS-Stabilized Flight Modes:**\n" +
        "- **Acro / Rate Mode (FPV Freestyle & Racing):** No auto-leveling; sticks command angular velocity (deg/sec) for inverted dives, powerloops, and cinematic flow.\n" +
        "- **GPS Rescue / Position Hold (Cinema & Long-Range):** Uses M10 GNSS + barometer to hold altitude/position or automatically climb and return to home on signal loss."
    );
  }

  // Recommend matching RTF drones from live SQLite inventory
  let matchedDrones = allDrones.filter((d) => d.stock > 0);
  if (budget) {
    const within = matchedDrones.filter((d) => d.price <= budget);
    if (within.length > 0) matchedDrones = within;
  }

  if (isIndustrial) {
    matchedDrones = matchedDrones.filter((d) => d.category === "AGRICULTURE_INDUSTRIAL");
  } else if (isLongRange) {
    matchedDrones = matchedDrones.filter((d) => d.category === "LONG_RANGE");
  } else if (isRacing) {
    matchedDrones = matchedDrones.filter((d) => d.category === "RACING");
  } else if (isSub250) {
    matchedDrones = matchedDrones.filter(
      (d) =>
        d.category === "MICRO_TINYWHOOP" ||
        d.slug.includes("sub250") ||
        d.slug.includes("cinewhoop")
    );
  } else if (isCinema) {
    matchedDrones = matchedDrones.filter((d) => d.category === "CINEMATIC_CAMERA");
  }

  if (matchedDrones.length === 0) {
    matchedDrones = allDrones.filter((d) => d.featured).slice(0, 2);
  } else {
    matchedDrones = matchedDrones.slice(0, 2);
  }

  // Pick a compatible 7-part custom build from live SQLite components
  const bySlug = (slug: string) => allComps.find((c) => c.slug === slug);
  let frame = bySlug("frame-apex-x5-carbon");
  let motor = bySlug("motor-t2306-1950kv");
  let prop = bySlug("prop-5143-triblade");
  let stack = bySlug("stack-f722-60a-pro");
  let cam = bySlug("cam-o3-4k-module");
  let vtx = bySlug("vtx-o3-air-link");
  let bat = bySlug("bat-6s-1300-130c-lipo");
  let presetName = "Apex 5\" 6S Digital Freestyle";

  if (isSub250 || (budget && budget <= 460)) {
    frame = bySlug("frame-lumina-35-whoop");
    motor = bySlug("motor-cine2004-3100kv");
    prop = bySlug("prop-3520-5blade-duct");
    stack = bySlug("stack-aio-35a-25mm");
    cam = bySlug("cam-hdzero-lux-19");
    vtx = bySlug("vtx-hdzero-freestyle-v2");
    bat = bySlug("bat-4s-850-cinewhoop");
    presetName = "Lumina 3.5\" Micro Cinewhoop Spec";
  } else if (isLongRange) {
    frame = bySlug("frame-horizon-lr7-deadcat");
    motor = bySlug("motor-lr2806-1300kv");
    prop = bySlug("prop-7040-biblades");
    stack = bySlug("stack-h743-70a-heavy");
    cam = bySlug("cam-o3-4k-module");
    vtx = bySlug("vtx-o3-air-link");
    bat = bySlug("bat-6s-4000-liion");
    presetName = "Horizon 7\" Alpine Long-Range";
  } else if (isRacing) {
    frame = bySlug("frame-stratos-r1-race");
    motor = bySlug("motor-t2306-1950kv");
    prop = bySlug("prop-5048-race");
    stack = bySlug("stack-f405-45a-mini");
    cam = bySlug("cam-hdzero-lux-19");
    vtx = bySlug("vtx-hdzero-freestyle-v2");
    bat = bySlug("bat-6s-1300-130c-lipo");
    presetName = "Stratos R1 5\" Spec Racer";
  } else if (isCinema) {
    frame = bySlug("frame-horizon-lr7-deadcat");
    motor = bySlug("motor-lr2806-1300kv");
    prop = bySlug("prop-7040-biblades");
    stack = bySlug("stack-h743-70a-heavy");
    cam = bySlug("cam-gimbal-mini-2axis");
    vtx = bySlug("vtx-o3-air-link");
    bat = bySlug("bat-6s-4000-liion");
    presetName = "StabilAir 4K Gimbal Cinema Rig";
  }

  if (lines.length === 0) {
    lines.push(
      `Based on AeroForge's live inventory${budget ? ` under $${budget}` : ""}, here are the highest-fit platforms and a verified compatible custom build:`
    );
  }

  lines.push("\n**In-Stock Ready-to-Fly Recommendations:**");
  for (const d of matchedDrones) {
    const specs = JSON.parse(d.specsJson) as {
      flightTimeMins: number;
      maxSpeedKmh: number;
      weightGrams: number;
      cameraResolution: string;
    };
    lines.push(
      `- **${d.name}** ($${d.price}) — ${specs.weightGrams}g AUW, ${specs.flightTimeMins} min flight, ${specs.maxSpeedKmh} km/h, ${specs.cameraResolution} (${d.stock} in stock).`
    );
    lines.push(
      `[[DRONE_CARD:${JSON.stringify({
        slug: d.slug,
        name: d.name,
        price: d.price,
        category: d.category,
        tagline: d.tagline,
        posterUrl: d.posterUrl,
      })}]]`
    );
  }

  if (frame && motor && prop && stack && cam && vtx && bat) {
    const toIn = (c: typeof frame) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      price: c.price,
      weightGrams: c.weightGrams,
      compatibility: parseCompatibility(c.compatibilityJson),
    });
    const report = evaluateBuildTelemetry({
      frame: toIn(frame),
      motor: toIn(motor),
      propeller: toIn(prop),
      stack: toIn(stack),
      camera: toIn(cam),
      vtx: toIn(vtx),
      battery: toIn(bat),
    });

    lines.push(
      `\n**Verified Custom Configurator Build — ${presetName}:**\n` +
        `- Frame: ${frame.name}\n` +
        `- Motors (4x): ${motor.name}\n` +
        `- Props (4x): ${prop.name}\n` +
        `- Stack: ${stack.name}\n` +
        `- Camera: ${cam.name}\n` +
        `- VTX/RX: ${vtx.name}\n` +
        `- Battery: ${bat.name}\n` +
        `- **Telemetry:** ${report.totalWeightGrams}g AUW · ${report.thrustToWeightRatio}:1 TWR · ~${report.estimatedFlightMins} min hover · **$${report.totalPrice.toFixed(2)}**`
    );
    lines.push(
      `[[BUILD_PRESET:${JSON.stringify({
        name: presetName,
        frameId: frame.id,
        motorId: motor.id,
        propellerId: prop.id,
        stackId: stack.id,
        cameraId: cam.id,
        vtxId: vtx.id,
        batteryId: bat.id,
        totalPrice: report.totalPrice,
        totalWeightGrams: report.totalWeightGrams,
        thrustToWeightRatio: report.thrustToWeightRatio,
        estimatedFlightMins: report.estimatedFlightMins,
      })}]]`
    );
  }

  return lines.join("\n");
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    const body = (await req.json()) as ChatRequestBody;
    const message = body.message?.trim();
    const sessionId = body.sessionId || `sess-${Date.now()}`;

    if (!message) {
      return new Response(JSON.stringify({ error: "Message is required." }), {
        status: 400,
      });
    }

    // Persist user prompt
    db.insert(chatLogs)
      .values({
        sessionId,
        userId: user?.id ?? null,
        role: "user",
        content: message,
      })
      .run();

    const allDrones = db
      .select()
      .from(drones)
      .where(gt(drones.stock, 0))
      .all();

    const allComps = db
      .select()
      .from(components)
      .where(gt(components.stock, 0))
      .all();

    const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;

    const encoder = new TextEncoder();

    if (apiKey) {
      const isGemini = !process.env.OPENAI_API_KEY && Boolean(process.env.GEMINI_API_KEY);
      const client = new OpenAI({
        apiKey,
        ...(isGemini
          ? { baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/" }
          : {}),
      });

      const model =
        process.env.AI_MODEL || (isGemini ? "gemini-2.5-flash" : "gpt-4o-mini");

      const catalogSummary = {
        drones: allDrones.map((d) => ({
          slug: d.slug,
          name: d.name,
          category: d.category,
          price: d.price,
          stock: d.stock,
          specs: JSON.parse(d.specsJson),
        })),
        components: allComps.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          type: c.type,
          price: c.price,
          weightGrams: c.weightGrams,
          compatibility: JSON.parse(c.compatibilityJson),
        })),
      };

      const systemPrompt = `You are AeroForge AI Drone Advisor, a senior aerospace & FPV propulsion engineer.
Always recommend ONLY real in-stock products and exact component IDs from the live catalog JSON below.
When recommending a ready-to-fly drone, include on its own line:
[[DRONE_CARD:{"slug":"<slug>","name":"<name>","price":<number>,"category":"<category>","tagline":"<short>","posterUrl":"/posters/<slug>.svg"}]]
When recommending a 7-part custom build, verify mount patterns, prop max inch, and LiPo cell ratings match, and include on its own line:
[[BUILD_PRESET:{"name":"<build name>","frameId":<id>,"motorId":<id>,"propellerId":<id>,"stackId":<id>,"cameraId":<id>,"vtxId":<id>,"batteryId":<id>,"totalPrice":<num>,"totalWeightGrams":<num>,"thrustToWeightRatio":<num>,"estimatedFlightMins":<num>}]]

LIVE CATALOG:
${JSON.stringify(catalogSummary)}`;

      const historyMsgs = (body.history || []).slice(-6).map((h) => ({
        role: h.role,
        content: h.content,
      }));

      try {
        const completion = await client.chat.completions.create({
          model,
          stream: true,
          messages: [
            { role: "system", content: systemPrompt },
            ...historyMsgs,
            { role: "user", content: message },
          ],
        });

        let fullAssistantText = "";
        const stream = new ReadableStream({
          async start(controller) {
            try {
              for await (const chunk of completion) {
                const delta = chunk.choices[0]?.delta?.content || "";
                if (delta) {
                  fullAssistantText += delta;
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`)
                  );
                }
              }
              db.insert(chatLogs)
                .values({
                  sessionId,
                  userId: user?.id ?? null,
                  role: "assistant",
                  content: fullAssistantText,
                })
                .run();
              controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              controller.close();
            } catch (streamErr) {
              console.error("LLM stream error, falling back:", streamErr);
              const fallback = buildLocalCatalogReply(message, allDrones, allComps);
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ delta: fallback })}\n\n`)
              );
              controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              controller.close();
            }
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      } catch (apiErr) {
        console.warn("External AI provider error, using local advisor:", apiErr);
      }
    }

    // Local Smart Catalog Advisor (streams identically as SSE)
    const reply = buildLocalCatalogReply(message, allDrones, allComps);
    db.insert(chatLogs)
      .values({
        sessionId,
        userId: user?.id ?? null,
        role: "assistant",
        content: reply,
      })
      .run();

    const tokens = reply.match(/.{1,24}/gs) || [reply];
    const stream = new ReadableStream({
      async start(controller) {
        for (const t of tokens) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ delta: t })}\n\n`)
          );
          await new Promise((r) => setTimeout(r, 12));
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("Chat error:", err);
    return new Response(JSON.stringify({ error: "Advisor error." }), {
      status: 500,
    });
  }
}
