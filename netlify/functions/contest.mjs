// 比赛系统接口(/game):POST { action, ...body },组织者操作带 authToken(Supabase 登录态)。业务在 _contest-core.mjs。
import { withCors } from "./_cors.mjs";
import { getStore } from "@netlify/blobs";
import * as SECRETS from "./_secrets.mjs";
import { makeCore } from "./_contest-core.mjs";

const SUPABASE_URL = "https://byjwwrhsafsuzgiydiuy.supabase.co";
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ5and3cmhzYWZzdXpnaXlkaXV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgyOTAxMjUsImV4cCI6MjEwMzg2NjEyNX0.3HIGb2oNNZR5O9J3hXmNr52ceBL4IQq4WTcHr-5IvNI";
const json = (statusCode, body) => ({ statusCode, headers: { "content-type": "application/json", "cache-control": "no-store" }, body: JSON.stringify(body) });

function store() {
  const siteID = process.env.NETLIFY_SITE_ID || SECRETS.NETLIFY_SITE_ID, token = process.env.NETLIFY_BLOBS_TOKEN || SECRETS.NETLIFY_BLOBS_TOKEN;
  return siteID && token ? getStore({ name: "contest", siteID, token, consistency: "strong" }) : getStore({ name: "contest", consistency: "strong" });
}
let core;
function getCore() {
  if (core) return core;
  const s = store();
  core = makeCore({
    get: (k) => s.get(k, { type: "json" }).catch(() => null),
    set: (k, v) => s.setJSON(k, v),
    list: async (prefix) => (await s.list({ prefix })).blobs.map((b) => b.key),
    hooks: { onRegistered, verifyAccount },
  });
  return core;
}
// 报名即开珠象账号(2026-12-01):账号 = 86<手机号>@phone.superbrainlab.org(与手机号注册同一规则),密码 = 报名初始密码,昵称 = 报名姓名。
// 已有账号(之前注册过珠象)不动密码,只返回 created:false,前端提示用原密码登录。
// 珠象账号密码校验(赛场登录双密码用):用 anon key 走一次密码登录,只看对不对,不留会话
export async function verifyAccount(phone, password) {
  if (!/^1\d{10}$/.test(phone) || !password) return false;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: `86${phone}@phone.superbrainlab.org`, password }) }).catch(() => null);
  return !!r?.ok;
}
export async function onRegistered({ phone, name, password, age, sync = false }) {
  const service = process.env.SUPABASE_SERVICE_ROLE || SECRETS.SUPABASE_SERVICE_ROLE;
  if (!service) { console.error("contest onRegistered: no service role"); return { created: false, error: true, reason: "config" }; }
  const email = `86${phone}@phone.superbrainlab.org`;
  const h = { apikey: service, Authorization: `Bearer ${service}`, "content-type": "application/json" };
  const meta = { nickname: name, name, phone: `+86${phone}`, contest: true, ...(age ? { birthYear: new Date().getFullYear() - age } : {}) };
  const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, { method: "POST", headers: h, body: JSON.stringify({ email, password, email_confirm: true, user_metadata: meta }) });
  if (r.ok) return { created: true, email };
  const t = await r.text().catch(() => "");
  if (!(r.status === 422 || /already|exists|registered/i.test(t))) { console.error("contest onRegistered create failed", r.status, t.slice(0, 300)); return { created: false, email, error: true, reason: "create" }; }
  if (!sync) return { created: false, email, exists: true };
  // 已有账号(2026-12-01 选手用报名密码登不上珠象):比赛系统开的账号(metadata.contest)→ 密码同步成最新报名密码(以最新提交为准);
  // 本人自己注册的珠象账号 → 不动密码,告诉前端「用珠象原来的密码」
  const u = await findUser(h, email);
  if (!u) { console.error("contest onRegistered: exists but not found", email); return { created: false, email, exists: true, reason: "lookup" }; }
  if (!u.user_metadata?.contest) return { created: false, email, exists: true, own: true };
  const up = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${u.id}`, { method: "PUT", headers: h, body: JSON.stringify({ password }) });
  if (!up.ok) { console.error("contest onRegistered: password sync failed", up.status, (await up.text().catch(() => "")).slice(0, 300)); return { created: false, email, exists: true, reason: "sync" }; }
  return { created: false, email, exists: true, synced: true };
}
async function findUser(h, email) {
  for (let page = 1; page <= 50; page++) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=200`, { headers: h });
    if (!r.ok) return null;
    const users = (await r.json()).users || [];
    const u = users.find((x) => String(x.email || "").toLowerCase() === email);
    if (u) return u;
    if (users.length < 200) return null;
  }
  return null;
}
const ORG_GATE = "314159265358979"; // 与 src/lib/adminGate.ts 的 ADMIN_PW 一致(该口令本就在网页代码里,属软门禁)
async function userOf(authToken) {
  if (!authToken) return null;
  const me = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${authToken}` } }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!me?.id) return null;
  // 手机号账号(<区号><号码>@phone.superbrainlab.org):解析出 11 位国内手机号,给「比赛备战」按手机号找报名记录
  const em = String(me.email || "").toLowerCase(); const mm = em.match(/^(\d{7,18})@phone\.superbrainlab\.org$/);
  const digits = mm ? mm[1] : ""; const phone = digits.length === 13 && digits.startsWith("86") ? digits.slice(2) : digits.length === 11 ? digits : "";
  const service = process.env.SUPABASE_SERVICE_ROLE || SECRETS.SUPABASE_SERVICE_ROLE;
  const roles = service ? await fetch(`${SUPABASE_URL}/rest/v1/user_roles?select=role&user_id=eq.${me.id}&role=eq.admin&limit=1`, { headers: { apikey: service, Authorization: `Bearer ${service}` } }).then((r) => r.json()).catch(() => []) : [];
  return { id: me.id, admin: Array.isArray(roles) && roles.length > 0, phone };
}
const inner = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method Not Allowed" });
  let body; try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "bad json" }); }
  const { action, authToken, gate, ...rest } = body;
  try {
    const user = await userOf(authToken);
    // 组织者口令(与 /admin 同一个;网页「组织者后台」口令门输对后随请求带上):登录用户带对口令 = 共享组织者,能看能管所有比赛
    if (user && gate === ORG_GATE) user.org = true;
    return json(200, await getCore()(action, rest, user));
  } catch (e) {
    return json(e.status || 500, { error: e.status ? e.message : "服务器出错,请稍后再试" });
  }
};
export const handler = withCors(inner);
