import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Copy,
  RefreshCw,
  UtensilsCrossed,
} from "lucide-react";
import { formatDisplayDate } from "../../utils/formatDate";

const SAMPLE_DATE = "2026-12-26";

const SAMPLE_DISHES = [
  {
    dish_name: "Chicken Biryani",
    total_quantity: 6,
    variants: [
      { variant_name: "1 kg", quantity: 2 },
      { variant_name: "1/2 kg", quantity: 3 },
      { variant_name: "1 plate", quantity: 1 },
    ],
  },
  {
    dish_name: "Tiffin",
    total_quantity: 3,
    variants: [{ variant_name: "", quantity: 3 }],
  },
  {
    dish_name: "Roti",
    total_quantity: 30,
    variants: [{ variant_name: "", quantity: 30 }],
  },
  {
    dish_name: "Shami Kabab",
    total_quantity: 30,
    variants: [
      { variant_name: "Small", quantity: 20 },
      { variant_name: "Regular", quantity: 10 },
    ],
  },
  {
    dish_name: "Ch. Fried Rice",
    total_quantity: 6,
    variants: [{ variant_name: "1 plate", quantity: 6 }],
  },
];

const formatQty = (value) => {
  const qty = Number(value || 0);
  if (!Number.isFinite(qty)) return "0";
  return Number.isInteger(qty)
    ? String(qty)
    : qty.toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

const shouldGroupDish = (dish) => {
  const variants = dish?.variants || [];
  if (variants.length > 1) return true;
  return Boolean(variants[0]?.variant_name);
};

const totalQty = SAMPLE_DISHES.reduce(
  (sum, dish) => sum + Number(dish.total_quantity || 0),
  0
);

const Phone = ({ children, className = "" }) => (
  <div
    className={`rounded-[1.4rem] overflow-hidden border border-stone-200 shadow-[0_8px_24px_rgba(28,25,23,0.08)] ${className}`}
  >
    {children}
  </div>
);

const FakeDate = ({ className = "" }) => (
  <div
    className={`h-9 rounded-xl border border-stone-200 bg-stone-50 px-3 flex items-center gap-2 text-[13px] font-medium text-stone-800 ${className}`}
  >
    <CalendarDays size={14} className="text-stone-400" />
    {formatDisplayDate(SAMPLE_DATE)}
  </div>
);

/* 1. Current */
const Design1 = () => (
  <Phone className="bg-[#FAF8F5]">
    <header className="px-4 pt-3 pb-4 bg-orange-500">
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/20 text-white flex items-center justify-center">
          <ArrowLeft size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-orange-100 text-[10px] font-semibold tracking-[0.12em] uppercase">
            Prep for {formatDisplayDate(SAMPLE_DATE)}
          </p>
          <h3 className="text-[1.2rem] font-bold text-white leading-tight mt-0.5">
            Kitchen List
          </h3>
          <p className="text-orange-100/90 text-[12px] mt-0.5">
            {SAMPLE_DISHES.length} dishes · {formatQty(totalQty)} total
          </p>
        </div>
        <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/20 text-white flex items-center justify-center">
          <RefreshCw size={16} />
        </div>
      </div>
    </header>
    <div className="px-3.5 pt-3 pb-4 space-y-2.5">
      <section className="bg-white rounded-2xl border border-stone-200/80 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-stone-400 mb-2">
          Date
        </p>
        <FakeDate />
      </section>
      {SAMPLE_DISHES.map((dish) => {
        const grouped = shouldGroupDish(dish);
        return (
          <article
            key={dish.dish_name}
            className="bg-white rounded-2xl border border-stone-200/80 px-3.5 py-3"
          >
            <div className="flex items-start justify-between gap-3">
              <h4 className="text-[14.5px] font-bold text-stone-900">
                {dish.dish_name}
              </h4>
              {!grouped && (
                <span className="text-[14px] font-bold text-orange-600">
                  × {formatQty(dish.total_quantity)}
                </span>
              )}
            </div>
            {grouped && (
              <div className="mt-2 space-y-1.5">
                {dish.variants.map((variant) => (
                  <div
                    key={variant.variant_name || "none"}
                    className="flex items-center justify-between rounded-xl bg-stone-50 px-2.5 py-1.5"
                  >
                    <span className="text-[12.5px] font-medium text-stone-600">
                      {variant.variant_name || "No variant"}
                    </span>
                    <span className="text-[13px] font-bold text-orange-600">
                      × {formatQty(variant.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        );
      })}
      <div className="h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 2. Bill Receipt */
const Design2 = () => (
  <Phone className="bg-[#FAF8F5]">
    <div className="px-3 pt-3 pb-2 flex items-center justify-between">
      <div className="w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-600">
        <ArrowLeft size={18} />
      </div>
      <FakeDate className="flex-1 mx-2" />
      <div className="w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-600">
        <RefreshCw size={16} />
      </div>
    </div>
    <div className="px-3 pb-4">
      <div className="bg-white border-2 border-stone-300 rounded-[10px] px-4 py-4">
        <div className="text-center">
          <p className="text-[20px] font-bold text-gray-900 tracking-tight">
            Arefa&apos;s Kitchen
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">Homemade Food</p>
          <p className="text-[10px] font-semibold text-orange-500 tracking-[0.08em] uppercase mt-1.5">
            Kitchen List
          </p>
        </div>
        <div className="border-t border-dashed border-gray-300 my-3.5" />
        <div className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 text-[12.5px]">
          <div className="flex justify-between">
            <span className="text-gray-500">Date</span>
            <span className="font-semibold text-gray-900">
              {formatDisplayDate(SAMPLE_DATE)}
            </span>
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-gray-500">Dishes</span>
            <span className="font-semibold text-gray-900">
              {SAMPLE_DISHES.length}
            </span>
          </div>
        </div>
        <div className="border-t border-dashed border-gray-300 my-3.5" />
        <div className="flex justify-between text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">
          <span>Item</span>
          <span>Qty</span>
        </div>
        {SAMPLE_DISHES.map((dish, idx) => (
          <div key={dish.dish_name} className="mb-2.5">
            <div className="flex justify-between gap-3">
              <p className="text-[12.5px] font-semibold text-gray-900">
                {idx + 1}. {dish.dish_name}
              </p>
              {!shouldGroupDish(dish) && (
                <p className="text-[12.5px] font-semibold text-gray-900">
                  × {formatQty(dish.total_quantity)}
                </p>
              )}
            </div>
            {shouldGroupDish(dish) &&
              dish.variants.map((variant) => (
                <div
                  key={variant.variant_name || "none"}
                  className="flex justify-between gap-3 mt-0.5 pl-3"
                >
                  <p className="text-[11.5px] text-gray-500">
                    {variant.variant_name || "No variant"}
                  </p>
                  <p className="text-[12px] font-semibold text-gray-800">
                    × {formatQty(variant.quantity)}
                  </p>
                </div>
              ))}
          </div>
        ))}
        <div className="border-t border-gray-200 mt-2 pt-2.5 flex justify-between items-baseline">
          <span className="text-[13px] font-semibold text-gray-600">Total qty</span>
          <span className="text-[14px] font-bold text-gray-900">
            {formatQty(totalQty)}
          </span>
        </div>
        <div className="mt-2 flex justify-between items-baseline">
          <span className="text-[14px] font-bold text-gray-900">Day total</span>
          <span className="text-[18px] font-extrabold text-orange-500">
            ₹8,450
          </span>
        </div>
        <div className="border-t border-dashed border-gray-300 my-3.5" />
        <p className="text-center text-[10px] text-gray-400 leading-relaxed">
          Prep list for the kitchen
          <br />
          Homemade with care · Arefa&apos;s Kitchen
        </p>
      </div>
      <div className="mt-3 h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 3. Compact Ledger */
const Design3 = () => (
  <Phone className="bg-[#FAF8F5]">
    <header className="px-4 pt-3 pb-3 bg-white border-b border-stone-200">
      <div className="flex items-center gap-2">
        <ArrowLeft size={18} className="text-stone-700" />
        <div className="flex-1">
          <h3 className="text-[16px] font-bold text-stone-900">Kitchen List</h3>
          <p className="text-[11px] text-stone-500">
            {formatDisplayDate(SAMPLE_DATE)}
          </p>
        </div>
        <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
          {formatQty(totalQty)}
        </span>
      </div>
    </header>
    <div className="p-3 space-y-2.5">
      <FakeDate className="bg-white" />
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden divide-y divide-stone-100">
        {SAMPLE_DISHES.map((dish) => (
          <div key={dish.dish_name} className="px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13.5px] font-semibold text-stone-900">
                {dish.dish_name}
              </p>
              <p className="text-[13px] font-bold text-stone-800 tabular-nums">
                × {formatQty(dish.total_quantity)}
              </p>
            </div>
            {shouldGroupDish(dish) && (
              <div className="mt-1 space-y-0.5">
                {dish.variants.map((variant) => (
                  <div
                    key={variant.variant_name || "none"}
                    className="flex justify-between text-[12px] text-stone-500"
                  >
                    <span>{variant.variant_name || "No variant"}</span>
                    <span className="tabular-nums">
                      × {formatQty(variant.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="h-10 rounded-xl border border-stone-300 bg-white text-stone-800 text-[13px] font-semibold flex items-center justify-center gap-2">
        <Copy size={15} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 4. Big Quantity Left */
const Design4 = () => (
  <Phone className="bg-[#FAF8F5]">
    <header className="px-4 pt-3 pb-3">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-white border border-stone-200 flex items-center justify-center">
          <ArrowLeft size={17} />
        </div>
        <div>
          <h3 className="text-[18px] font-bold text-stone-900 leading-tight">
            Kitchen List
          </h3>
          <p className="text-[12px] text-stone-500">
            {formatDisplayDate(SAMPLE_DATE)}
          </p>
        </div>
      </div>
    </header>
    <div className="px-3 pb-4 space-y-2">
      <FakeDate className="bg-white" />
      {SAMPLE_DISHES.map((dish) => (
        <article
          key={dish.dish_name}
          className="bg-white rounded-2xl border border-stone-200 px-3 py-2.5 flex gap-3"
        >
          <div className="w-12 shrink-0 rounded-xl bg-orange-50 border border-orange-100 flex flex-col items-center justify-center py-1.5">
            <span className="text-[16px] font-extrabold text-orange-600 leading-none tabular-nums">
              {formatQty(dish.total_quantity)}
            </span>
            <span className="text-[9px] font-semibold text-orange-400 mt-0.5">
              QTY
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-stone-900">
              {dish.dish_name}
            </p>
            {shouldGroupDish(dish) ? (
              <div className="mt-1 space-y-0.5">
                {dish.variants.map((variant) => (
                  <p
                    key={variant.variant_name || "none"}
                    className="text-[12px] text-stone-500"
                  >
                    {variant.variant_name || "No variant"} · ×{" "}
                    {formatQty(variant.quantity)}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-stone-400 mt-0.5">Ready to cook</p>
            )}
          </div>
        </article>
      ))}
      <div className="h-11 rounded-2xl bg-stone-900 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 5. Home Cream Header */
const Design5 = () => (
  <Phone className="bg-[#FAF8F5]">
    <header className="px-4 pt-3 pb-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-orange-600">
            Arefa&apos;s Kitchen
          </p>
          <h3 className="text-[1.25rem] font-bold text-stone-900 leading-tight">
            Kitchen List
          </h3>
        </div>
        <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-stone-600">
          <RefreshCw size={16} />
        </div>
      </div>
    </header>
    <div className="px-3 pb-4 space-y-2.5">
      <div className="bg-white rounded-2xl border border-stone-200 p-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] text-stone-400 font-semibold uppercase tracking-wide">
            Prep date
          </p>
          <p className="text-[14px] font-bold text-stone-900 mt-0.5">
            {formatDisplayDate(SAMPLE_DATE)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-stone-400">Total</p>
          <p className="text-[16px] font-bold text-orange-600">
            {formatQty(totalQty)}
          </p>
        </div>
      </div>
      {SAMPLE_DISHES.map((dish) => (
        <article
          key={dish.dish_name}
          className="bg-white rounded-2xl border border-stone-200/80 px-3.5 py-3"
        >
          <div className="flex justify-between gap-2">
            <p className="text-[14px] font-semibold text-stone-900">
              {dish.dish_name}
            </p>
            <p className="text-[14px] font-bold text-stone-800">
              × {formatQty(dish.total_quantity)}
            </p>
          </div>
          {shouldGroupDish(dish) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dish.variants.map((variant) => (
                <span
                  key={variant.variant_name || "none"}
                  className="text-[11.5px] font-medium text-stone-600 bg-stone-50 border border-stone-200 rounded-full px-2 py-0.5"
                >
                  {variant.variant_name || "No variant"} ×{" "}
                  {formatQty(variant.quantity)}
                </span>
              ))}
            </div>
          )}
        </article>
      ))}
      <div className="h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 6. Dark Kitchen Ticket */
const Design6 = () => (
  <Phone className="bg-stone-950">
    <header className="px-4 pt-3 pb-3 border-b border-white/10">
      <div className="flex items-center gap-2">
        <ArrowLeft size={18} className="text-white" />
        <div className="flex-1">
          <p className="text-[10px] uppercase tracking-[0.14em] text-orange-400 font-semibold">
            Kitchen ticket
          </p>
          <h3 className="text-[18px] font-bold text-white">
            {formatDisplayDate(SAMPLE_DATE)}
          </h3>
        </div>
        <UtensilsCrossed size={18} className="text-orange-400" />
      </div>
    </header>
    <div className="p-3 space-y-2">
      {SAMPLE_DISHES.map((dish) => (
        <article
          key={dish.dish_name}
          className="rounded-2xl bg-stone-900 border border-white/10 px-3.5 py-3"
        >
          <div className="flex justify-between gap-2">
            <p className="text-[14px] font-bold text-white">{dish.dish_name}</p>
            <p className="text-[16px] font-extrabold text-orange-400 tabular-nums">
              {formatQty(dish.total_quantity)}
            </p>
          </div>
          {shouldGroupDish(dish) && (
            <div className="mt-2 space-y-1">
              {dish.variants.map((variant) => (
                <div
                  key={variant.variant_name || "none"}
                  className="flex justify-between text-[12px] text-stone-400"
                >
                  <span>{variant.variant_name || "No variant"}</span>
                  <span className="text-stone-200 font-semibold">
                    × {formatQty(variant.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      ))}
      <div className="h-11 rounded-2xl bg-orange-500 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 7. Variant Pills */
const Design7 = () => (
  <Phone className="bg-[#FAF8F5]">
    <header className="px-4 pt-3 pb-3 bg-white border-b border-stone-100">
      <div className="flex items-center justify-between">
        <h3 className="text-[17px] font-bold text-stone-900">Kitchen List</h3>
        <span className="text-[12px] font-semibold text-stone-500">
          {SAMPLE_DISHES.length} dishes
        </span>
      </div>
      <div className="mt-2">
        <FakeDate />
      </div>
    </header>
    <div className="p-3 space-y-2">
      {SAMPLE_DISHES.map((dish) => (
        <article
          key={dish.dish_name}
          className="bg-white rounded-2xl border border-stone-200 px-3.5 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14.5px] font-bold text-stone-900">
              {dish.dish_name}
            </p>
            <span className="min-w-9 h-7 px-2 rounded-full bg-orange-500 text-white text-[12px] font-bold flex items-center justify-center">
              {formatQty(dish.total_quantity)}
            </span>
          </div>
          {shouldGroupDish(dish) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dish.variants.map((variant) => (
                <span
                  key={variant.variant_name || "none"}
                  className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11.5px] font-semibold text-orange-800"
                >
                  {variant.variant_name || "No variant"}
                  <span className="text-orange-600">
                    × {formatQty(variant.quantity)}
                  </span>
                </span>
              ))}
            </div>
          )}
        </article>
      ))}
      <div className="h-11 rounded-full bg-orange-500 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 8. Two-Column Tiles */
const Design8 = () => (
  <Phone className="bg-[#FAF8F5]">
    <header className="px-4 pt-3 pb-3">
      <div className="flex items-center gap-2">
        <ArrowLeft size={18} className="text-stone-700" />
        <h3 className="text-[17px] font-bold text-stone-900">Kitchen List</h3>
      </div>
      <p className="text-[12px] text-stone-500 mt-1 ml-7">
        {formatDisplayDate(SAMPLE_DATE)} · {formatQty(totalQty)} total
      </p>
    </header>
    <div className="px-3 pb-4 space-y-2.5">
      <FakeDate className="bg-white" />
      <div className="grid grid-cols-2 gap-2">
        {SAMPLE_DISHES.map((dish) => (
          <article
            key={dish.dish_name}
            className="bg-white rounded-2xl border border-stone-200 p-3 min-h-[108px] flex flex-col justify-between"
          >
            <p className="text-[12.5px] font-bold text-stone-900 leading-snug">
              {dish.dish_name}
            </p>
            {shouldGroupDish(dish) ? (
              <div className="mt-2 space-y-0.5">
                {dish.variants.map((variant) => (
                  <p
                    key={variant.variant_name || "none"}
                    className="text-[11px] text-stone-500 flex justify-between gap-1"
                  >
                    <span className="truncate">
                      {variant.variant_name || "No variant"}
                    </span>
                    <span className="font-bold text-orange-600">
                      {formatQty(variant.quantity)}
                    </span>
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-[22px] font-extrabold text-orange-600 tabular-nums mt-2">
                {formatQty(dish.total_quantity)}
              </p>
            )}
          </article>
        ))}
      </div>
      <div className="h-11 rounded-2xl bg-orange-500 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 9. Sticky Prep Bar */
const Design9 = () => (
  <Phone className="bg-white">
    <header className="px-4 pt-3 pb-3 bg-[#FAF8F5] border-b border-stone-200">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[16px] font-bold text-stone-900">Kitchen List</h3>
          <p className="text-[11px] text-stone-500">
            {formatDisplayDate(SAMPLE_DATE)}
          </p>
        </div>
        <FakeDate className="w-[168px] bg-white" />
      </div>
    </header>
    <div className="divide-y divide-stone-100">
      {SAMPLE_DISHES.map((dish, idx) => (
        <div key={dish.dish_name} className="px-4 py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13.5px] font-semibold text-stone-900">
              <span className="text-stone-400 mr-1.5 tabular-nums">
                {idx + 1}.
              </span>
              {dish.dish_name}
            </p>
            <p className="text-[13px] font-bold text-orange-600 tabular-nums">
              × {formatQty(dish.total_quantity)}
            </p>
          </div>
          {shouldGroupDish(dish) && (
            <p className="text-[11.5px] text-stone-500 mt-0.5 pl-5">
              {dish.variants
                .map(
                  (variant) =>
                    `${variant.variant_name || "No variant"} × ${formatQty(
                      variant.quantity
                    )}`
                )
                .join("  ·  ")}
            </p>
          )}
        </div>
      ))}
    </div>
    <div className="p-3 bg-[#FAF8F5] border-t border-stone-200">
      <div className="h-11 rounded-2xl bg-orange-500 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

/* 10. Soft Tinted Rows */
const Design10 = () => (
  <Phone className="bg-[#FAF8F5]">
    <header className="px-4 pt-3 pb-3">
      <div className="rounded-2xl bg-orange-50 border border-orange-100 px-3.5 py-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-orange-600 uppercase tracking-wide">
              Today&apos;s prep
            </p>
            <h3 className="text-[18px] font-bold text-stone-900 mt-0.5">
              Kitchen List
            </h3>
          </div>
          <div className="text-right">
            <p className="text-[20px] font-extrabold text-orange-600 leading-none">
              {formatQty(totalQty)}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">total qty</p>
          </div>
        </div>
        <div className="mt-2.5">
          <FakeDate className="bg-white" />
        </div>
      </div>
    </header>
    <div className="px-3 pb-4 space-y-1.5">
      {SAMPLE_DISHES.map((dish) => (
        <article
          key={dish.dish_name}
          className="rounded-2xl bg-white border border-stone-200/70 px-3.5 py-2.5"
        >
          <div className="flex justify-between gap-2">
            <p className="text-[14px] font-semibold text-stone-900">
              {dish.dish_name}
            </p>
            {!shouldGroupDish(dish) && (
              <span className="text-[12px] font-bold text-orange-700 bg-orange-50 rounded-full px-2 py-0.5">
                × {formatQty(dish.total_quantity)}
              </span>
            )}
          </div>
          {shouldGroupDish(dish) && (
            <div className="mt-1.5 space-y-1">
              {dish.variants.map((variant) => (
                <div
                  key={variant.variant_name || "none"}
                  className="flex justify-between rounded-xl bg-orange-50/70 px-2.5 py-1"
                >
                  <span className="text-[12px] text-stone-600">
                    {variant.variant_name || "No variant"}
                  </span>
                  <span className="text-[12px] font-bold text-orange-700">
                    × {formatQty(variant.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      ))}
      <div className="h-11 rounded-2xl bg-white border border-orange-200 text-orange-700 text-[13.5px] font-semibold flex items-center justify-center gap-2">
        <Copy size={16} />
        Copy list
      </div>
    </div>
  </Phone>
);

const DESIGNS = [
  { id: 1, name: "Current Orange Cards", Screen: Design1 },
  { id: 2, name: "Bill Receipt Style", Screen: Design2 },
  { id: 3, name: "Compact Ledger Sheet", Screen: Design3 },
  { id: 4, name: "Big Quantity Left", Screen: Design4 },
  { id: 5, name: "Home Cream Header", Screen: Design5 },
  { id: 6, name: "Dark Kitchen Ticket", Screen: Design6 },
  { id: 7, name: "Variant Pills", Screen: Design7 },
  { id: 8, name: "Two-Column Tiles", Screen: Design8 },
  { id: 9, name: "Sticky Prep Bar", Screen: Design9 },
  { id: 10, name: "Soft Tinted Rows", Screen: Design10 },
];

const KitchenListUI = () => {
  const navigate = useNavigate();

  const jumpTo = (id) => {
    document
      .getElementById(`kitchen-design-${id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/kitchen-list")}
            className="press-scale w-9 h-9 rounded-xl bg-white border border-stone-200/80 flex items-center justify-center text-stone-700"
          >
            <ArrowLeft size={17} />
          </button>
          <div>
            <h1 className="text-[15.5px] font-bold text-stone-900 leading-tight">
              Kitchen List UI
            </h1>
            <p className="text-[11px] text-stone-500">
              10 options · 1 is current · pick a number
            </p>
          </div>
        </div>
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto scrollbar-none">
          {DESIGNS.map((design) => (
            <button
              key={design.id}
              type="button"
              onClick={() => jumpTo(design.id)}
              className="shrink-0 h-7 px-2.5 rounded-full bg-white border border-stone-200 text-[11px] font-semibold text-stone-600"
            >
              #{design.id}
            </button>
          ))}
        </div>
      </header>

      <main className="px-3.5 py-4 space-y-6">
        {DESIGNS.map((design) => {
          const Screen = design.Screen;
          return (
            <section
              key={design.id}
              id={`kitchen-design-${design.id}`}
              className="space-y-2 scroll-mt-24"
            >
              <h2 className="text-[12.5px] font-bold text-stone-800 px-0.5">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-stone-900 text-white text-[11px] mr-1.5 tabular-nums">
                  {design.id}
                </span>
                {design.name}
              </h2>
              <Screen />
            </section>
          );
        })}
      </main>
    </div>
  );
};

export default KitchenListUI;
