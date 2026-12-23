import { ChevronRight, Loader2 } from "lucide-react";
import { formatDisplayTime } from "../utils/formatDate";

const OrderHistoryRow = ({
  order,
  onClick,
  onMarkPaid,
  onPartialPay,
  onPaidExtra,
  markingPaid = false,
  payingPartial = false,
  payingExtra = false,
}) => {
  const time = formatDisplayTime(order.delivery_datetime);
  const busy = markingPaid || payingPartial || payingExtra;
  const totalAmount = Number(order.total_amount || 0);
  const paidAmount = Number(order.paid_amount || 0);
  const remaining = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
  const isPartial = !order.is_paid && paidAmount > 0 && remaining > 0;

  return (
    <div
      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
        isPartial
          ? "bg-blue-50/60 border-blue-200"
          : "bg-white border-stone-200/80"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="press-scale min-w-0 flex-1 text-left active:opacity-75"
      >
        <div className="flex items-baseline gap-1.5">
          <p className="font-bold text-[13.5px] text-stone-900 truncate leading-tight">
            {order.customer_name?.trim() || `Order #${order.order_number}`}
          </p>
          <span className="text-[10px] text-stone-400 shrink-0 leading-tight tabular-nums">
            {time}
          </span>
        </div>

        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <span className="font-semibold text-[13px] text-stone-800 tabular-nums">
            ₹{totalAmount.toLocaleString("en-IN")}
          </span>
          {isPartial ? (
            <span className="text-[13px] font-semibold text-blue-700 tabular-nums">
              → ₹{remaining.toLocaleString("en-IN")} Due
            </span>
          ) : (
            <span
              className={`text-[10.5px] font-semibold tabular-nums ${
                order.is_paid ? "text-emerald-600" : "text-orange-600"
              }`}
            >
              · {order.is_paid ? "Paid" : "Unpaid"}
            </span>
          )}
        </div>
      </button>

      {!order.is_paid ? (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              onMarkPaid?.(order.order_id);
            }}
            aria-label="Mark paid"
            title="Mark Paid"
            className="press-scale h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-white text-emerald-700 border border-emerald-200/80 flex items-center justify-center active:bg-emerald-50 disabled:opacity-60 whitespace-nowrap"
          >
            {markingPaid ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              "Paid"
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              onPartialPay?.(order);
            }}
            aria-label="Partial payment"
            title="Partial Payment"
            className="press-scale h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-white text-blue-700 border border-blue-200/80 flex items-center justify-center active:bg-blue-50 disabled:opacity-60 whitespace-nowrap"
          >
            {payingPartial ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              "Partial"
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              onPaidExtra?.(order);
            }}
            aria-label="Paid extra"
            title="Paid Extra"
            className="press-scale h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-white text-amber-800 border border-amber-200/80 flex items-center justify-center active:bg-amber-50 disabled:opacity-60 whitespace-nowrap"
          >
            {payingExtra ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              "Credit"
            )}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onClick}
          aria-label="View order"
          className="text-stone-300 shrink-0 pl-1"
        >
          <ChevronRight size={15} />
        </button>
      )}
    </div>
  );
};

export default OrderHistoryRow;
