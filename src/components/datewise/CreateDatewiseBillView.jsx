import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Loader2,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";
import CustomerSearch from "../CustomerSearch";
import DateInput from "../DateInput";
import DatewiseItemFields from "./DatewiseItemFields";
import { formatShortDate } from "../../utils/formatDate";

const fieldClass =
  "w-full h-10 bg-stone-50 border border-stone-200 rounded-xl text-[13.5px] font-medium text-stone-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const CreateDatewiseBillView = ({
  customer,
  onCustomerChange,
  days,
  activeDayIndex = 0,
  onActivateDay,
  onAddDay,
  onUpdateDay,
  onRemoveDay,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  calc,
  isNewCustomerCandidate,
  saveNewCustomer,
  setSaveNewCustomer,
  addingCustomer,
  onAddCustomerNow,
  submitting,
  onPreview,
  isEditing = false,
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
                  ? customer.customer_name.trim() || "Customer"
                  : "Customer Details"}
              </p>
              {customerCollapsed && customer.customer_mobile.trim() && (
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

      {/* Dates Workspace */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5">
            <CalendarDays size={14} className="text-orange-600" />
            <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-stone-500">
              Dates ({days.length})
            </h2>
          </div>

          {days.length > 0 && (
            <span className="text-[12px] font-bold text-stone-700 tabular-nums">
              Subtotal: {money(calc.daysSubtotal)}
            </span>
          )}
        </div>

        {days.length === 0 ? (
          <button
            type="button"
            onClick={onAddDay}
            className="press-scale w-full bg-white border-2 border-dashed border-orange-300 rounded-2xl py-7 px-4 text-center flex flex-col items-center justify-center gap-2 active:bg-orange-50/60"
          >
            <span className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
              <CalendarPlus size={22} />
            </span>
            <div>
              <p className="text-[14.5px] font-bold text-stone-900">
                Add First Date
              </p>
              <p className="text-[12px] text-stone-500 mt-0.5">
                Start a new day on this bill
              </p>
            </div>
          </button>
        ) : (
          <div className="space-y-2.5">
            {days.map((day, dayIndex) => {
              const dayCalc = calc.daySummaries[dayIndex] || {
                itemsTotal: 0,
                dayTotal: 0,
              };
              const isExpanded = activeDayIndex === dayIndex;
              const dateTitle = day.bill_date
                ? formatShortDate(day.bill_date)
                : `Date ${dayIndex + 1}`;
              const itemCount = (day.items || []).length;

              return (
                <div
                  key={day.localId}
                  className={`bg-white rounded-2xl border overflow-hidden transition-all ${
                    isExpanded
                      ? "border-orange-300 shadow-[0_0_0_3px_rgba(249,115,22,0.1)]"
                      : "border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.03)]"
                  }`}
                >
                  <div
                    onClick={() =>
                      onActivateDay?.(isExpanded ? -1 : dayIndex)
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ")
                        onActivateDay?.(isExpanded ? -1 : dayIndex);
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
                        {dayIndex + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-stone-900 truncate">
                          {dateTitle}
                        </p>
                        {!isExpanded && (
                          <p className="text-[11px] text-stone-500 truncate tabular-nums">
                            {itemCount} {itemCount === 1 ? "item" : "items"}
                            {day.note?.trim() ? ` · ${day.note.trim()}` : ""}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[13.5px] font-bold text-orange-600 tabular-nums">
                        {money(dayCalc.dayTotal)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveDay(dayIndex);
                        }}
                        aria-label="Delete date"
                        className="press-scale w-8 h-8 rounded-lg bg-white border border-stone-200 text-stone-400 active:text-red-500 active:border-red-200 flex items-center justify-center"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-3 space-y-2.5">
                      <div className="grid grid-cols-[1.2fr_0.9fr] gap-2">
                        <label className="block min-w-0">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                            Date
                          </span>
                          <DateInput
                            value={day.bill_date}
                            onChange={(value) =>
                              onUpdateDay(dayIndex, { bill_date: value })
                            }
                            placeholder="Select date"
                            className="mt-1"
                          />
                        </label>

                        <label className="block min-w-0">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                            Delivery
                          </span>
                          <div className="relative mt-1">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px]">
                              ₹
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              value={day.delivery_charge}
                              onChange={(e) =>
                                onUpdateDay(dayIndex, {
                                  delivery_charge: e.target.value,
                                })
                              }
                              placeholder="0"
                              className="w-full h-9 bg-stone-50 border border-stone-200 rounded-xl pl-6 pr-2 text-[13px] font-medium text-stone-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 tabular-nums"
                            />
                          </div>
                        </label>
                      </div>

                      <input
                        value={day.note}
                        onChange={(e) =>
                          onUpdateDay(dayIndex, { note: e.target.value })
                        }
                        placeholder="Day note (optional, e.g. Lunch / Dinner)"
                        className={`${fieldClass} px-3`}
                      />

                      <div className="pt-1 space-y-2">
                        <p className="text-[10.5px] font-bold text-stone-400 uppercase tracking-wider px-0.5">
                          Dishes on {dateTitle}
                        </p>

                        {(day.items || []).length === 0 ? (
                          <p className="text-[12px] text-stone-400 text-center py-2">
                            No items yet
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {day.items.map((item, itemIndex) => (
                              <DatewiseItemFields
                                key={item.localId}
                                item={item}
                                onChange={(patch) =>
                                  onUpdateItem(dayIndex, itemIndex, patch)
                                }
                                onRemove={() =>
                                  onRemoveItem(dayIndex, itemIndex)
                                }
                              />
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onAddItem(dayIndex)}
                          className="press-scale w-full h-10 rounded-xl border border-dashed border-sky-300 bg-sky-50/70 text-sky-700 text-[12.5px] font-bold flex items-center justify-center gap-1.5 active:bg-sky-100"
                        >
                          <Plus size={15} strokeWidth={2.5} />
                          Add Dish to {dateTitle}
                        </button>
                      </div>

                      <div className="flex justify-between text-[12.5px] pt-2 border-t border-dashed border-stone-200 tabular-nums">
                        <span className="text-stone-500">
                          Items {money(dayCalc.itemsTotal)}
                          {Number(day.delivery_charge) > 0
                            ? ` + Delivery ${money(day.delivery_charge)}`
                            : ""}
                        </span>
                        <span className="font-bold text-stone-900">
                          {money(dayCalc.dayTotal)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={onAddDay}
              className="press-scale w-full h-11 rounded-2xl border border-dashed border-orange-300 bg-orange-50/70 text-[13.5px] text-orange-600 font-bold flex items-center justify-center gap-1.5 active:bg-orange-100/70"
            >
              <CalendarPlus size={16} strokeWidth={2.5} />
              Add Another Date
            </button>
          </div>
        )}
      </section>

      {/* Discount & Summary Card */}
      <section className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] p-3.5 space-y-3">
        <div className="flex items-center gap-1.5">
          <Sparkles size={13} className="text-orange-500" />
          <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-stone-500">
            Discount &amp; Summary
          </span>
        </div>

        <label className="block">
          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
            Bill Discount (optional)
          </span>
          <div className="relative mt-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600 text-xs font-semibold">
              ₹
            </span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              value={customer.discount}
              onChange={(e) => onCustomerChange({ discount: e.target.value })}
              placeholder="0"
              className={`${fieldClass} pl-7 pr-3 tabular-nums`}
            />
          </div>
        </label>

        <div className="pt-2.5 border-t border-dashed border-stone-200 space-y-1 text-[12.5px] tabular-nums">
          <div className="flex justify-between text-stone-500">
            <span>Dates subtotal ({days.length}d)</span>
            <span className="font-semibold text-stone-800">
              {money(calc.daysSubtotal)}
            </span>
          </div>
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
                {days.length} {days.length === 1 ? "date" : "dates"} · Total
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
                  {isEditing ? "Updating…" : "Creating…"}
                </>
              ) : (
                <>
                  {isEditing ? "Update Bill" : "Preview Bill"}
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

export default CreateDatewiseBillView;
