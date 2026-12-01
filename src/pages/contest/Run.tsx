// 比赛作答(赛场平板 + 赛前模拟共用,2026-11-08):训练系统作答器(比赛模式)+ 顶部剩余时间 + 右上角「慢 / 中 / 快」速度档。
// 付海东 / 用户 11-08:「按规定时间算题量,考生可以自己选快还是慢」「速度分三个档次」「管理员设各档每笔间隔」——
// 闪算 / 听算 / 马拉松 / 障碍算有速度档;换档从下一笔(听算、马拉松从下一题)生效。
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { fmtClock, runItem, tiersOf, tierText, DEFAULT_TIER, TIER_NAMES, type Cfg, type Problem } from "@/lib/contest";
import type { HwResult } from "@/lib/homework";
import { HomeworkRunner } from "@/components/HomeworkRunner";
import { cn } from "@/lib/utils";

const noop = () => {};

/** 开赛前选速度(2026-12-01 用户「比赛开始做题前可以设置快中慢,中间也能随时调,模拟和正式都生效」) */
export function TierPicker({ cfg, value, onChange, dark }: { cfg: Cfg; value: number; onChange: (t: number) => void; dark?: boolean }) {
  if (!tiersOf(cfg)) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      <p className={cn("text-sm font-bold", dark ? "text-[#E8CC8A]" : "text-[#7a5520]")}>选速度(比赛中右上角也能随时改)</p>
      <div className={cn("flex gap-2 rounded-full p-1.5", dark ? "bg-black/40" : "bg-[#2B1A08]/10")}>
        {TIER_NAMES.map((nm, k) => (
          <button key={nm} type="button" onClick={() => onChange(k)}
            className={cn("flex h-14 w-20 flex-col items-center justify-center rounded-full font-black transition-colors", value === k ? "bg-amber-400 text-black" : dark ? "text-white/80 hover:bg-white/10" : "text-[#5c4a30] hover:bg-white/60")}>
            <span className="text-xl leading-none">{nm}</span><span className="mt-0.5 text-[10px] font-normal opacity-75">{tierText(cfg, k)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const TIER_KEY = (k: string) => `contest:tier:${k}`;
/** 记住选的速度档(按场次 / 项目),刷新或断线重进也接着用 */
export const loadTier = (k: string): number => { try { const v = Number(localStorage.getItem(TIER_KEY(k))); return v >= 0 && v <= 2 && localStorage.getItem(TIER_KEY(k)) !== null ? v : DEFAULT_TIER; } catch { return DEFAULT_TIER; } };
export const saveTier = (k: string, t: number) => { try { localStorage.setItem(TIER_KEY(k), String(t)); } catch { /* noop */ } };

export function ContestRun({ cfg, problems, title, leftMs, onAnswer, startIdx = 0, runKey, onQuit, onLive, initialTier, onTierChange }: {
  cfg: Cfg; problems: Problem[]; title: string; leftMs: number; initialTier?: number; onTierChange?: (t: number) => void;
  onAnswer: (idx: number, r: HwResult, tier: number) => void; startIdx?: number; runKey: string; onQuit?: () => void;
  /** 大屏直播:上报第几题 / 看题或作答 / 已输入几位 / 速度档 */
  onLive?: (ev: { idx: number; phase: "play" | "answer"; typed: number; tier: number }) => void;
}) {
  const [tier, setTierState] = useState(initialTier ?? DEFAULT_TIER);
  const setTier = (k: number) => { setTierState(k); onTierChange?.(k); };
  const tierRef = useRef(tier); tierRef.current = tier;
  const lastEv = useRef<{ idx: number; phase: "play" | "answer"; typed: number } | null>(null);
  const liveFn = useCallback((ev: { idx: number; phase: "play" | "answer"; typed: number }) => { lastEv.current = ev; onLive?.({ ...ev, tier: tierRef.current }); }, [onLive]);
  useEffect(() => { if (lastEv.current) onLive?.({ ...lastEv.current, tier }); }, [tier]); // eslint-disable-line react-hooks/exhaustive-deps -- 换档:大屏按新速度重放
  const cfgKey = JSON.stringify(cfg);
  // 作答器的 item / contest 必须稳定(外层每 200ms 刷新倒计时,传新对象会让闪算每次重新开始)
  const item = useMemo(() => runItem(cfg, tier), [cfgKey, tier]); // eslint-disable-line react-hooks/exhaustive-deps
  const answerFn = useCallback((idx: number, r: HwResult) => onAnswer(idx, r, tierRef.current), [onAnswer]); // 交卷带上当时的速度档(档位系数计分)
  const contest = useMemo(() => ({ onAnswer: answerFn, startIdx, onLive: onLive ? liveFn : undefined }), [answerFn, startIdx, onLive, liveFn]);
  const tiers = tiersOf(cfg);
  return (
    <>
      <HomeworkRunner key={runKey} item={item} problems={problems} title={title} onExit={noop} contest={contest} />
      {/* 计时 / 速度档 / 结束练习挂到 body:赛前训练页外层 Shell / Card 有 transform 动画,fixed 元素会被困在卡片里看不见(2026-12-01 布施录屏) */}
      {createPortal(<>
      <div className="pointer-events-none fixed left-1/2 top-12 z-[60] -translate-x-1/2 rounded-full bg-[#9e2a2b] px-5 py-1 font-mono text-2xl font-black tabular-nums text-white shadow-lg">{fmtClock(leftMs)}</div>
      {tiers && (
        <div className="fixed right-3 top-24 z-[60] flex flex-col items-end gap-1">
          <div className="flex gap-1 rounded-full bg-black/55 p-1 shadow-lg backdrop-blur">
            {TIER_NAMES.map((nm, k) => (
              <button key={nm} onClick={() => setTier(k)} className={cn("h-10 w-12 rounded-full text-base font-black transition-colors", tier === k ? "bg-amber-400 text-black" : "text-white/80 hover:bg-white/15")}>{nm}</button>
            ))}
          </div>
          <span className="rounded-full bg-black/40 px-2 text-[11px] text-white/70">{tierText(cfg, tier)}</span>
        </div>
      )}
      {onQuit && <button onClick={onQuit} className="fixed left-3 top-12 z-[60] rounded-full border border-white/30 bg-black/40 px-3 py-1 text-xs text-white/80">结束练习</button>}
      </>, document.body)}
    </>
  );
}
