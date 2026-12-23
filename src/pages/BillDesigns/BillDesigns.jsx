import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import {
  NORMAL_BILL_VARIANTS,
  REMINDER_VARIANTS,
  BillVariantPreview,
} from "./designs";
import { sampleOrder } from "./sampleOrder";

const BillDesigns = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("bill");
  const isReminder = mode === "reminder";
  const variants = isReminder ? REMINDER_VARIANTS : NORMAL_BILL_VARIANTS;

  const jumpTo = (id) => {
    document
      .getElementById(`variant-${mode}-${id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-md px-4 pt-safe pb-3 space-y-3 border-b border-stone-200/70">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/home")}
            aria-label="Back"
            className="press-scale w-10 h-10 rounded-xl bg-white border border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.05)] text-stone-700 flex items-center justify-center shrink-0"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-orange-600">
              Bill Designs
            </p>
            <h1 className="text-[1.15rem] font-bold text-stone-900 leading-tight">
              {isReminder
                ? "Selected Reminder (#1)"
                : `Normal Bill Borders (${NORMAL_BILL_VARIANTS.length})`}
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1 rounded-xl">
          {[
            { id: "bill", label: `Normal Bill (${NORMAL_BILL_VARIANTS.length})` },
            { id: "reminder", label: "Reminder (#1 ✓)" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`h-8 rounded-lg text-[12px] font-semibold transition-all ${
                mode === tab.id
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-500"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {variants.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => jumpTo(v.id)}
                className="shrink-0 h-7 px-2.5 rounded-full bg-white border border-stone-200 text-[11px] font-semibold text-stone-600 active:bg-stone-100"
              >
                #{v.id}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="px-4 pt-4 space-y-5">
        {variants.map((variant) => (
          <section
            key={`${mode}-${variant.id}`}
            id={`variant-${mode}-${variant.id}`}
            className="scroll-mt-44 space-y-2"
          >
            <div>
              <h2 className="text-[14px] font-bold text-stone-900">
                #{variant.id} {variant.name}
              </h2>
              <p className="text-[12px] text-stone-500 mt-0.5">{variant.note}</p>
            </div>

            <div className="bg-stone-200/60 rounded-2xl p-3">
              <BillVariantPreview
                variant={variant}
                order={sampleOrder}
                isReminder={isReminder}
                reminderCount={1}
              />
            </div>
          </section>
        ))}
      </main>
    </div>
  );
};

export default BillDesigns;
