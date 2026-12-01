// /prep 比赛备战(2026-12-01 用户「赛前训练放入我们的训练系统,增加一本书是比赛备战,需要输入考号」):
// 报名时的手机号 + 密码就是珠象账号(昵称 = 报名姓名)→ 登录珠象后进这本书 → 列出这个手机号报过的比赛 → 输入考号核对 → 按比赛参数模拟训练(同赛场作答器)。
// 报名成功页会带 ?cid=&examNo= 直接跳进来,自动核对考号。正式比赛仍走 /contest/me「进入赛场」。
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, Trophy, KeyRound, LogOut } from "lucide-react";
import { api, setToken, type Contest, type Reg } from "@/lib/contest";
import { RequireLogin } from "@/components/RequireLogin";
import { PracticeHub } from "./contest/Practice";
import { Shell, Card, Btn, Field, inputCls, Err } from "./contest/ui";
import { cn } from "@/lib/utils";

type PrepC = { cid: string; title: string; date: string; groupName: string; events: string[]; at: number };
type Me = { contest: Contest; reg: Reg; groupName: string };

function PrepInner() {
  const [sp] = useSearchParams();
  const [list, setList] = useState<PrepC[] | null>(null), [err, setErr] = useState("");
  const [cid, setCid] = useState(sp.get("cid") ?? ""), [examNo, setExamNo] = useState((sp.get("examNo") ?? "").toUpperCase());
  const [busy, setBusy] = useState(false), [me, setMe] = useState<Me | null>(null);
  const auto = useRef(false);
  useEffect(() => {
    api<{ contests: PrepC[] }>("prepContests", {}, true)
      .then((r) => { setList(r.contests); if (!sp.get("cid") && r.contests.length === 1) setCid(r.contests[0].cid); })
      .catch((e) => { setList([]); setErr((e as Error).message); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = useCallback(async (c = cid, n = examNo) => {
    if (!c || !n) return;
    setBusy(true); setErr("");
    try { const r = await api<{ token: string }>("prepLogin", { cid: c, examNo: n }, true); setToken(r.token); setMe(await api<Me>("me", { token: r.token })); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }, [cid, examNo]);
  // 报名成功页带着考号跳过来:自动核对一次
  useEffect(() => { if (list && !auto.current && sp.get("cid") && sp.get("examNo")) { auto.current = true; void go(); } }, [list, go, sp]);

  if (me) {
    const { contest: c, reg } = me;
    return (
      <Shell title="比赛备战" sub={c.title} right={<button onClick={() => { setToken(null); setMe(null); }} className="flex items-center gap-1 text-sm text-[#7a5520]"><LogOut className="h-4 w-4" />换一场</button>}>
        <Card className="mb-4 flex flex-wrap items-center gap-4">
          <div><p className="text-xs text-[#7a6a52]">考号</p><p className="font-mono text-3xl font-black">{reg.examNo}</p></div>
          <div><p className="text-xs text-[#7a6a52]">选手</p><p className="text-xl font-black">{reg.name} · {me.groupName}</p></div>
          <Link to="/contest/me" className="ml-auto"><Btn tone="red" className="flex items-center gap-2 px-5 py-2.5"><Trophy className="h-5 w-5" />比赛当天进赛场</Btn></Link>
        </Card>
        <PracticeHub c={c} reg={reg} groupName={me.groupName} />
      </Shell>
    );
  }
  return (
    <Shell title="比赛备战" sub="按报名的比赛参数模拟训练,和正式比赛一模一样">
      {!list ? <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-[#9c7a2e]" /></div> : !list.length ? (
        <Card className="space-y-3">
          <p className="font-bold">这个账号还没有报名任何比赛</p>
          <p className="text-sm text-[#7a6a52]">比赛备战要用<b>报名时填的手机号</b>登录珠象(报名成功后,手机号 + 初始密码会自动成为珠象账号)。如果你用别的账号登录了,请退出后换报名手机号登录。</p>
          <Err msg={err} />
          <Link to="/" className="text-sm text-[#7a5520] underline">返回首页</Link>
        </Card>
      ) : (
        <Card className="space-y-4">
          <Field label="选择比赛">
            <div className="space-y-2">
              {list.map((x) => (
                <button key={x.cid} onClick={() => setCid(x.cid)} className={cn("block w-full rounded-xl border px-4 py-3 text-left", cid === x.cid ? "border-[#7a5520] bg-[#f6e7c1]" : "border-[#e2cfa4] bg-white")}>
                  <p className="font-black">{x.title}</p>
                  <p className="text-xs text-[#7a6a52]">{[x.date, x.groupName, x.events.join(" · ")].filter(Boolean).join(" · ")}</p>
                </button>
              ))}
            </div>
          </Field>
          <Field label="考号(报名成功页上的考号,如 A1425)">
            <input className={cn(inputCls, "font-mono text-xl uppercase")} value={examNo} autoCapitalize="characters" onChange={(e) => setExamNo(e.target.value.toUpperCase().replace(/\s/g, ""))} onKeyDown={(e) => e.key === "Enter" && go()} placeholder="输入考号" />
          </Field>
          <Err msg={err} />
          <Btn onClick={() => go()} disabled={busy || !cid || !examNo} className="flex w-full items-center justify-center gap-2 py-3 text-base"><KeyRound className="h-5 w-5" />{busy ? "核对中…" : "进入备战"}</Btn>
          <p className="text-xs text-[#7a6a52]">忘了考号?回到报名时的二维码再报一次(同一手机号会提示覆盖),成功页会重新显示考号。</p>
        </Card>
      )}
    </Shell>
  );
}

export default function Prep() {
  return <RequireLogin><PrepInner /></RequireLogin>;
}
