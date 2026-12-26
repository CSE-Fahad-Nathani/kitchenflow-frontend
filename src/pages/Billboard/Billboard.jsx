import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Pause,
  Play,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { fetchMonthlyStatistics } from "../../api/dashboardApi";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const SAMPLE = [19850, 13365, 26560, 34017, 3300].map((amount, i) => ({
  week: i + 1,
  total_revenue: amount,
  total_orders: [29, 23, 31, 22, 2][i],
}));

const buildWeeks = (rows, month, year) =>
  rows.map((row) => {
    const number = Number(row.week);
    const start = (number - 1) * 7 + 1;
    const end = Math.min(number * 7, new Date(year, month, 0).getDate());
    return {
      number,
      start,
      end,
      month: MONTHS[month - 1],
      range: `${start}–${end} ${MONTHS[month - 1]}`,
      amount: money(row.total_revenue),
      value: Number(row.total_revenue || 0),
      orders: Number(row.total_orders || 0),
    };
  });

const Slide = ({ state, weeks, animation = "fade", children }) => {
  const render = (index, direction) => {
    const week = weeks[index];
    if (!week) return null;
    return (
      <div
        key={`${direction}-${state.seq}`}
        aria-hidden={direction === "out" ? true : undefined}
        className={`absolute inset-0 flex items-center ${
          state.seq > 0 ? `bb-${animation}-${direction}` : ""
        }`}
      >
        {children(week, index)}
      </div>
    );
  };

  return (
    <div className="relative flex-1 self-stretch min-w-0 overflow-hidden">
      {state.previous !== null && render(state.previous, "out")}
      {render(state.index, "in")}
    </div>
  );
};

const base =
  "relative w-full h-[48px] rounded-xl overflow-hidden flex items-center text-left";

