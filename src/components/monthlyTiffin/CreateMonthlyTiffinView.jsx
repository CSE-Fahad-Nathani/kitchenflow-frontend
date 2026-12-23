import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Loader2,
  Minus,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  UtensilsCrossed,
} from "lucide-react";
import CustomerSearch from "../CustomerSearch";
import DateInput from "../DateInput";
import DateMultiSelectCalendar from "../calendarBill/DateMultiSelectCalendar";
import DishNameSuggest from "../calendarBill/DishNameSuggest";
import { formatShortDate } from "../../utils/formatDate";

const fieldClass =
  "w-full h-10 bg-stone-50 border border-stone-200 rounded-xl text-[13.5px] font-medium text-stone-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const DishCard = ({
  dish,
  index,
  billableDays,
  isActive,
  onActivate,
  canRemove,
  onChange,
  onRemove,
}) => {
  const dishRef = useRef(dish);
  const holdTimeoutRef = useRef(null);
  const holdIntervalRef = useRef(null);
  dishRef.current = dish;

  const stopHold = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const stepQuantity = (delta) => {
    const current = dishRef.current;
    const nextQty = Math.max(1, Number(current.quantity || 1) + delta);
    if (nextQty === Number(current.quantity)) return;
    onChange({ quantity: String(nextQty) });
  };

  const startHold = (delta) => (e) => {
    e.preventDefault();
    stopHold();
    stepQuantity(delta);

    let ticks = 0;
    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        ticks += 1;
        stepQuantity(delta);
        if (ticks === 10) {
          clearInterval(holdIntervalRef.current);
          holdIntervalRef.current = setInterval(() => {
            stepQuantity(delta);
          }, 50);
        }
      }, 110);
    }, 350);
  };

  const updateQuantity = (next) => {
    const n = Math.max(1, Number(next) || 1);
    onChange({ quantity: String(n) });
  };

  const qty = Number(dish.quantity) || 1;
  const rate = Number(dish.rate_per_day) || 0;
  const delivery = Number(dish.delivery_charge) || 0;
  const lineTotal = (qty * rate + delivery) * Math.max(0, billableDays);
  const isComplete = Boolean(dish.dish_name?.trim() && rate > 0);
  const showCompact = !isActive && isComplete;

  if (showCompact) {
    return (
      <div
        onClick={onActivate}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onActivate?.();
        }}
        className="press-scale bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.03)] px-3 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer active:border-orange-200"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="shrink-0 w-6 h-6 rounded-lg bg-stone-100 text-stone-600 text-[11px] font-bold flex items-center justify-center tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-stone-900 truncate leading-tight">
              {dish.dish_name}
              {dish.variant_name ? (
                <span className="text-stone-400 font-medium">
                  {" "}
                  · {dish.variant_name}
                </span>
              ) : null}
            </p>
            <p className="text-[11.5px] text-stone-500 mt-0.5 tabular-nums">
              {qty} × {money(rate)}/day · {billableDays}d
              {delivery > 0 ? ` + ${money(delivery)}/d del` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[14px] font-bold text-orange-600 tabular-nums">
            {money(lineTotal)}
          </span>
          {canRemove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              aria-label="Remove dish"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 active:text-red-500 active:bg-red-50"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onFocus={onActivate}
      onPointerDown={onActivate}
      className="rounded-2xl bg-white border border-orange-300 shadow-[0_0_0_3px_rgba(249,115,22,0.12)] p-3 space-y-2.5 transition-all"
    >
      <div className="flex items-center gap-2">
        <div className="shrink-0 w-6 h-6 rounded-lg bg-orange-500 text-white flex items-center justify-center">
          <span className="text-[11px] font-bold tabular-nums">
            {index + 1}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <DishNameSuggest
            value={dish.dish_name}
            onChange={(value) => onChange({ dish_name: value })}
            placeholder="Dish name"
            className={`${fieldClass} px-3 font-semibold`}
          />
        </div>

        {canRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove dish"
            className="press-scale w-10 h-10 shrink-0 rounded-xl bg-red-50/70 border border-red-100 text-red-500 flex items-center justify-center active:bg-red-100"
          >
            <Trash2 size={15} />
          </button>
        ) : null}
      </div>

      <input
        value={dish.variant_name}
        onChange={(e) => onChange({ variant_name: e.target.value })}
        placeholder="Variant (optional, e.g. Full, Half)"
        className={`${fieldClass} px-3`}
      />

      <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
        <label className="block">
          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
            Qty / Day
          </span>
          <div className="flex items-center bg-stone-50 border border-stone-200 rounded-xl h-10 mt-1 select-none">
            <button
              type="button"
              onPointerDown={startHold(-1)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onContextMenu={(e) => e.preventDefault()}
              className="press-scale w-8 h-full flex items-center justify-center text-stone-600 active:text-orange-600 touch-none"
              aria-label="Decrease quantity"
            >
              <Minus size={14} strokeWidth={2.5} />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={dish.quantity}
              onChange={(e) => updateQuantity(e.target.value)}
              className="w-8 text-center bg-transparent outline-none text-[13.5px] font-bold text-stone-900 tabular-nums"
              aria-label="Quantity per day"
            />
            <button
              type="button"
              onPointerDown={startHold(1)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onContextMenu={(e) => e.preventDefault()}
              className="press-scale w-8 h-full flex items-center justify-center text-stone-600 active:text-orange-600 touch-none"
              aria-label="Increase quantity"
            >
              <Plus size={14} strokeWidth={2.5} />
            </button>
          </div>
        </label>

        <label className="block min-w-0">
          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
            Rate / Day
          </span>
          <div className="relative mt-1">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px] font-medium">
              ₹
            </span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              value={dish.rate_per_day}
              onChange={(e) => onChange({ rate_per_day: e.target.value })}
              placeholder="130"
              className={`${fieldClass} pl-6 pr-2 tabular-nums`}
            />
          </div>
        </label>

        <label className="block min-w-0">
          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
            Del / Day
          </span>
          <div className="relative mt-1">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px] font-medium">
              ₹
            </span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              value={dish.delivery_charge}
              onChange={(e) => onChange({ delivery_charge: e.target.value })}
              placeholder="0"
              className={`${fieldClass} pl-6 pr-2 tabular-nums`}
            />
          </div>
        </label>
      </div>

      {rate > 0 && (
        <div className="pt-1.5 border-t border-stone-100 flex items-center justify-between text-[12px] tabular-nums">
          <span className="text-stone-500">
            {qty} × {money(rate)} × {billableDays}d
            {delivery > 0 ? ` + ${money(delivery * billableDays)} del` : ""}
          </span>
          <span className="font-bold text-orange-600">{money(lineTotal)}</span>
        </div>
      )}
    </div>
  );
};

