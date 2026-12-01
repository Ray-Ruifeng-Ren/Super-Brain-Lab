// /contest/join/:cid 扫码报名:姓名 · 身份证号(自动算年龄)· 照片 · 组别 · 项目 · 手机号 → 考号 + 初始密码(2026-11-08 加身份证 / 照片 / 年龄)
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Camera, CheckCircle2, Loader2, Dumbbell } from "lucide-react";
import { ageFromId, api, cfgOf, cfgText, cfgBrief, idValid, setToken, shrinkPhoto, type Contest } from "@/lib/contest";
import { Shell, Card, Btn, Field, inputCls, Err } from "./ui";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export default function ContestJoin() {
  const { cid = "" } = useParams();
  const [c, setC] = useState<Contest | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [school, setSchool] = useState("");
  const [group, setGroup] = useState(""), [events, setEvents] = useState<string[]>([]);
  const [detail, setDetail] = useState<Set<string>>(new Set()); // 展开了题型详情的项目
  const [idNo, setIdNo] = useState(""), [photo, setPhoto] = useState<{ photo: string; thumb: string } | null>(null), [agree, setAgree] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const lite = !!c?.lite; // 线上活动:免身份证与照片(2026-11-29)
  const idOk = lite ? true : idValid(idNo), age = idValid(idNo) ? ageFromId(idNo) : null;
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  type Account = { created: boolean; exists?: boolean; email?: string; error?: boolean } | null;
  const [done, setDone] = useState<{ examNo: string; password: string; name: string; group: string; updated?: boolean; account?: Account; signedIn?: boolean } | null>(null);
  useEffect(() => { api<{ contest: Contest }>("contestInfo", { cid }).then((r) => { setC(r.contest); setGroup(r.contest.groups[0]?.id ?? ""); }).catch((e) => setLoadErr(e.message)); }, [cid]);
  const closed = !!c?.regDeadline && Date.now() > new Date(c.regDeadline).getTime();

  const submit = async () => {
    setErr(""); setBusy(true);
    try {
      const body = { cid, name, phone, school, group, events, idNo, photo: photo?.photo, thumb: photo?.thumb };
      let r: { examNo: string; password: string; name: string; group: string; updated?: boolean; account?: Account };
      try { r = await api("register", body); }
      catch (e) {
        // 同一手机号再报:弹窗确认后覆盖(2026-12-01 用户「以最新提交的为准」)
        if (!/已经报过名/.test((e as Error).message)) throw e;
        if (!window.confirm("这个手机号已经报过名了。\n要用这次填写的信息覆盖之前的报名吗?\n姓名、组别、项目都以这次为准,并重新生成一个新密码。")) { setBusy(false); return; }
        r = await api("register", { ...body, overwrite: true });
      }
      setDone(r);
      const l = await api<{ token: string }>("login", { cid, phone, password: r.password }); setToken(l.token);
      // 报名即开珠象账号(2026-12-01):手机号 + 报名密码 = 珠象账号,这里顺手登录珠象,点「去赛前训练」直接进「比赛备战」
      if (r.account?.created && r.account.email) {
        try { const { error } = await supabase.auth.signInWithPassword({ email: r.account.email, password: r.password }); if (!error) setDone({ ...r, signedIn: true }); } catch { /* 登不上就让用户自己登 */ }
      }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  if (loadErr) return <Shell title="比赛报名"><Card><Err msg={loadErr} /></Card></Shell>;
  if (!c) return <Shell title="比赛报名"><div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-[#9c7a2e]" /></div></Shell>;
  if (done) return (
    <Shell title="报名成功" sub={c.title}>
      <Card className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#2e7d32]" />
        <p className="mt-3 text-lg font-black">{done.name} · {done.group}</p>
        <div className="mx-auto mt-4 grid max-w-sm grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#f6e7c1] p-3"><p className="text-xs text-[#7a5520]">考号</p><p className="font-mono text-3xl font-black">{done.examNo}</p></div>
          <div className="rounded-xl bg-[#f6e7c1] p-3"><p className="text-xs text-[#7a5520]">初始密码</p><p className="font-mono text-3xl font-black">{done.password}</p></div>
        </div>
        <p className="mt-4 text-sm text-[#5c4a30]">账号就是手机号 <b>{phone}</b>。请截图保存考号和密码,比赛当天在「正式赛场」登录。{done.updated && <b className="block text-[#9e2a2b]">报名信息已按本次提交更新,密码是新的,旧密码作废。</b>}</p>
        <div className="mx-auto mt-3 max-w-md rounded-xl bg-[#faf3e3] px-4 py-3 text-left text-sm text-[#5c4a30]">
          {done.account?.created
            ? <>这个手机号 + 密码<b>同时就是你的珠象账号</b>(昵称 {done.name}){done.signedIn ? ",已自动登录" : ""}。赛前训练在珠象首页的「比赛备战」这本书里,输入考号 <b className="font-mono">{done.examNo}</b> 即可。</>
            : done.account?.exists
            ? <>这个手机号之前已注册过珠象,<b>珠象的密码不变</b>(用你原来的密码登录珠象);上面的密码只用于比赛当天进赛场。赛前训练在珠象首页的「比赛备战」里,输入考号 <b className="font-mono">{done.examNo}</b>。</>
            : <>赛前训练在珠象首页的「比赛备战」里:用这个手机号登录珠象后输入考号 <b className="font-mono">{done.examNo}</b>。</>}
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to={`/prep?cid=${cid}&examNo=${done.examNo}`}><Btn className="flex items-center gap-1.5"><Dumbbell className="h-4 w-4" />去赛前训练</Btn></Link>
          <Link to="/contest/me"><Btn tone="dark">比赛当天进赛场</Btn></Link>
        </div>
      </Card>
    </Shell>
  );
  return (
    <Shell title="比赛报名" sub={c.title}>
      <p className="mb-3 text-right text-xs text-[#7a6a52]">已报过名?<Link to={`/prep?cid=${cid}`} className="ml-1 font-bold text-[#7a5520] underline">去赛前训练</Link><span className="mx-1">·</span><Link to="/contest/me" className="font-bold text-[#7a5520] underline">正式赛场</Link></p>
      <Card>
        {(c.date || c.venue) && <p className="mb-4 text-sm text-[#7a6a52]">{[c.date, c.venue].filter(Boolean).join(" · ")}{c.regDeadline && ` · 报名截止 ${new Date(c.regDeadline).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}`}</p>}
        {closed ? <Err msg="报名已截止" /> : (
          <div className="space-y-4">
            <Field label="姓名"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="选手姓名" /></Field>
            {!lite && (<>
            <Field label="身份证号"><input className={inputCls} value={idNo} maxLength={18} autoComplete="off" onChange={(e) => setIdNo(e.target.value.toUpperCase().replace(/[^\dX]/g, ""))} placeholder="18 位,末位可能是 X" />
              {idNo.length === 18 && !idOk && <p className="mt-1 text-xs text-[#9e2a2b]">号码校验不通过,请核对</p>}</Field>
            <Field label="年龄"><div className="rounded-xl border border-[#e2cfa4] bg-[#faf3e3] px-4 py-3 text-[#5c4a30]">{age != null ? <><b className="text-lg">{age}</b> 周岁 <span className="text-xs text-[#7a6a52]">(按身份证出生日期自动计算)</span></> : <span className="text-sm text-[#a08b6a]">填好身份证号后自动计算</span>}</div></Field>
            <Field label="选手照片">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setPhoto({ photo: await shrinkPhoto(f, 480), thumb: await shrinkPhoto(f, 120, 0.7) }); } catch { setErr("照片读取失败,换一张试试"); } e.target.value = ""; }} />
              <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center gap-4 rounded-xl border border-dashed border-[#c9a24a] bg-white px-4 py-3 text-left">
                {photo ? <img src={photo.thumb} alt="选手照片" className="h-20 w-16 rounded-lg object-cover" /> : <span className="flex h-20 w-16 items-center justify-center rounded-lg bg-[#f6e7c1]"><Camera className="h-6 w-6 text-[#9c7a2e]" /></span>}
                <span className="text-sm text-[#7a5520]">{photo ? "已选好 · 点击更换" : "拍照或从相册选一张本人正面照"}<br /><span className="text-xs text-[#a08b6a]">比赛当天用于核对身份</span></span>
              </button>
            </Field>
            </>)}
            <Field label="手机号(登录账号)"><input className={inputCls} value={phone} inputMode="numeric" maxLength={11} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="11 位手机号" /></Field>
            <Field label="学校 / 机构(选填)"><input className={inputCls} value={school} onChange={(e) => setSchool(e.target.value)} /></Field>
            <Field label="组别">
              <div className="flex flex-wrap gap-2">{c.groups.map((g) => <button key={g.id} onClick={() => setGroup(g.id)} className={cn("rounded-full border px-4 py-2 text-sm font-bold", group === g.id ? "border-[#7a5520] bg-[#7a5520] text-white" : "border-[#d9c39b] bg-white text-[#7a5520]")}>{g.name}</button>)}</div>
            </Field>
            <Field label="项目(可多选)">
              <div className="space-y-2">{c.events.filter((e) => c.cfg?.[group]?.[e.id] != null).map((e) => { const on = events.includes(e.id), cf = cfgOf(c, group, e.id), open = detail.has(e.id); return (
                <div key={e.id} className={cn("rounded-xl border px-4 py-3", on ? "border-[#9c7a2e] bg-[#f6e7c1]" : "border-[#e2cfa4] bg-white")}>
                  <button onClick={() => setEvents((xs) => (on ? xs.filter((x) => x !== e.id) : [...xs, e.id]))} className="flex w-full items-center justify-between text-left">
                    <span className="text-base font-bold">{e.name}</span><span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", on ? "bg-[#7a5520] text-white" : "border border-[#d9c39b] text-[#7a6a52]")}>{on ? "已选 ✓" : "报名"}</span>
                  </button>
                  <p className="mt-1.5 text-xs text-[#7a6a52]">{cfgBrief(cf)} · <button type="button" className="underline" onClick={() => setDetail((d) => { const n = new Set(d); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n; })}>{open ? "收起" : "题型详情"}</button></p>
                  {open && <p className="mt-1 text-[11px] leading-relaxed text-[#8a7e70]">{cfgText(cf)}</p>}
                </div>); })}</div>
            </Field>
            <label className="flex items-start gap-2 text-xs leading-relaxed text-[#5c4a30]"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#7a5520]" />
              {lite ? "我是选手本人或其监护人,同意主办方为本次活动的报名与成绩公布收集姓名、手机号等信息。" : "我是选手本人或其监护人,同意主办方为本次比赛的报名审核、身份核对和成绩公布收集上述信息(身份证号、照片只给主办方核对使用,不公开)。"}</label>
            <Err msg={err} />
            <Btn onClick={submit} disabled={busy || !name || !idOk || (!lite && !photo) || !agree || phone.length !== 11 || !events.length} className="w-full py-3 text-base">{busy ? "提交中…" : "确认提交"}</Btn>
            {(!idOk || (!lite && !photo) || !agree) && name && <p className="-mt-2 text-center text-xs text-[#a08b6a]">{!idOk ? "请填写正确的身份证号" : !lite && !photo ? "请上传选手照片" : "请勾选同意"}</p>}
          </div>
        )}
      </Card>
    </Shell>
  );
}
