import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCheck,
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
  Wallet,
} from "lucide-react";
import CustomerSearch from "../CustomerSearch";
import DateMultiSelectCalendar from "./DateMultiSelectCalendar";
import DishNameSuggest from "./DishNameSuggest";
import { groupDatesByMonth } from "../../utils/calendarBillCalc";

const fieldClass =
  "w-full h-10 bg-stone-50 border border-stone-200 rounded-xl text-[13.5px] font-medium text-stone-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const QtyStepper = ({ value, onChange }) => {
  const valRef = useRef(value);
  const holdTimeoutRef = useRef(null);
  const holdIntervalRef = useRef(null);
  valRef.current = value;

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

  const step = (delta) => {
    const next = Math.max(1, (Number(valRef.current) || 1) + delta);
    if (next === Number(valRef.current)) return;
    onChange(next);
  };

  const startHold = (delta) => (e) => {
    e.preventDefault();
    stopHold();
    step(delta);

    let ticks = 0;
    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        ticks += 1;
        step(delta);
        if (ticks === 10) {
          clearInterval(holdIntervalRef.current);
          holdIntervalRef.current = setInterval(() => step(delta), 50);
        }
      }, 110);
    }, 350);
  };

  return (
    <div className="flex items-center bg-stone-50 border border-stone-200 rounded-xl h-10 select-none">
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
        inputMode="decimal"
        min="1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-8 text-center bg-transparent outline-none text-[13.5px] font-bold text-stone-900 tabular-nums"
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
  );
};

