import {
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  FileStack,
  History,
  Receipt,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const options = [
  {
    id: "standard",
    title: "Standard Bill",
    description: "One customer, one order with dishes & delivery.",
    icon: Receipt,
    path: "/orders/standard",
    iconBox: "bg-orange-50 border-orange-100 text-orange-600",
  },
  {
    id: "tiffin",
    title: "Monthly Tiffin",
    description: "Daily rate × days with skipped dates excluded.",
    icon: CalendarRange,
    path: "/orders/monthly-tiffin",
    iconBox: "bg-amber-50 border-amber-100 text-amber-600",
  },
  {
    id: "datewise",
    title: "Date-wise Bill",
    description: "Different dishes & amounts for each day in one bill.",
    icon: FileStack,
    path: "/orders/datewise",
    iconBox: "bg-rose-50 border-rose-100 text-rose-600",
  },
  {
    id: "calendar",
    title: "Calendar Bill",
    description: "Pick dishes once, then tap dates served on a calendar.",
    icon: CalendarDays,
    path: "/orders/calendar",
    iconBox: "bg-teal-50 border-teal-100 text-teal-600",
  },
];

const BillTypeChooser = () => {
  const navigate = useNavigate();

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      {/* Warm Orange Header Banner */}
      <header className="relative bg-gradient-to-br from-orange-500 to-orange-600 px-4 pt-safe pb-6 rounded-b-[1.75rem] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.5)] overflow-hidden">
        <div className="absolute -top-12 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-amber-300/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/home")}
            aria-label="Back"
            className="press-scale w-10 h-10 rounded-xl bg-white/15 border border-white/20 text-white flex items-center justify-center shrink-0 active:bg-white/25 transition-colors"
          >
            <ArrowLeft size={18} />
          </button>

          <p className="text-orange-100 text-[11px] font-semibold uppercase tracking-[0.14em]">
            Arefa&apos;s Kitchen
          </p>
        </div>

        <div className="relative mt-4">
          <h1 className="text-[1.55rem] font-bold text-white leading-tight tracking-tight">
            Create Bill
          </h1>
          <p className="text-orange-100 text-[13px] mt-1">
            Choose a bill format to get started
          </p>
        </div>
      </header>

      {/* Bill Type Cards */}
      <main className="px-4 pt-4 space-y-3">
        {options.map((option) => {
          const Icon = option.icon;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => navigate(option.path)}
              className="press-scale group w-full text-left bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] p-4 flex items-center gap-3.5 active:border-orange-200 active:bg-orange-50/40 transition-colors"
            >
              <div
                className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${option.iconBox}`}
              >
                <Icon size={22} strokeWidth={2.1} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-[15.5px] font-bold text-stone-900 leading-tight">
                  {option.title}
                </h2>
                <p className="text-[12.5px] text-stone-500 mt-1 leading-snug">
                  {option.description}
                </p>
              </div>

              <ChevronRight
                size={18}
                className="text-stone-300 group-active:text-orange-500 shrink-0 transition-colors"
              />
            </button>
          );
        })}

        {/* Subtle History Shortcut */}
        <button
          type="button"
          onClick={() => navigate("/history")}
          className="press-scale w-full text-left rounded-2xl bg-stone-100/80 border border-stone-200/70 px-4 py-3 flex items-center justify-between gap-3 active:bg-stone-200/60 transition-colors mt-1"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <History size={16} className="text-stone-500 shrink-0" />
            <span className="text-[12.5px] font-medium text-stone-600 truncate">
              Need to edit an old bill? Open History
            </span>
          </div>
          <ChevronRight size={15} className="text-stone-400 shrink-0" />
        </button>
      </main>
    </div>
  );
};

export default BillTypeChooser;
