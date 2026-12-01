// /prep 比赛备战(2026-12-01 用户「输入自己的考号就可以直接模拟练习,不用手机号校验」):
// 登录珠象后输入考号 → 找到报名的比赛 / 组别 / 项目 → 按比赛参数模拟训练(本机出题判分,不碰比赛成绩)。
// 报名成功页 / 赛场页带 ?examNo=(可带 cid)直接进。正式比赛仍走 /contest/me(手机号 + 密码)。
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Trophy, KeyRound, ArrowLeft } from "lucide-react";
import { api, type Contest, type Reg } from "@/lib/contest";
import { RequireLogin } from "@/components/RequireLogin";
import { PracticeHub } from "./contest/Practice";
import { Shell, Card, Btn, Field, inputCls, Err } from "./contest/ui";
import { cn } from "@/lib/utils";

type Match = { contest: Contest; reg: Reg; groupName: string; date: string };
const LAST = "prep:lastExamNo";

// 2026-12-01 用户「用备战功能一定要登录,登录后输入考号就可以」
export default function Prep() {
  return <RequireLogin><PrepInner /></RequireLogin>;
}

function PrepInner() {
  const [sp] = useSearchParams();
  const fromUrl = (sp.get("examNo") ?? "").toUpperCase();
  const [examNo, setExamNo] = useState(() => { if (fromUrl) return fromUrl; try { return localStorage.getItem(LAST) ?? ""; } catch { return ""; } });
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [matches, setMatches] = useState<Match[] | null>(null), [pick, setPick] = useState<Match | null>(null);
  const auto = useRef(false);
  const go = useCallback(async (n = examNo) => {
    const no = n.trim().toUpperCase(); if (!no) return;
    setBusy(true); setErr("");
    try {
      const r = await api<{ matches: Match[] }>("prepByExamNo", { examNo: no, ...(sp.get("cid") ? { cid: sp.get("cid") } : {}) }, true); // 带登录态
      try { localStorage.setItem(LAST, no); } catch { /* noop */ }
      setMatches(r.matches); setPick(r.matches.length === 1 ? r.matches[0] : null);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }, [examNo, sp]);
  useEffect(() => { if (fromUrl && !auto.current) { auto.current = true; void go(fromUrl); } }, [fromUrl, go]);

  if (pick) {
    const { contest: c, reg } = pick;
    return (
      <Shell title="比赛备战" sub={c.title} right={<button onClick={() => { setPick(null); setMatches(null); }} className="flex items-center gap-1 text-sm text-[#7a5520]"><ArrowLeft className="h-4 w-4" />换考号</button>}>
        <Card className="mb-4 flex flex-wrap items-center gap-4">
          <div><p className="text-xs text-[#7a6a52]">考号</p><p className="font-mono text-3xl font-black">{reg.examNo}</p></div>
          <div><p className="text-xs text-[#7a6a52]">选手</p><p className="text-xl font-black">{reg.name} · {pick.groupName}</p></div>
          <Link to="/contest/me" className="ml-auto"><Btn tone="red" className="flex items-center gap-2 px-5 py-2.5"><Trophy className="h-5 w-5" />比赛当天进赛场</Btn></Link>
        </Card>
        <PracticeHub c={c} reg={reg} groupName={pick.groupName} />
      </Shell>
    );
  }
  return (
    <Shell title="比赛备战" sub="输入考号,按报名的组别和项目模拟比赛">
      <Card className="mx-auto max-w-md space-y-4">
        <Field label="考号(报名成功页上的考号,如 A1425)">
          <input className={cn(inputCls, "font-mono text-2xl uppercase tracking-widest")} value={examNo} autoCapitalize="characters" autoFocus
            onChange={(e) => setExamNo(e.target.value.toUpperCase().replace(/\s/g, ""))} onKeyDown={(e) => e.key === "Enter" && go()} placeholder="A1425" />
        </Field>
        <Err msg={err} />
        <Btn onClick={() => go()} disabled={busy || !examNo} className="flex w-full items-center justify-center gap-2 py-3 text-base"><KeyRound className="h-5 w-5" />{busy ? "查找中…" : "开始备战"}</Btn>
        {matches && matches.length > 1 && (
          <div className="space-y-2">
            <p className="text-sm font-bold text-[#7a5520]">这个考号在多场比赛里都有,选一场:</p>
            {matches.map((m) => (
              <button key={m.contest.id} onClick={() => setPick(m)} className="block w-full rounded-xl border border-[#e2cfa4] bg-white px-4 py-3 text-left">
                <p className="font-black">{m.contest.title}</p><p className="text-xs text-[#7a6a52]">{[m.date, m.groupName, m.reg.name].filter(Boolean).join(" · ")}</p>
              </button>
            ))}
          </div>
        )}
        <p className="text-xs text-[#7a6a52]">忘了考号?回到报名二维码,用同一个手机号再报一次,成功页会显示考号。</p>
      </Card>
    </Shell>
  );
}