const CreateCalendarBillView = ({
  customer,
  onCustomerChange,
  discount,
  onDiscountChange,
  dishes,
  activeDishIndex = 0,
  onActivateDish,
  onAddDish,
  onUpdateDish,
  onRemoveDish,
  calc,
  showDates,
  onShowDatesChange,
  isNewCustomerCandidate,
  saveNewCustomer,
  setSaveNewCustomer,
  addingCustomer,
  onAddCustomerNow,
  pendingCredit,
  creditLoading,
  clearingCredit,
  onApplyCreditDiscount,
  onClearPendingCredit,
  submitting,
  onPreview,
}) => {
  const [customerCollapsed, setCustomerCollapsed] = useState(false);

  return (
    <div className="px-4 pt-3.5 pb-36 space-y-3.5">
      {/* Collapsible Customer Card */}
      <section className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] overflow-hidden">
        <button
          type="button"
          onClick={() => setCustomerCollapsed((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-stone-50/80 border-b border-stone-100 text-left"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
              <User size={13} className="text-orange-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-stone-800 truncate">
                {customerCollapsed
                  ? (customer.customer_name || "").trim() || "Customer"
                  : "Customer Details"}
              </p>
              {customerCollapsed && (customer.customer_mobile || "").trim() && (
                <p className="text-[11px] text-stone-500 truncate">
                  {customer.customer_mobile.trim()}
                </p>
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 shrink-0">
            {customerCollapsed ? "Edit" : "Hide"}
            {customerCollapsed ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronUp size={14} />
            )}
          </span>
        </button>

        {!customerCollapsed && (
          <div className="p-3.5 space-y-2.5">
            <CustomerSearch
              value={customer.customer_name}
              onChange={(value) =>
                onCustomerChange({
                  customer_name: value,
                  customer_id: null,
                })
              }
              onSelect={(selected) =>
                onCustomerChange({
                  customer_name: selected.name,
                  customer_id: selected.customer_id,
                  customer_mobile: selected.mobile || "",
                })
              }
            />

            {creditLoading && (
              <div className="flex items-center gap-2 px-1 text-[11.5px] text-stone-500 font-medium">
                <Loader2 size={12} className="animate-spin text-orange-500" />
                Checking open credit…
              </div>
            )}

            {pendingCredit?.count > 0 && (
              <div className="animate-credit-alert rounded-xl border-2 p-2.5 space-y-2">
                <div className="flex items-start gap-2">
                  <div className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center shrink-0">
                    <Wallet size={15} strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-orange-800">
                      Open credit
                    </p>
                    <p className="text-[14.5px] font-extrabold text-stone-900 leading-tight mt-0.5 tabular-nums">
                      ₹{Number(pendingCredit.total).toFixed(2)}
                      <span className="ml-1.5 text-[11px] font-semibold text-orange-800/80">
                        ({pendingCredit.count}{" "}
                        {pendingCredit.count === 1 ? "entry" : "entries"})
                      </span>
                    </p>
                    <p className="text-[11px] text-orange-900/75 mt-0.5 leading-snug">
                      Apply as discount on this bill, then mark credit cleared.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onApplyCreditDiscount}
                    className="press-scale flex-1 h-9 rounded-xl text-[12px] font-semibold text-white bg-orange-600 active:bg-orange-700"
                  >
                    Apply as discount
                  </button>
                  <button
                    type="button"
                    disabled={clearingCredit}
                    onClick={onClearPendingCredit}
                    className="press-scale flex-1 h-9 rounded-xl text-[12px] font-semibold text-orange-800 bg-white border border-orange-300 flex items-center justify-center gap-1 active:bg-orange-50 disabled:opacity-60"
                  >
                    {clearingCredit ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        Clearing…
                      </>
                    ) : (
                      <>
                        <CheckCheck size={14} />
                        Mark clear
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="relative">
              <Phone
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
              />
              <input
                type="tel"
                inputMode="numeric"
                value={customer.customer_mobile}
                onChange={(e) =>
                  onCustomerChange({ customer_mobile: e.target.value })
                }
                placeholder="Mobile (optional)"
                className={`${fieldClass} pl-9 pr-3`}
              />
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
          </div>
        )}
      </section>

      {/* Dishes Section */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5">
            <UtensilsCrossed size={14} className="text-orange-600" />
            <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-stone-500">
              Dishes ({dishes.length})
            </h2>
          </div>

          {dishes.length > 0 && (
            <span className="text-[12px] font-bold text-stone-700 tabular-nums">
              Subtotal: {money(calc.dishesSubtotal)}
            </span>
          )}
        </div>

        {dishes.length === 0 ? (
          <button
            type="button"
            onClick={onAddDish}
            className="press-scale w-full bg-white border-2 border-dashed border-orange-300 rounded-2xl py-7 px-4 text-center flex flex-col items-center justify-center gap-2 active:bg-orange-50/60"
          >
            <span className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
              <Plus size={22} strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-[14.5px] font-bold text-stone-900">
                Add First Dish
              </p>
              <p className="text-[12px] text-stone-500 mt-0.5">
                Then tap its served dates on the calendar
              </p>
            </div>
          </button>
        ) : (
          <div className="space-y-2.5">
            {dishes.map((dish, dishIndex) => {
              const summary = calc.dishSummaries[dishIndex] || {
                dayCount: 0,
                dayAmount: 0,
                dishTotal: 0,
                dates: [],
              };
              const isExpanded = activeDishIndex === dishIndex;

              return (
                <div
                  key={dish.localId}
                  className={`bg-white rounded-2xl border overflow-hidden transition-all ${
                    isExpanded
                      ? "border-orange-300 shadow-[0_0_0_3px_rgba(249,115,22,0.1)]"
                      : "border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.03)]"
                  }`}
                >
                  <div
                    onClick={() =>
                      onActivateDish?.(isExpanded ? -1 : dishIndex)
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ")
                        onActivateDish?.(isExpanded ? -1 : dishIndex);
                    }}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-stone-50/80 border-b border-stone-100 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className={`shrink-0 w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center tabular-nums ${
                          isExpanded
                            ? "bg-orange-500 text-white"
                            : "bg-stone-200/80 text-stone-700"
                        }`}
                      >
                        {dishIndex + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-stone-900 truncate">
                          {dish.dish_name?.trim() || `Dish ${dishIndex + 1}`}
                        </p>
                        {!isExpanded && (
                          <p className="text-[11px] text-stone-500 truncate tabular-nums">
                            {summary.dayCount}d × {money(summary.dayAmount)}/d
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[13.5px] font-bold text-orange-600 tabular-nums">
                        {money(summary.dishTotal)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveDish(dishIndex);
                        }}
                        aria-label="Remove dish"
                        className="press-scale w-8 h-8 rounded-lg bg-white border border-stone-200 text-stone-400 active:text-red-500 active:border-red-200 flex items-center justify-center"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-3 space-y-2.5">
                      <DishNameSuggest
                        value={dish.dish_name}
                        onChange={(dish_name) =>
                          onUpdateDish(dishIndex, { dish_name })
                        }
                        className={`${fieldClass} px-3 font-semibold`}
                      />

                      <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
                        <label className="block">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                            Qty / Day
                          </span>
                          <div className="mt-1">
                            <QtyStepper
                              value={dish.quantity}
                              onChange={(quantity) =>
                                onUpdateDish(dishIndex, { quantity })
                              }
                            />
                          </div>
                        </label>

                        <label className="block min-w-0">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                            Price / Day
                          </span>
                          <div className="relative mt-1">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px]">
                              ₹
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              value={dish.rate_per_day}
                              onChange={(e) =>
                                onUpdateDish(dishIndex, {
                                  rate_per_day: e.target.value,
                                })
                              }
                              placeholder="0"
                              className={`${fieldClass} pl-6 pr-2 tabular-nums`}
                            />
                          </div>
                        </label>

                        <label className="block min-w-0">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                            Del / Day
                          </span>
                          <div className="relative mt-1">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px]">
                              ₹
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              value={dish.delivery_charge_per_day}
                              onChange={(e) =>
                                onUpdateDish(dishIndex, {
                                  delivery_charge_per_day: e.target.value,
                                })
                              }
                              placeholder="0"
                              className={`${fieldClass} pl-6 pr-2 tabular-nums`}
                            />
                          </div>
                        </label>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-1.5 px-0.5">
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-stone-400 uppercase tracking-wider">
                            <CalendarDays
                              size={12}
                              className="text-orange-500"
                            />
                            Select Dates
                          </span>
                          <span className="text-[11px] font-bold text-orange-600 tabular-nums">
                            {summary.dayCount} selected
                          </span>
                        </div>
                        <DateMultiSelectCalendar
                          selectedDates={dish.dates}
                          overlapDates={calc.overlappingDates}
                          onChange={(dates) =>
                            onUpdateDish(dishIndex, { dates })
                          }
                        />
                      </div>

                      {summary.dates.length > 0 ? (
                        <div className="space-y-1.5">
                          {groupDatesByMonth(summary.dates).map((group) => (
                            <div key={group.key}>
                              <p className="text-[10px] font-bold text-orange-700 px-0.5 mb-1">
                                {group.label}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {group.days.map((day) => {
                                  const ymd = `${group.key}-${String(day).padStart(2, "0")}`;
                                  const overlap =
                                    calc.overlappingDates.has(ymd);
                                  return (
                                    <span
                                      key={ymd}
                                      className={`min-w-[1.5rem] text-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md border tabular-nums ${
                                        overlap
                                          ? "bg-amber-50 text-amber-800 border-amber-200"
                                          : "bg-orange-50 text-orange-700 border-orange-100"
                                      }`}
                                    >
                                      {day}
                                      {overlap ? " ★" : ""}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      <div className="rounded-xl bg-stone-50 border border-stone-200/70 px-3 py-2 flex items-center justify-between text-[12px] tabular-nums">
                        <span className="text-stone-500">
                          {money(summary.dayAmount)}/d × {summary.dayCount}d
                        </span>
                        <span className="font-bold text-orange-600 text-[13.5px]">
                          {money(summary.dishTotal)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={onAddDish}
              className="press-scale w-full h-11 rounded-2xl border border-dashed border-orange-300 bg-orange-50/70 text-[13.5px] font-bold text-orange-600 flex items-center justify-center gap-1.5 active:bg-orange-100/70"
            >
              <Plus size={16} strokeWidth={2.6} />
              Add Another Dish
            </button>
          </div>
        )}
      </section>

      {/* Discount & Bill Summary Card */}
      {dishes.length > 0 ? (
        <section className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] p-3.5 space-y-3">
          <div className="flex items-center gap-1.5">
            <Sparkles size={13} className="text-orange-500" />
            <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-stone-500">
              Options &amp; Summary
            </span>
          </div>

          {calc.overlappingDates.size > 0 ? (
            <p className="text-[11.5px] font-semibold text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-2.5 py-2">
              {calc.overlappingDates.size} date
              {calc.overlappingDates.size === 1 ? "" : "s"} overlap across
              dishes (highlighted amber)
            </p>
          ) : null}

          <label className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-stone-50 px-3 py-2.5 cursor-pointer">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-stone-800">
                Show dates on bill
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Turn off to hide individual served dates
              </p>
            </div>
            <input
              type="checkbox"
              checked={showDates}
              onChange={(e) => onShowDatesChange(e.target.checked)}
              className="accent-orange-500 w-4 h-4 shrink-0"
            />
          </label>

          <label className="block">
            <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
              Discount (optional)
            </span>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600 text-xs font-semibold">
                ₹
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                placeholder="0"
                value={discount || ""}
                onChange={(e) => onDiscountChange(e.target.value)}
                className={`${fieldClass} pl-7 pr-3 tabular-nums`}
              />
            </div>
          </label>

          <div className="pt-2.5 border-t border-dashed border-stone-200 space-y-1 text-[12.5px] tabular-nums">
            <div className="flex justify-between text-stone-500">
              <span>
                {calc.dishCount} {calc.dishCount === 1 ? "dish" : "dishes"} ·{" "}
                {calc.totalDays} dish-days
              </span>
              <span className="font-semibold text-stone-800">
                {money(calc.dishesSubtotal)}
              </span>
            </div>
            {Number(calc.discount) > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Discount</span>
                <span>-{money(calc.discount)}</span>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* Sleek Dark Floating Checkout Bar */}
      <div className="fixed bottom-16 left-0 right-0 z-40 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-2.5 pointer-events-auto">
          <div className="bg-stone-900 rounded-2xl shadow-[0_10px_28px_-6px_rgba(28,25,23,0.45)] px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider tabular-nums">
                {calc.totalDays}d · Total
              </p>
              <p className="text-[1.35rem] font-extrabold text-white leading-tight truncate tabular-nums">
                {money(calc.grandTotal)}
              </p>
            </div>

            <button
              type="button"
              disabled={submitting || dishes.length === 0}
              onClick={onPreview}
              className={`press-scale shrink-0 h-11 rounded-xl px-5 text-[14px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                dishes.length > 0 && !submitting
                  ? "bg-orange-500 text-white active:bg-orange-600 shadow-[0_4px_14px_rgba(249,115,22,0.45)]"
                  : "bg-stone-700 text-stone-400 cursor-not-allowed"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving…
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

export default CreateCalendarBillView;
