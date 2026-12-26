import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Copy,
  Loader2,
  RefreshCw,
  UtensilsCrossed,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { fetchKitchenList } from "../../api/dashboardApi";
import DateInput from "../../components/DateInput";
import { Skeleton } from "../../components/Skeleton";
import { useToastStore } from "../../store/toastStore";
import { formatDisplayDate, toLocalDateInputValue } from "../../utils/formatDate";

const formatQty = (value) => {
  const qty = Number(value || 0);
  if (!Number.isFinite(qty)) return "0";
  return Number.isInteger(qty)
    ? String(qty)
    : qty.toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

const formatMoney = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const shouldGroupDish = (dish) => {
  const variants = dish?.variants || [];
  if (variants.length > 1) return true;
  return Boolean(variants[0]?.variant_name);
};

const copyText = async (text) => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back when clipboard permission is blocked.
    }
  }

  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(area);
  if (!copied) throw new Error("Copy failed");
};

const buildCopyText = (date, dishes, dayTotalAmount) => {
  const lines = [`Kitchen List`, formatDisplayDate(date), ""];

  dishes.forEach((dish) => {
    if (shouldGroupDish(dish)) {
      lines.push(dish.dish_name);
      dish.variants.forEach((variant) => {
        const label = variant.variant_name || "No variant";
        lines.push(`  ${label} × ${formatQty(variant.quantity)}`);
      });
    } else {
      lines.push(`${dish.dish_name} × ${formatQty(dish.total_quantity)}`);
    }
    lines.push("");
  });

  lines.push(`Day total = ${formatMoney(dayTotalAmount)}`);

  return lines.join("\n").trim();
};

