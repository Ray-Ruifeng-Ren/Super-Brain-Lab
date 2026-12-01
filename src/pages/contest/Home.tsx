// /contest 比赛系统首页:只给选手 / 家长看 —— 赛前训练(训练系统「比赛备战」)与正式赛场两个入口。
// 2026-12-01 用户「保证用户看不到组织者后台和排名」:组织者后台(/contest/admin)和大屏(/contest/screen/:id)不在这里露出,且都加了口令门。
import { Link } from "react-router-dom";
import { ClipboardList, Dumbbell, Trophy, Monitor } from "lucide-react";
import { Shell, Card } from "./ui";

const STAGES = [
  { icon: ClipboardList, n: "① 报名", items: ["扫码报名(每场一个二维码)", "填写姓名 · 组别 · 项目 · 手机号", "自动生成考号 + 密码,同时开通珠象账号"] },
  { icon: Dumbbell, n: "② 赛前训练", items: ["用报名手机号 + 密码登录珠象", "首页「比赛备战」,输入考号", "按组别和比赛参数模拟,速度可选"] },
  { icon: Trophy, n: "③ 正式比赛", items: ["比赛当天进「正式赛场」登录", "组织者统一开始,全部同时开始", "服务端统一计时,到点自动锁定"] },
  { icon: Monitor, n: "④ 出分", items: ["交卷即出做题数 · 正确数 · 得分", "组织者发布排名与奖项", "成绩按组别 × 项目导出"] },
];

export default function ContestHome() {
  return (
    <Shell title="珠象比赛系统" sub="报名 → 赛前训练 → 正式比赛 → 出分" wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/prep" className="group"><Card className="h-full transition group-hover:-translate-y-0.5 group-hover:shadow-md">
          <Dumbbell className="h-8 w-8 text-[#9c7a2e]" /><h2 className="mt-2 text-xl font-black">赛前训练(比赛备战)</h2>
          <p className="mt-1 text-sm text-[#7a6a52]">登录珠象 → 输入考号 → 按你报名的组别和项目模拟比赛,随时练</p></Card></Link>
        <Link to="/contest/me" className="group"><Card className="h-full bg-[#2B1A08]/95 text-[#F6E7C1] transition group-hover:-translate-y-0.5 group-hover:shadow-md">
          <Trophy className="h-8 w-8 text-[#E8CC8A]" /><h2 className="mt-2 text-xl font-black text-[#FBF5E6]">正式赛场</h2>
          <p className="mt-1 text-sm text-[#D9C69E]">比赛当天在这里用报名手机号登录,进入赛场等统一开始</p></Card></Link>
      </div>
      <h2 className="mb-3 mt-8 text-base font-black text-[#7a5520]">全流程</h2>
      <div className="grid gap-3 sm:grid-cols-4">
        {STAGES.map(({ icon: I, n, items }) => (
          <Card key={n} className="p-4">
            <div className="flex items-center gap-2"><I className="h-5 w-5 text-[#9c7a2e]" /><b className="text-base">{n}</b></div>
            <ul className="mt-2 space-y-1.5 text-sm text-[#5c4a30]">{items.map((x) => <li key={x} className="flex gap-1.5"><span className="text-[#c9a24a]">·</span>{x}</li>)}</ul>
          </Card>
        ))}
      </div>
    </Shell>
  );
}