const CreateMonthlyTiffinView = ({
  form,
  onFormChange,
  dishes,
  activeDishIndex = 0,
  onActivateDish,
  onAddDish,
  onUpdateDish,
  onRemoveDish,
  excludedDates,
  onExcludedDatesChange,
  calc,
  isNewCustomerCandidate,
  saveNewCustomer,
  setSaveNewCustomer,
  addingCustomer,
  onAddCustomerNow,
  submitting,
  onPreview,
}) => {
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(true);

  const periodSummary =
    form.from_date && form.to_date
      ? `${formatShortDate(form.from_date)} → ${formatShortDate(form.to_date)}`
      : "Select period";

  return (
    <div className="px-4 pt-3.5 pb-36 space-y-3.5">
      {/* Unified Collapsible Customer & Period Card */}
      <section className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] overflow-hidden">
        <button
          type="button"
          onClick={() => setDetailsCollapsed((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-stone-50/80 border-b border-stone-100 text-left"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
              <User size={13} className="text-orange-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-stone-800 truncate">
                {detailsCollapsed
                  ? form.customer_name.trim() || "Customer"
                  : "Customer & Period"}
              </p>
              {detailsCollapsed && (
                <p className="text-[11px] text-stone-500 truncate tabular-nums">
                  {periodSummary} · {calc.billableDays}d
                </p>
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 shrink-0">
            {detailsCollapsed ? "Edit" : "Hide"}
            {detailsCollapsed ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronUp size={14} />
            )}
          </span>
        </button>

        {!detailsCollapsed && (
          <div className="p-3.5 space-y-3">
            <div className="space-y-2">
              <CustomerSearch
                value={form.customer_name}
                onChange={(value) =>
                  onFormChange({
                    customer_name: value,
                    customer_id: null,
                  })
                }
                onSelect={(selected) =>
                  onFormChange({
                    customer_name: selected.name,
                    customer_id: selected.customer_id,
                    customer_mobile: selected.mobile || "",
                  })
                }
              />

              <div className="relative">
                <Phone
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  value={form.customer_mobile}
                  onChange={(e) =>
                    onFormChange({ customer_mobile: e.target.value })
                  }
                  placeholder="Mobile (optional)"
                  className={`${fieldClass} pl-9 pr-3`}
                />
              </div>
            </div>

            {isNewCustomerCandidate && (
              <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-2.5 space-y-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveNewCustomer}
                    onChange={(e) => setSaveNewCustomer(e.target.checked)}
                    className="mt-0.5 accent-orange-500"
                  />
                  <span className="text-[12px] font-medium text-stone-700 leading-snug">
                    Save as new customer when creating bill
                  </span>
                </label>

                <button
                  type="button"
                  disabled={addingCustomer}
                  onClick={onAddCustomerNow}
                  className="press-scale w-full h-9 rounded-xl text-[12px] font-semibold text-orange-700 bg-white border border-orange-200 flex items-center justify-center gap-1.5 active:bg-orange-50 disabled:opacity-60"
                >
                  {addingCustomer ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Adding…
                    </>
                  ) : (
                    <>
                      <UserPlus size={14} />
                      Add new customer now
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Side-by-Side Date Range */}
            <div className="pt-2.5 border-t border-stone-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-stone-400">
                  <CalendarDays size={12} className="text-orange-500" />
                  Billing Period
                </span>
                <span className="text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-100 px-2 py-0.5 rounded-full tabular-nums">
                  {calc.billableDays} billable{" "}
                  {calc.billableDays === 1 ? "day" : "days"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block min-w-0">
                  <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                    From
                  </span>
                  <DateInput
                    value={form.from_date}
                    onChange={(value) => onFormChange({ from_date: value })}
                    placeholder="From date"
                    className="mt-1"
                    max={form.to_date || undefined}
                  />
                </label>

                <label className="block min-w-0">
                  <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                    To
                  </span>
                  <DateInput
                    value={form.to_date}
                    onChange={(value) => onFormChange({ to_date: value })}
                    placeholder="To date"
                    className="mt-1"
                    min={form.from_date || undefined}
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Dishes Section */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5">
            <UtensilsCrossed size={14} className="text-orange-600" />
            <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-stone-500">
              Tiffin Dishes ({dishes.length})
            </h2>
          </div>

          <span className="text-[11.5px] font-semibold text-stone-500 tabular-nums">
            {calc.billableDays}d active
          </span>
        </div>

        <div className="space-y-2">
          {dishes.map((dish, index) => (
            <DishCard
              key={dish.localId}
              dish={dish}
              index={index}
              billableDays={calc.billableDays}
              isActive={activeDishIndex === index}
              onActivate={() => onActivateDish?.(index)}
              canRemove={dishes.length > 1}
              onChange={(patch) => onUpdateDish(index, patch)}
              onRemove={() => onRemoveDish(index)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onAddDish}
          className="press-scale w-full h-11 rounded-2xl border border-dashed border-orange-300 bg-orange-50/70 text-[13.5px] text-orange-600 font-bold flex items-center justify-center gap-1.5 active:bg-orange-100/70 transition-colors"
        >
          <Plus size={16} strokeWidth={2.6} />
          Add Another Dish
        </button>
      </section>

      {/* Excluded Dates — Collapsible Card */}
      <section className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] overflow-hidden">
        <button
          type="button"
          onClick={() => setCalendarOpen((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-stone-50/80 border-b border-stone-100 text-left"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
              <CalendarDays size={13} className="text-orange-600" />
            </div>
            <p className="text-[12.5px] font-bold text-stone-800">
              Skipped / Excluded Dates
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                calc.excludedDays > 0
                  ? "bg-orange-100 text-orange-700"
                  : "bg-stone-100 text-stone-500"
              }`}
            >
              {calc.excludedDays} off
            </span>
            {calendarOpen ? (
              <ChevronUp size={15} className="text-stone-400" />
            ) : (
              <ChevronDown size={15} className="text-stone-400" />
            )}
          </div>
        </button>

        {calendarOpen && (
          <div className="p-3 space-y-2">
            <p className="text-[12px] text-stone-500 px-0.5">
              Tap days they skipped (Sundays, holidays, days off).
            </p>
            <DateMultiSelectCalendar
              selectedDates={excludedDates}
              onChange={onExcludedDatesChange}
              minDate={form.from_date || undefined}
              maxDate={form.to_date || undefined}
              countLabel="excluded"
              hint="Tap dates to exclude · switch months freely"
            />
          </div>
        )}
      </section>

      {/* Discount & Bill Summary Card */}
      <section className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] p-3.5 space-y-3">
        <div className="flex items-center gap-1.5">
          <Sparkles size={13} className="text-orange-500" />
          <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-stone-500">
            Discount &amp; Summary
          </span>
        </div>

        <label className="block">
          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
            Bill Discount
          </span>
          <div className="relative mt-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600 text-xs font-semibold">
              ₹
            </span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              value={form.discount}
              onChange={(e) => onFormChange({ discount: e.target.value })}
              placeholder="0"
              className={`${fieldClass} pl-7 pr-3 tabular-nums`}
            />
          </div>
        </label>

        <div className="pt-2.5 border-t border-dashed border-stone-200 space-y-1.5 text-[12.5px] tabular-nums">
          <div className="flex justify-between text-stone-500">
            <span>Days</span>
            <span className="font-semibold text-stone-800">
              {calc.totalDays} total · {calc.excludedDays} off ·{" "}
              <span className="text-orange-600">{calc.billableDays} billable</span>
            </span>
          </div>

          {(calc.dishes || []).map((d, i) => {
            const label = d.variant_name
              ? `${d.dish_name || `Dish ${i + 1}`} (${d.variant_name})`
              : d.dish_name || `Dish ${i + 1}`;
            return (
              <div key={`sum-${i}`} className="flex justify-between gap-2 text-stone-600">
                <span className="truncate">
                  {i + 1}. {label}
                </span>
                <span className="font-semibold text-stone-900 shrink-0">
                  {money(d.subtotal + d.deliveryTotal)}
                </span>
              </div>
            );
          })}

          {calc.discount > 0 && (
            <div className="flex justify-between text-emerald-600 font-semibold">
              <span>Discount</span>
              <span>-{money(calc.discount)}</span>
            </div>
          )}
        </div>
      </section>

      {/* Sleek Dark Floating Checkout Bar */}
      <div className="fixed bottom-16 left-0 right-0 z-40 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-2.5 pointer-events-auto">
          <div className="bg-stone-900 rounded-2xl shadow-[0_10px_28px_-6px_rgba(28,25,23,0.45)] px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider tabular-nums">
                {calc.billableDays}d · Total
              </p>
              <p className="text-[1.35rem] font-extrabold text-white leading-tight truncate tabular-nums">
                {money(calc.grandTotal)}
              </p>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={onPreview}
              className="press-scale shrink-0 h-11 rounded-xl px-5 text-[14px] font-bold bg-orange-500 text-white active:bg-orange-600 shadow-[0_4px_14px_rgba(249,115,22,0.45)] flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating…
                </>
              ) : (
                <>
                  Preview Bill
                  <ArrowRight size={16} strokeWidth={2.5} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateMonthlyTiffinView;
