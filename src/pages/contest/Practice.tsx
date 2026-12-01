// 赛前训练 = 完全模拟比赛(2026-11-08 付海东「练习的内容完全模拟比赛:每个项目都是五分钟,题目难度完全一致,不是就给 10 题」):
// 按本组别本项目的比赛设置出题(各难度段 + 补足)、限时同比赛、3 秒倒数后开始、作答器同赛场(不显示对错、可选慢 / 中 / 快),到点出做题数 · 正确数。
// 2026-12-01 起从 /contest/me 搬到训练系统的「模拟备赛」(/prep),赛场页只管正式比赛。
import { useCallback, useEffect, useState } from "react";
import { Lock, Play } from "lucide-react";
import { cfgOf, cfgText, contestProblems, tiersOf, type Contest, type Ev, type Reg } from "@/lib/contest";
import type { HwProblem, HwResult } from "@/lib/homework";
import { ContestRun, TierPicker, loadTier, saveTier } from "./Run";
import { Card, Btn } from "./ui";

export function Practice({ c, reg, ev, onClose }: { c: Contest; reg: Reg; ev: Ev; onClose: () => void }) {
  const cfg = cfgOf(c, reg.group, ev.id);
  const [run, setRun] = useState<{ problems: HwProblem[]; startAt: number; endAt: number; key: string } | null>(null);
  const [score, setScore] = useState({ answered: 0, correct: 0 });
  const tierKey = `prep:${c.id}:${reg.group}:${ev.id}`;
  const [tier, setTierState] = useState(() => loadTier(tierKey));
  const setTier = useCallback((t: number) => { setTierState(t); saveTier(tierKey, t); }, [tierKey]);
  const [, tick] = useState(0);
  useEffect(() => { if (!run) return; const t = setInterval(() => tick((x) => x + 1), 200); return () => clearInterval(t); }, [run]);
  const onAnswer = useCallback((_i: number, r: HwResult) => setScore((x) => ({ answered: x.answered + 1, correct: x.correct + (r.correct ? 1 : 0) })), []);
  const go = () => { const t = Date.now(); setScore({ answered: 0, correct: 0 }); setRun({ problems: contestProblems(cfg), startAt: t + 3000, endAt: t + 3000 + cfg.minutes * 60000, key: String(t) }); };
  const quit = useCallback(() => setRun((r) => (r ? { ...r, endAt: Date.now() } : r)), []);
  if (run) {
    const t = Date.now();
    if (t < run.startAt) return <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#f3e9d2]"><p className="text-xl font-bold text-[#7a5520]">模拟比赛 · {ev.name} · 限时 {cfg.minutes} 分钟</p><p className="font-mono text-[10rem] font-black leading-none text-[#9e2a2b]">{Math.ceil((run.startAt - t) / 1000)}</p><TierPicker cfg={cfg} value={tier} onChange={setTier} /></div>;
    if (t < run.endAt) return <ContestRun runKey={run.key} cfg={cfg} problems={run.problems} title={`${ev.name} · 模拟比赛`} leftMs={run.endAt - t} onAnswer={onAnswer} onQuit={quit} initialTier={tier} onTierChange={setTier} />;
    return (
      <Card className="text-center">
        <Lock className="mx-auto h-10 w-10 text-[#9e2a2b]" />
        <p className="mt-2 text-2xl font-black">时间到 · {ev.name}</p>
        <div className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#f6e7c1] p-4"><p className="text-sm text-[#7a5520]">做题数</p><p className="text-5xl font-black">{score.answered}</p></div>
          <div className="rounded-xl bg-[#f6e7c1] p-4"><p className="text-sm text-[#7a5520]">正确数</p><p className="text-5xl font-black text-[#2e7d32]">{score.correct}</p></div>
        </div>
        <div className="mt-5 flex justify-center gap-3"><Btn onClick={go} className="flex items-center gap-1.5"><Play className="h-4 w-4" />再模拟一次</Btn><Btn tone="ghost" onClick={() => { setRun(null); onClose(); }}>返回</Btn></div>
      </Card>
    );
  }
  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-3"><b className="text-lg">{ev.name} · 赛前训练</b><button onClick={onClose} className="ml-auto text-sm text-[#7a5520] underline">返回</button></div>
      <p className="text-sm text-[#7a6a52]">完全模拟 {c.groups.find((g) => g.id === reg.group)?.name} 的比赛:{cfgText(cfg)}</p>
      {tiersOf(cfg) && <div className="py-2"><TierPicker cfg={cfg} value={tier} onChange={setTier} /></div>}
      <Btn onClick={go} className="flex items-center gap-1.5"><Play className="h-4 w-4" />开始模拟比赛(限时 {cfg.minutes} 分钟)</Btn>
    </Card>
  );
}

/** 已报项目列表 + 点开训练(备战页用) */
export function PracticeHub({ c, reg, groupName }: { c: Contest; reg: Reg; groupName: string }) {
  const [practice, setPractice] = useState<Ev | null>(null);
  const mine = c.events.filter((e) => reg.events.includes(e.id));
  if (practice) return <Practice c={c} reg={reg} ev={practice} onClose={() => setPractice(null)} />;
  return (
    <div className="space-y-3">
      <p className="text-sm font-bold text-[#7a5520]">已报项目(只显示你报名的项目,按 {groupName} 的比赛参数训练)</p>
      {mine.map((e) => (
        <Card key={e.id} className="flex items-center gap-4 p-4">
          <div><p className="text-lg font-black">{e.name}</p><p className="text-sm text-[#7a6a52]">{cfgText(cfgOf(c, reg.group, e.id))}</p></div>
          <Btn className="ml-auto flex items-center gap-1.5" onClick={() => setPractice(e)}><Play className="h-4 w-4" />开始训练</Btn>
        </Card>
      ))}
      {!mine.length && <Card><p className="text-sm text-[#7a6a52]">这场比赛你没有报任何项目。</p></Card>}
    </div>
  );
}
