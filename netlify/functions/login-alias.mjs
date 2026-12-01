// 用注册时填的邮箱登录(2026-11-12 印度用户 SARADA:用手机号注册、附带填了邮箱,登录时填邮箱 → 找不到账号):
// 账号底层是 <区号><号码>@phone.superbrainlab.org,邮箱只存在资料里。这里把「资料里的邮箱」换算成真正的登录账号,
// 前端拿到后再用密码登录一次;密码不经过这里,查不到就返回空。
// POST { email } → { account: "919884010800@phone.superbrainlab.org" | null }
import { withCors } from "./_cors.mjs";
import * as SECRETS from "./_secrets.mjs";

const SUPABASE_URL = "https://byjwwrhsafsuzgiydiuy.supabase.co";
const json = (statusCode, body) => ({ statusCode, headers: { "content-type": "application/json", "cache-control": "no-store" }, body: JSON.stringify(body) });

const inner = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method Not Allowed" });
  let body; try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "bad json" }); }
  if (body.phone != null) return byPhone(body);
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith("@phone.superbrainlab.org") || email.endsWith("@stu.superbrainlab.org")) return json(200, { account: null });
  const service = process.env.SUPABASE_SERVICE_ROLE || SECRETS.SUPABASE_SERVICE_ROLE;
  if (!service) return json(500, { error: "服务端未配置" });
  const h = { apikey: service, Authorization: `Bearer ${service}` };
  try {
    const matches = [];
    for (let page = 1; page <= 50; page++) {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=200`, { headers: h });
      if (!r.ok) return json(502, { error: "查询失败" });
      const users = (await r.json()).users || [];
      for (const u of users) if (String(u.user_metadata?.signup_email || "").trim().toLowerCase() === email) matches.push(u);
      if (users.length < 200) break;
    }
    if (!matches.length) return json(200, { account: null });
    // 同一个邮箱注册了多次(如先打错手机号又重注册):取最近登录过的,否则取最新注册的
    matches.sort((a, b) => (b.last_sign_in_at || b.created_at).localeCompare(a.last_sign_in_at || a.created_at));
    return json(200, { account: matches[0].email });
  } catch {
    return json(500, { error: "服务器出错,请稍后再试" });
  }
};
// 2026-12-01 教练「班级管理里添加已有账号,按手机号搜不到」(比赛报名开的账号,家长只知道手机号):
// POST { phone, authToken } → { matches: [{ id, nickname }] }。必须已登录才查,只回 id + 昵称(昵称本来就公开可搜)。
async function byPhone(body) {
  const service = process.env.SUPABASE_SERVICE_ROLE || SECRETS.SUPABASE_SERVICE_ROLE;
  if (!service) return json(500, { error: "服务端未配置" });
  const token = String(body.authToken || "");
  const me = token ? await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: service, Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  if (!me?.id) return json(401, { error: "请先登录" });
  const raw = String(body.phone || "").replace(/[\s\-()]/g, "");
  const digits = raw.replace(/^\+/, "");
  if (!/^\d{6,15}$/.test(digits)) return json(200, { matches: [] });
  const want = new Set();
  if (raw.startsWith("+")) want.add(digits);
  else { want.add(digits); for (const cc of ["86", "1", "91", "60", "852", "853", "886", "65"]) want.add(cc + digits); }
  const h = { apikey: service, Authorization: `Bearer ${service}` };
  const found = [];
  for (let page = 1; page <= 50; page++) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=200`, { headers: h });
    if (!r.ok) return json(502, { error: "查询失败" });
    const users = (await r.json()).users || [];
    for (const u of users) {
      const local = String(u.email || "").split("@")[0];
      const dom = String(u.email || "").split("@")[1];
      if (dom === "phone.superbrainlab.org" && want.has(local)) found.push(u);
    }
    if (users.length < 200) break;
  }
  if (!found.length) return json(200, { matches: [] });
  const ids = found.map((u) => u.id);
  const prof = await fetch(`${SUPABASE_URL}/rest/v1/profiles?select=id,nickname&id=in.(${ids.join(",")})`, { headers: h }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const nick = new Map(prof.map((p) => [p.id, p.nickname]));
  return json(200, { matches: found.map((u) => ({ id: u.id, nickname: nick.get(u.id) || u.user_metadata?.nickname || u.user_metadata?.name || "(无昵称)" })) });
}
export const handler = withCors(inner);
