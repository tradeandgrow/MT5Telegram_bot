// ============================================================================
// MT5ManagerTelegram — 24/7 FREE Centralized Vendor Master Control Hub
// Deploy on Cloudflare Workers (100% Free Tier: 100k req/day, 24/7 HTTPS)
// Bind a Cloudflare KV Namespace named: BROKERS_KV
// Set Worker Environment Variable (Secret): HUB_SECRET (must match master_config.json)
// ============================================================================

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = request.headers.get("X-Hub-Key") || "";
    const expected = env.HUB_SECRET || "";

    if (!expected || key !== expected) {
      return jsonResp({ ok: false, error: "Unauthorized" }, 401);
    }

    // 1. POST /hb — Heartbeat from each deployed MT5ManagerTelegram.dll
    if (request.method === "POST" && url.pathname === "/hb") {
      try {
        const body = await request.json();
        const licId = String(body.license_id || body.mt5_company || "UNKNOWN").trim();
        const kvKey = "brk:" + licId;
        const nowSec = Math.floor(Date.now() / 1000);
        const nowIso = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";

        let existing = null;
        try {
          const raw = await env.BROKERS_KV.get(kvKey);
          if (raw) existing = JSON.parse(raw);
        } catch (_) {}

        const record = {
          license_id:     licId,
          mt5_company:    String(body.mt5_company || ""),
          display_name:   String(body.display_name || ""),
          bot_username:   String(body.bot_username || ""),
          server_name:    String(body.server_name || ""),
          server_id:      Number(body.server_id || 0),
          server_ip:      String(body.server_ip || request.headers.get("CF-Connecting-IP") || ""),
          license_type:   String(body.license_type || ""),
          expiry_date:    String(body.expiry_date || ""),
          bound_managers: Number(body.bound_managers || 0),
          plugin_build:   String(body.plugin_build || ""),
          first_seen_utc: (existing && existing.first_seen_utc) ? existing.first_seen_utc : nowIso,
          last_seen_utc:  nowIso,
          last_seen_sec:  nowSec,
          remote_locked:  existing ? Boolean(existing.remote_locked) : false
        };

        await env.BROKERS_KV.put(kvKey, JSON.stringify(record));
        return jsonResp({ ok: true, remote_locked: record.remote_locked });
      } catch (e) {
        return jsonResp({ ok: false, error: String(e) }, 400);
      }
    }

    // 2. GET /brokers — Fetch all registered brokers for Vendor SuperAdmin Telegram UI
    if (request.method === "GET" && url.pathname === "/brokers") {
      const list = await env.BROKERS_KV.list({ prefix: "brk:" });
      const nowSec = Math.floor(Date.now() / 1000);
      const brokers = [];
      for (const k of list.keys) {
        try {
          const raw = await env.BROKERS_KV.get(k.name);
          if (!raw) continue;
          const b = JSON.parse(raw);
          b.is_online = (nowSec - Number(b.last_seen_sec || 0)) <= 720; // Online if seen within 12 min
          brokers.push(b);
        } catch (_) {}
      }
      brokers.sort((a, b) => (b.is_online ? 1 : 0) - (a.is_online ? 1 : 0) || (b.last_seen_sec - a.last_seen_sec));
      return jsonResp({ ok: true, count: brokers.length, brokers });
    }

    // 3. POST /lock — Remote Lock / Unlock a Broker by license_id
    if (request.method === "POST" && url.pathname === "/lock") {
      try {
        const body = await request.json();
        const licId = String(body.license_id || "").trim();
        const lockState = Boolean(body.locked);
        const kvKey = "brk:" + licId;
        const raw = await env.BROKERS_KV.get(kvKey);
        if (!raw) return jsonResp({ ok: false, error: "Broker not found" }, 404);
        const b = JSON.parse(raw);
        b.remote_locked = lockState;
        await env.BROKERS_KV.put(kvKey, JSON.stringify(b));
        return jsonResp({ ok: true, license_id: licId, remote_locked: lockState });
      } catch (e) {
        return jsonResp({ ok: false, error: String(e) }, 400);
      }
    }

    return jsonResp({ ok: false, error: "Not Found" }, 404);
  }
};

function jsonResp(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
