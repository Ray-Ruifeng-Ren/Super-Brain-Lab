// 管理口令门(2026-12-01 用户「组织者后台和大屏排名增加密码口令,和 admin 一样」):
// 与 /admin、/bill、/feedback 同一个口令(lib/adminGate),输过一次本标签页内都免输。只是软门禁,真正的权限校验仍在服务端。
import { useState, type ReactNode } from "react";
import { gateOpen, openGate } from "@/lib/adminGate";

export function AdminGate({ children, title = "组织者口令" }: { children: ReactNode; title?: string }) {
  const [gate, setGate] = useState(gateOpen);
  const [pw, setPw] = useState(""), [err, setErr] = useState("");
  if (gate) return <>{children}</>;
  const go = () => { if (openGate(pw)) setGate(true); else setErr("口令不对"); };
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 text-[#2B1A08]">
      <div aria-hidden className="paper-bg pointer-events-none fixed inset-0 z-0" />
      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[#d9c39b] bg-white/90 p-6 text-center shadow-sm">
        <p className="text-base font-black">{title}</p>
        <p className="mt-1 text-xs text-[#7a6a52]">这个页面只给比赛组织者使用</p>
        <input type="password" value={pw} autoFocus placeholder="请输入口令" className="mt-4 w-full rounded-xl border border-[#d9c39b] bg-white px-3 py-2.5 text-base outline-none focus:border-[#9c7a2e]"
          onChange={(e) => { setPw(e.target.value); setErr(""); }} onKeyDown={(e) => { if (e.key === "Enter") go(); }} />
        {err && <p className="mt-2 text-xs text-[#9e2a2b]">{err}</p>}
        <button disabled={!pw} onClick={go} className="mt-3 w-full rounded-full bg-[#7a5520] py-2.5 text-sm font-bold text-white disabled:opacity-50">进入</button>
      </div>
    </div>
  );
}
