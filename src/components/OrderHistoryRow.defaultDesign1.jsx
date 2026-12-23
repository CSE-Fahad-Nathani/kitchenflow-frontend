import { Check, Loader2, Wallet } from "lucide-react";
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
    <div className="bg-white rounded-xl border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] px-3 py-2.5 flex items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        className="press-scale flex-1 min-w-0 text-left active:opacity-70"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-[13.5px] text-gray-900 truncate leading-tight">
              {order.customer_name?.trim() || `Order #${order.order_number}`}
            </h3>
            <p className="text-[11.5px] text-gray-500 mt-0.5 truncate">
              #{order.order_number}
              <span className="text-gray-300 mx-1">·</span>
              {time}
            </p>
          </div>

          <div className="text-right shrink-0 pl-1">
            <p className="font-bold text-[13.5px] text-orange-500 leading-tight whitespace-nowrap">
              ₹{Number(order.total_amount).toLocaleString("en-IN")}
            </p>
            <p
              className={`text-[11px] font-semibold mt-0.5 leading-tight ${
                order.is_paid
                  ? "text-green-600"
                  : isPartial
                  ? "text-blue-600"
                  : "text-red-600"
              }`}
            >
              {order.is_paid
                ? "Paid"
                : isPartial
                ? `Partial · ₹${remaining.toLocaleString("en-IN")} left`
                : "Unpaid"}
            </p>
          </div>
        </div>
      </button>

      {!order.is_paid && (
        <div className="flex flex-col gap-1 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                onMarkPaid?.(order.order_id);
              }}
              aria-label="Mark paid"
              title="Mark Paid"
              className="press-scale h-7 px-2 rounded-lg font-semibold text-[10.5px] text-green-700 bg-green-50 border border-green-200 flex items-center justify-center gap-0.5 active:bg-green-100 disabled:opacity-60 whitespace-nowrap"
            >
              {markingPaid ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <>
                  <Check size={11} strokeWidth={2.5} />
                  Paid
                </>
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
              className="press-scale h-7 px-2 rounded-lg font-semibold text-[10.5px] text-blue-700 bg-blue-50 border border-blue-200 flex items-center justify-center gap-0.5 active:bg-blue-100 disabled:opacity-60 whitespace-nowrap"
            >
              {payingPartial ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                "Partial"
              )}
            </button>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              onPaidExtra?.(order);
            }}
            aria-label="Paid extra"
            title="Paid Extra"
            className="press-scale h-7 px-2 rounded-lg font-semibold text-[10.5px] text-amber-800 bg-amber-50 border border-amber-200 flex items-center justify-center gap-0.5 active:bg-amber-100 disabled:opacity-60 whitespace-nowrap"
          >
            {payingExtra ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              <>
                <Wallet size={11} strokeWidth={2.5} />
                Credit
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default OrderHistoryRow;