const designs = [
  {
    name: "Soft Split Panel",
    description: "The week has its own softly colored panel on the left.",
    animation: "fade",
    className: "bg-white border border-stone-200/80 shadow-sm",
    render: (w) => (
      <>
        <div className="w-[88px] max-[359px]:w-[76px] self-stretch shrink-0 bg-orange-50 border-r border-orange-100 px-3 max-[359px]:px-2 flex flex-col justify-center">
          <span className="text-[14px] font-bold text-orange-700 leading-tight">
            Week {w.number}
          </span>
          <span className="text-[10.5px] text-orange-700/75 leading-tight whitespace-nowrap">
            {w.range}
          </span>
        </div>
        <div className="flex-1 min-w-0 px-3 flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-stone-500 whitespace-nowrap">
            Weekly Revenue
          </span>
          <span className="text-[17px] font-bold text-stone-900 tracking-tight tabular-nums">
            {w.amount}
          </span>
        </div>
      </>
    ),
  },
  {
    name: "Dark Billboard",
    description: "Dark card with a warm highlight on the week and a vertical slide.",
    animation: "vertical",
    className: "bg-stone-900 border border-stone-900 shadow-sm",
    render: (w) => (
      <div className="w-full px-3.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[15px] font-bold text-amber-300 leading-tight">
              Week {w.number}
            </span>
            <span className="text-[10.5px] text-stone-400">{w.range}</span>
          </div>
          <p className="text-[10.5px] text-stone-300 leading-tight">
            Weekly Revenue
          </p>
        </div>
        <span className="text-[17px] font-bold text-white tracking-tight tabular-nums shrink-0">
          {w.amount}
        </span>
      </div>
    ),
  },
  {
    name: "Clean Home Style",
    description: "Matches the Home cards, with a gentle fade and a timer line.",
    animation: "fade",
    className: "bg-white border border-stone-200/80 shadow-sm",
    progress: true,
    render: (w) => (
      <div className="w-full pl-3 pr-2.5 flex items-center gap-2.5">
        <div className="w-[3px] h-7 rounded-full bg-orange-500 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[14px] font-bold text-stone-900 leading-tight">
              Week {w.number}
            </span>
            <span className="text-[10.5px] text-stone-500">{w.range}</span>
          </div>
          <p className="text-[10.5px] text-stone-500 leading-tight">
            Weekly Revenue
          </p>
        </div>
        <span className="text-[16px] font-bold text-orange-600 tracking-tight tabular-nums shrink-0">
          {w.amount}
        </span>
        <ChevronRight size={14} className="text-stone-300 shrink-0 -ml-1" />
      </div>
    ),
  },
  {
    name: "Bill Receipt Style",
    description: "Receipt-style card with a dotted line leading to the amount.",
    animation: "horizontal",
    className: "bg-white border border-stone-300",
    render: (w) => (
      <div className="w-full px-3">
        <div className="flex items-center justify-between gap-2 text-[10px] leading-tight text-stone-500">
          <span className="uppercase tracking-[0.08em] font-semibold">
            Weekly Revenue
          </span>
          <span>{w.range}</span>
        </div>
        <div className="flex items-end gap-2 mt-0.5">
          <span className="text-[14px] font-extrabold text-stone-900 leading-tight shrink-0">
            Week {w.number}
          </span>
          <span className="flex-1 min-w-2 border-b-2 border-dotted border-stone-300 mb-[3px]" />
          <span className="text-[16px] font-extrabold text-orange-600 leading-tight tabular-nums shrink-0">
            {w.amount}
          </span>
        </div>
      </div>
    ),
  },
  {
    name: "Orange Billboard",
    description: "Full orange card with the amount inside a light panel.",
    animation: "horizontal",
    className:
      "bg-gradient-to-br from-orange-500 to-orange-600 border border-orange-500 text-white shadow-sm",
    render: (w) => (
      <div className="w-full pl-3.5 pr-1.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] font-bold leading-tight">Week {w.number}</p>
          <p className="text-[10.5px] text-orange-50 leading-tight whitespace-nowrap">
            {w.range}
          </p>
        </div>
        <span className="h-9 px-2.5 rounded-lg bg-white text-orange-600 flex flex-col items-end justify-center shrink-0">
          <span className="text-[9px] font-medium text-stone-500 leading-none">
            Weekly Revenue
          </span>
          <span className="text-[15px] font-bold leading-tight tabular-nums">
            {w.amount}
          </span>
        </span>
      </div>
    ),
  },
  {
    name: "Week Comparison",
    description: "Green card showing the change from the previous week.",
    animation: "fade",
    className: "bg-emerald-50 border border-emerald-200/80",
    render: (w, index, weeks) => {
      const previous = index > 0 ? weeks[index - 1] : null;
      const change =
        previous && previous.value > 0
          ? ((w.value - previous.value) / previous.value) * 100
          : null;
      const up = change !== null && change >= 0;
      const Icon = up ? TrendingUp : TrendingDown;
      return (
        <div className="w-full px-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-emerald-900 leading-tight">
              Week {w.number}
            </p>
            <p className="text-[10.5px] text-emerald-700 leading-tight whitespace-nowrap">
              Weekly Revenue · {w.range}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[15px] font-bold text-stone-900 leading-tight tabular-nums">
              {w.amount}
            </p>
            <p
              className={`flex items-center justify-end gap-0.5 text-[10px] font-semibold leading-tight ${
                change === null
                  ? "text-emerald-700"
                  : up
                  ? "text-emerald-700"
                  : "text-rose-600"
              }`}
            >
              {change === null ? (
                `${w.orders} orders`
              ) : (
                <>
                  <Icon size={11} />
                  {up ? "+" : ""}
                  {Math.round(change)}%
                </>
              )}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    name: "Calendar Date Block",
    description: "A small calendar shows the dates, beside a bold week title.",
    animation: "vertical",
    className: "bg-white border border-stone-200/80 shadow-sm",
    render: (w) => (
      <div className="w-full px-2 flex items-center gap-2.5">
        <div className="w-[42px] h-[36px] shrink-0 rounded-md border border-stone-200 overflow-hidden flex flex-col text-center">
          <span className="bg-orange-500 text-white text-[8.5px] font-bold uppercase leading-[13px] tracking-wider">
            {w.month}
          </span>
          <span className="flex-1 flex items-center justify-center text-[11px] font-bold text-stone-800 tabular-nums">
            {w.start}–{w.end}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-bold text-stone-900 leading-tight">
            Week {w.number}
          </p>
          <p className="text-[10.5px] text-stone-500 leading-tight">
            Weekly Revenue
          </p>
        </div>
        <span className="pr-1 text-[17px] font-bold text-stone-900 tracking-tight tabular-nums shrink-0">
          {w.amount}
        </span>
      </div>
    ),
  },
  {
    name: "Mini Bar Chart",
    description: "Small bars compare all weeks and highlight the displayed week.",
    animation: "fade",
    className: "bg-white border border-stone-200/80 shadow-sm",
    render: (w, index, weeks) => {
      const max = Math.max(...weeks.map((item) => item.value), 1);
      return (
        <div className="w-full px-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-bold text-orange-600 leading-tight">
              Week {w.number}
            </p>
            <p className="text-[10.5px] text-stone-500 leading-tight whitespace-nowrap">
              Weekly Revenue
            </p>
          </div>
          <div className="flex items-end gap-[3px] h-6 shrink-0" aria-hidden="true">
            {weeks.map((item, i) => (
              <span
                key={item.number}
                className={`w-[6px] rounded-sm ${
                  i === index ? "bg-orange-500" : "bg-orange-100"
                }`}
                style={{ height: `${Math.max(15, (item.value / max) * 100)}%` }}
              />
            ))}
          </div>
          <div className="text-right shrink-0 min-w-[68px] ml-1">
            <p className="text-[15px] font-bold text-stone-900 leading-tight tabular-nums">
              {w.amount}
            </p>
            <p className="text-[10px] text-stone-500 leading-tight whitespace-nowrap">
              {w.range}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    name: "Fixed Label Ticker",
    description: "Weekly Revenue stays still while the week and amount roll upward.",
    animation: "vertical",
    className: "bg-white border border-stone-200/80 shadow-sm",
    staticLayout: true,
    render: (w) => (
      <div className="w-full pl-3 pr-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[14px] font-bold text-stone-900 leading-tight">
            Week {w.number}
          </p>
          <p className="text-[10.5px] text-stone-500 leading-tight whitespace-nowrap">
            {w.range}
          </p>
        </div>
        <span className="text-[16px] font-bold text-orange-600 tracking-tight tabular-nums shrink-0">
          {w.amount}
        </span>
      </div>
    ),
  },
  {
    name: "Lavender Flip",
    description: "Soft lavender card that flips over to show the next week.",
    animation: "flip",
    className: "bg-violet-50 border border-violet-200/80",
    render: (w, index, weeks) => (
      <div className="w-full px-3.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[14px] font-bold text-violet-900 leading-tight">
            Week {w.number}
          </p>
          <p className="text-[10.5px] text-violet-700 leading-tight whitespace-nowrap">
            Weekly Revenue · {w.range}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[16px] font-bold text-violet-950 leading-tight tabular-nums">
            {w.amount}
          </p>
          <p className="text-[9.5px] text-violet-600 leading-tight">
            {index + 1} of {weeks.length}
          </p>
        </div>
      </div>
    ),
  },
];

const styles = `
@keyframes bbFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes bbFadeOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes bbVerticalIn { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } }
@keyframes bbVerticalOut { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(-100%); } }
@keyframes bbHorizontalIn { from { opacity: 0; transform: translateX(100%); } to { opacity: 1; transform: translateX(0); } }
@keyframes bbHorizontalOut { from { opacity: 1; transform: translateX(0); } to { opacity: 0; transform: translateX(-100%); } }
@keyframes bbFlipIn { 0%, 49% { opacity: 0; transform: perspective(500px) rotateX(-90deg); } 100% { opacity: 1; transform: perspective(500px) rotateX(0); } }
@keyframes bbFlipOut { 0% { opacity: 1; transform: perspective(500px) rotateX(0); } 50%, 100% { opacity: 0; transform: perspective(500px) rotateX(90deg); } }
@keyframes bbProgress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.bb-fade-in { animation: bbFadeIn .35s ease both; }
.bb-fade-out { animation: bbFadeOut .35s ease both; pointer-events: none; }
.bb-vertical-in { animation: bbVerticalIn .4s ease both; }
.bb-vertical-out { animation: bbVerticalOut .4s ease both; pointer-events: none; }
.bb-horizontal-in { animation: bbHorizontalIn .4s ease both; }
.bb-horizontal-out { animation: bbHorizontalOut .4s ease both; pointer-events: none; }
.bb-flip-in { animation: bbFlipIn .5s ease both; }
.bb-flip-out { animation: bbFlipOut .5s ease both; pointer-events: none; }
.bb-progress { transform-origin: left; animation: bbProgress 4s linear both; }
`;

const Billboard = () => {
  const navigate = useNavigate();
  const [weeks, setWeeks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sample, setSample] = useState(false);
  const [paused, setPaused] = useState(false);
  const [state, setState] = useState({ index: 0, previous: null, seq: 0 });

  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    fetchMonthlyStatistics(month, year)
      .then((data) => {
        if (!cancelled) {
          setWeeks(buildWeeks(data?.weekly_revenue || [], month, year));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSample(true);
          setWeeks(buildWeeks(SAMPLE, month, year));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const count = weeks.length;

  useEffect(() => {
    if (paused || count < 2) return undefined;
    const timer = setTimeout(() => {
      setState((s) => ({
        index: (s.index + 1) % count,
        previous: s.index,
        seq: s.seq + 1,
      }));
    }, 4000);
    return () => clearTimeout(timer);
  }, [paused, count, state.seq]);

  const next = () => {
    if (count < 2) return;
    setState((s) => ({
      index: (s.index + 1) % count,
      previous: s.index,
      seq: s.seq + 1,
    }));
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24">
      <style>{styles}</style>
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-5xl mx-auto px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/home")}
              aria-label="Back to Home"
              className="w-9 h-9 rounded-xl bg-white border border-stone-200/80 flex items-center justify-center text-stone-700 shrink-0"
            >
              <ArrowLeft size={17} />
            </button>
            <div className="flex-1 min-w-0">
              <h1 className="text-[15.5px] max-[359px]:text-[13.5px] font-bold text-stone-900 leading-tight">
                Weekly Revenue Designs
              </h1>
              <p className="text-[11px] text-stone-500">
                10 new options · 4 seconds each
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="h-8 px-2.5 rounded-lg bg-white border border-stone-200 text-[11.5px] font-semibold text-stone-700 flex items-center gap-1.5 shrink-0"
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
              {paused ? "Play" : "Pause"}
            </button>
          </div>
          <div className="mt-2 grid grid-cols-10 gap-1 md:flex md:gap-1.5">
            {designs.map((design, i) => (
              <button
                key={design.name}
                type="button"
                onClick={() =>
                  document
                    .getElementById(`billboard-design-${i + 1}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                  className="shrink-0 h-7 md:px-2.5 rounded-full bg-white border border-stone-200 text-[11px] font-semibold text-stone-600"
              >
                #{i + 1}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-4">
        <p className="text-[11.5px] text-stone-500 mb-4">
          All designs use the same size as Sunday Menu. Tap any card to see the
          next week.
          {sample && " Showing sample data because revenue could not be loaded."}
        </p>

        {loading ? (
          <p className="text-sm text-stone-500 py-8 text-center">
            Loading weekly revenue…
          </p>
        ) : count === 0 ? (
          <p className="text-sm text-stone-500 py-8 text-center">
            No weekly revenue data for this month.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
            {designs.map((design, i) => (
              <section
                key={design.name}
                id={`billboard-design-${i + 1}`}
                className="w-full max-w-md mx-auto scroll-mt-28"
              >
                <h2 className="text-[13px] font-bold text-stone-800">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-stone-900 text-white text-[11px] mr-1.5 tabular-nums">
                    {i + 1}
                  </span>
                  {design.name}
                </h2>
                <p className="text-[11px] text-stone-500 mt-0.5 mb-2">
                  {design.description}
                </p>

                <div className="space-y-2">
                  <div className="w-full h-[48px] bg-white rounded-xl border border-stone-200/80 shadow-[0_1px_6px_rgba(28,25,23,0.04)] px-2 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 bg-amber-50 border-amber-100 text-amber-600">
                      <Star size={15} />
                    </div>
                    <div>
                      <p className="font-semibold text-[13px] text-stone-900 leading-tight">
                        Sunday Menu
                      </p>
                      <p className="text-[10.5px] text-stone-500 leading-tight">
                        Create poster
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={next}
                    data-billboard={i + 1}
                    className={`${base} ${design.className}`}
                  >
                    {design.staticLayout && (
                      <div className="w-[76px] self-stretch shrink-0 pl-3 flex items-center">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 leading-tight">
                          Weekly
                          <br />
                          Revenue
                        </span>
                      </div>
                    )}
                    {design.staticLayout && (
                      <span className="w-px h-7 bg-stone-200 ml-2 shrink-0" />
                    )}
                    <Slide
                      state={state}
                      weeks={weeks}
                      animation={design.animation}
                    >
                      {(w, index) => design.render(w, index, weeks)}
                    </Slide>
                    {design.progress && count > 1 && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-orange-50">
                        <span
                          key={state.seq}
                          className="bb-progress block h-full bg-orange-400"
                          style={{
                            animationPlayState: paused ? "paused" : "running",
                          }}
                        />
                      </span>
                    )}
                  </button>
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Billboard;