const KitchenList = () => {
  const navigate = useNavigate();
  const toast = useToastStore();

  const [date, setDate] = useState(() => toLocalDateInputValue());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dishes, setDishes] = useState([]);
  const [dayTotalAmount, setDayTotalAmount] = useState(0);

  const loadList = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const data = await fetchKitchenList(date);
        setDishes(Array.isArray(data?.dishes) ? data.dishes : []);
        setDayTotalAmount(Number(data?.day_total_amount || 0));
      } catch (error) {
        console.error(error);
        setDishes([]);
        setDayTotalAmount(0);
        toast.error("Failed", "Unable to load kitchen list.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [date, toast]
  );

  useEffect(() => {
    loadList();
  }, [loadList]);

  const totalQty = useMemo(
    () =>
      dishes.reduce((sum, dish) => sum + Number(dish.total_quantity || 0), 0),
    [dishes]
  );

  const handleCopy = async () => {
    if (!dishes.length) {
      toast.warning("Empty", "No dishes to copy for this date.");
      return;
    }

    try {
      await copyText(buildCopyText(date, dishes, dayTotalAmount));
      toast.success("Copied", "Kitchen list copied.");
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to copy kitchen list.");
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-[calc(100dvh-4rem)] bg-[#FAF8F5] pb-28">
      <div className="px-4 pt-safe pb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate("/home")}
          aria-label="Back"
          className="press-scale w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-600 shrink-0"
        >
          <ArrowLeft size={18} />
        </button>

        <DateInput
          value={date}
          onChange={(next) => {
            if (next) setDate(next);
          }}
          className="flex-1"
        />

        <button
          type="button"
          onClick={() => loadList({ silent: true })}
          disabled={loading || refreshing}
          aria-label="Refresh kitchen list"
          className="press-scale w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-600 shrink-0 disabled:opacity-60"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
        </button>
      </div>

      <main className="px-4 pt-1 space-y-3">
        <div className="bg-white border-2 border-stone-300 rounded-[10px] px-4 py-4">
          <div className="text-center">
            <h1 className="text-[20px] font-bold text-gray-900 tracking-tight">
              Arefa&apos;s Kitchen
            </h1>
            <p className="text-[11px] text-gray-500 mt-0.5">Homemade Food</p>
            <p className="text-[10px] font-semibold text-orange-500 tracking-[0.08em] uppercase mt-1.5">
              Kitchen List
            </p>
          </div>

          <div className="border-t border-dashed border-gray-300 my-3.5" />

          <div className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 text-[12.5px]">
            <div className="flex justify-between gap-3">
              <span className="text-gray-500">Date</span>
              <span className="font-semibold text-gray-900 text-right">
                {formatDisplayDate(date)}
              </span>
            </div>
            <div className="flex justify-between gap-3 mt-1">
              <span className="text-gray-500">Dishes</span>
              <span className="font-semibold text-gray-900">
                {loading ? "…" : dishes.length}
              </span>
            </div>
          </div>

          <div className="border-t border-dashed border-gray-300 my-3.5" />

          {loading ? (
            <div className="space-y-2.5">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="flex justify-between gap-3">
                  <Skeleton className="h-3.5 w-36 rounded-md" />
                  <Skeleton className="h-3.5 w-10 rounded-md" />
                </div>
              ))}
            </div>
          ) : dishes.length === 0 ? (
            <div className="py-8 text-center">
              <div className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-100 text-orange-500 flex items-center justify-center mx-auto">
                <UtensilsCrossed size={20} />
              </div>
              <p className="mt-3 text-[14px] font-semibold text-stone-800">
                No dishes for this date
              </p>
              <p className="mt-1 text-[12px] text-stone-500">
                Bills from all 4 types will show here.
              </p>
            </div>
          ) : (
            <>
              <div className="flex justify-between text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">
                <span>Item</span>
                <span>Qty</span>
              </div>

              {dishes.map((dish, idx) => (
                <div key={dish.dish_name} className="mb-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[12.5px] font-semibold text-gray-900">
                      {idx + 1}. {dish.dish_name}
                    </p>
                    {!shouldGroupDish(dish) && (
                      <>
                        <span
                          aria-hidden="true"
                          className="flex-1 min-w-3 self-baseline border-b-2 border-dotted border-gray-400"
                        />
                        <p className="shrink-0 text-[12.5px] font-semibold text-gray-900 tabular-nums">
                          × {formatQty(dish.total_quantity)}
                        </p>
                      </>
                    )}
                  </div>
                  {shouldGroupDish(dish) &&
                    dish.variants.map((variant) => (
                      <div
                        key={`${dish.dish_name}-${variant.variant_name || "none"}`}
                        className="flex items-baseline gap-2 mt-0.5 pl-3"
                      >
                        <p className="text-[11.5px] text-gray-500 min-w-0 break-words">
                          {variant.variant_name || "No variant"}
                        </p>
                        <span
                          aria-hidden="true"
                          className="flex-1 min-w-3 border-b-2 border-dotted border-gray-400"
                        />
                        <p className="shrink-0 text-[12px] font-semibold text-gray-800 tabular-nums">
                          × {formatQty(variant.quantity)}
                        </p>
                      </div>
                    ))}
                </div>
              ))}

              <div className="border-t border-gray-200 mt-2 pt-2.5 flex justify-between items-baseline">
                <span className="text-[13px] font-semibold text-gray-600">
                  Total qty
                </span>
                <span className="text-[14px] font-bold text-gray-900 tabular-nums">
                  {formatQty(totalQty)}
                </span>
              </div>

              <div className="mt-2 flex justify-between items-baseline">
                <span className="text-[14px] font-bold text-gray-900">
                  Day total
                </span>
                <span className="text-[18px] font-extrabold text-orange-500 tabular-nums">
                  {formatMoney(dayTotalAmount)}
                </span>
              </div>
            </>
          )}

          <div className="border-t border-dashed border-gray-300 my-3.5" />
          <p className="text-center text-[10px] text-gray-400 leading-relaxed">
            Prep list for the kitchen
            <br />
            Homemade with care · Arefa&apos;s Kitchen
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          disabled={loading || dishes.length === 0}
          className="press-scale w-full h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 shadow-md shadow-orange-500/20 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Copy size={16} />
          )}
          Copy list
        </button>
      </main>
    </div>
  );
};

export default KitchenList;
