// /contest/me 正式赛场入口:手机号 + 密码登录 → 看到自己的考号 → 进入赛场(等组织者统一开始)。
// 2026-12-01 起赛前训练搬到训练系统的「比赛备战」(/prep),这里只管正式比赛。
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, LogOut, Trophy, Dumbbell } from "lucide-react";
import { api, cfgOf, cfgText, getToken, setToken, type Contest, type Reg } from "@/lib/contest";
import { Shell, Card, Btn, Field, inputCls, Err } from "./ui";

function Login({ onDone }: { onDone: () => void }) {
  const [phone, setPhone] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); setErr(""); try { const r = await api<{ token: string }>("login", { phone, password: pw }); setToken(r.token); onDone(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  return (
    <Shell title="正式赛场 · 考生登录" sub="账号就是报名时的手机号,密码是报名成功页上的密码">
      <Card className="mx-auto max-w-sm space-y-4">
        <Field label="手机号"><input className={inputCls} value={phone} inputMode="numeric" maxLength={11} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} /></Field>
        <Field label="密码"><input className={inputCls} value={pw} type="password" inputMode="numeric" onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} /></Field>
        <Err msg={err} />
        <Btn onClick={go} disabled={busy || phone.length !== 11 || !pw} className="w-full py-3 text-base">{busy ? "登录中…" : "登 录"}</Btn>
        <p className="text-center text-xs text-[#7a6a52]">赛前训练请登录珠象,进首页的「比赛备战」 → <Link to="/prep" className="underline">去备战</Link></p>
      </Card>
    </Shell>
  );
}

export default function ContestMe() {
  const [token, setTok] = useState(getToken());
  const [me, setMe] = useState<{ contest: Contest; reg: Reg; groupName: string } | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => { const t = getToken(); setTok(t); if (!t) return; api<{ contest: Contest; reg: Reg; groupName: string }>("me", { token: t }).then(setMe).catch((e) => { setErr(e.message); setToken(null); setTok(null); }); }, []);
  useEffect(load, [load]);
  if (!token) return <Login onDone={load} />;
  if (!me) return <Shell title="正式赛场"><div className="flex justify-center py-20">{err ? <Err msg={err} /> : <Loader2 className="h-6 w-6 animate-spin text-[#9c7a2e]" />}</div></Shell>;
  const { contest: c, reg } = me;
  const mine = c.events.filter((e) => reg.events.includes(e.id));
  return (
    <Shell title={c.title} sub="正式赛场" right={<button onClick={() => { setToken(null); setTok(null); setMe(null); }} className="flex items-center gap-1 text-sm text-[#7a5520]"><LogOut className="h-4 w-4" />退出</button>}>
      <Card className="mb-4 flex flex-wrap items-center gap-4">
        <div><p className="text-xs text-[#7a6a52]">考号</p><p className="font-mono text-3xl font-black">{reg.examNo}</p></div>
        <div><p className="text-xs text-[#7a6a52]">选手</p><p className="text-xl font-black">{reg.name} · {me.groupName}</p></div>
        <Link to="/contest/arena" className="ml-auto"><Btn tone="red" className="flex items-center gap-2 px-6 py-3 text-base"><Trophy className="h-5 w-5" />进入赛场</Btn></Link>
      </Card>
      <div className="space-y-3">
        <p className="text-sm font-bold text-[#7a5520]">已报项目(按 {me.groupName} 的比赛参数)</p>
        {mine.map((e) => (
          <Card key={e.id} className="p-4"><p className="text-lg font-black">{e.name}</p><p className="text-sm text-[#7a6a52]">{cfgText(cfgOf(c, reg.group, e.id))}</p></Card>
        ))}
        <Card className="flex flex-wrap items-center gap-3 bg-[#f6e7c1]">
          <Dumbbell className="h-6 w-6 text-[#9c7a2e]" />
          <div className="min-w-0 flex-1 text-sm text-[#5c4a30]">比赛当天到了这里等组织者统一开始即可。<b>赛前训练</b>在珠象训练系统的「比赛备战」里:用报名手机号 + 密码登录珠象,输入考号 {reg.examNo}。</div>
          <Link to={`/prep?cid=${c.id}&examNo=${reg.examNo}`}><Btn tone="dark" className="whitespace-nowrap">去备战训练</Btn></Link>
        </Card>
      </div>
    </Shell>
  );
}
