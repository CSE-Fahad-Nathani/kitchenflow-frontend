import { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "../../components/Skeleton";

const cardClass =
  "w-full h-[48px] text-left bg-white rounded-xl border border-stone-200/80 shadow-[0_1px_6px_rgba(28,25,23,0.04)] px-2 py-2 flex items-center gap-2 max-[359px]:gap-1.5 max-[359px]:px-1.5 overflow-hidden";

const WeeklyRevenueBillboard = ({ monthlyTotal, loading, onClick }) => {
  const weeks = monthlyTotal?.weeks || [];
  const count = weeks.length;
  const [slide, setSlide] = useState({ index: 0, previous: null, seq: 0 });

  useEffect(() => {
    if (count < 2) return undefined;
    const timer = setInterval(() => {
      setSlide((s) => ({
        index: (s.index + 1) % count,
        previous: s.index % count,
        seq: s.seq + 1,
      }));
    }, 4000);
    return () => clearInterval(timer);
  }, [count]);

  const activeIndex = count > 0 ? slide.index % count : 0;

  const renderWeek = (week) => {
    const number = Number(week.week);
    const start = (number - 1) * 7 + 1;
    const end = Math.min(
      number * 7,
      new Date(monthlyTotal.year, monthlyTotal.month, 0).getDate()
    );
    const monthName = new Date(
      monthlyTotal.year,
      monthlyTotal.month - 1,
      1
    ).toLocaleDateString("en-IN", { month: "short" });

    return (
      <>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 min-w-0 mb-0.5">
            <span className="inline-flex items-center shrink-0 rounded-md bg-orange-600 px-1.5 py-[1px] font-bold text-[12px] text-white leading-tight whitespace-nowrap">
              Week {number}
            </span>
            <span className="font-semibold text-[12px] max-[359px]:text-[11px] text-stone-900 leading-tight truncate">
              Weekly Revenue
            </span>
          </span>
          <span className="block text-[10.5px] text-stone-500 leading-tight truncate">
            {start}–{end} {monthName}
          </span>
        </span>
        <span className="shrink-0 text-[15px] font-bold text-orange-600 tabular-nums">
          ₹
          {Number(week.total_revenue || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2,
          })}
        </span>
      </>
    );
  };

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid="weekly-revenue-billboard"
      className={`press-scale ${cardClass} active:border-orange-200 transition-colors`}
    >
      <span className="w-7 h-7 max-[359px]:w-6 max-[359px]:h-6 rounded-lg border flex items-center justify-center shrink-0 bg-orange-50 border-orange-100 text-orange-600">
        <BarChart3 size={15} />
      </span>

      <span className="relative block flex-1 min-w-0 h-full overflow-hidden">
        {count > 0 ? (
          <>
            {slide.previous !== null && weeks[slide.previous] && (
              <span
                key={`out-${slide.seq}`}
                aria-hidden="true"
                className="absolute inset-0 flex items-center gap-2 weekly-billboard-out"
              >
                {renderWeek(weeks[slide.previous])}
              </span>
            )}
            <span
              key={`in-${slide.seq}`}
              className={`absolute inset-0 flex items-center gap-2 ${
                slide.seq > 0 ? "weekly-billboard-in" : ""
              }`}
            >
              {renderWeek(weeks[activeIndex])}
            </span>
          </>
        ) : (
          <span className="absolute inset-0 flex items-center gap-2">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-[13px] text-stone-900 leading-tight truncate">
                Weekly Revenue
              </span>
              {!loading && (
                <span className="block text-[10.5px] text-stone-500 leading-tight truncate">
                  {monthlyTotal ? "No weekly data" : "Unable to load weekly revenue"}
                </span>
              )}
            </span>
            {loading ? (
              <Skeleton className="h-4 w-16 rounded-md shrink-0" />
            ) : (
              <span className="shrink-0 text-[15px] font-bold text-stone-400">
                {monthlyTotal ? "₹0" : "—"}
              </span>
            )}
          </span>
        )}
      </span>

      {count > 1 && (
        <span className="flex items-center gap-[3px] shrink-0 max-[359px]:hidden" aria-hidden="true">
          {weeks.map((week, i) => (
            <span
              key={week.week}
              className={`h-1 rounded-full transition-all ${
                i === activeIndex ? "w-2 bg-orange-500" : "w-1 bg-stone-300"
              }`}
            />
          ))}
        </span>
      )}
    </button>
  );
};

export default WeeklyRevenueBillboard;
