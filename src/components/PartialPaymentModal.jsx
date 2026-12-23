import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";

const PartialPaymentModal = ({
  open,
  customerName = "",
  billTotal = 0,
  alreadyPaid = 0,
  submitting = false,
  onClose,
  onConfirm,
}) => {
  const [amount, setAmount] = useState("");

  const total = Number(billTotal) || 0;
  const paid = Number(alreadyPaid) || 0;
  const remaining = Math.max(0, Number((total - paid).toFixed(2)));
  const entered = Number(amount) || 0;
  const afterPayRemaining = Math.max(
    0,
    Number((remaining - entered).toFixed(2))
  );
  const willFullyPay = entered >= remaining && remaining > 0;

  useEffect(() => {
    if (!open) return;
    setAmount("");
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!(entered > 0) || submitting) return;
    onConfirm?.({ amount: entered });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[11000] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md overflow-hidden animate-slide-up"
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-stone-100">
          <div>
            <h2 className="text-[16px] font-bold text-stone-900">
              Partial Payment
            </h2>
            <p className="text-[12px] text-stone-500 mt-0.5">
              Record amount received so far
              {customerName ? ` · ${customerName}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="press-scale w-9 h-9 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 bg-stone-50 border border-stone-200/70 rounded-xl p-2.5 text-center">
            <div>
              <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                Bill Total
              </p>
              <p className="text-[13.5px] font-bold text-stone-900 tabular-nums mt-0.5">
                ₹{total.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                Paid
              </p>
              <p className="text-[13.5px] font-bold text-emerald-600 tabular-nums mt-0.5">
                ₹{paid.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                Balance
              </p>
              <p className="text-[13.5px] font-bold text-orange-600 tabular-nums mt-0.5">
                ₹{remaining.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <label className="block">
            <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
              Amount received now *
            </span>
            <input
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`e.g. ${Math.max(1, Math.floor(remaining * 0.8))}`}
              className="mt-1 w-full h-11 px-3 bg-stone-50 border border-stone-200 rounded-xl text-[14px] font-semibold tabular-nums outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </label>

          {entered > 0 && (
            <div
              className={`rounded-xl px-3 py-2 text-[12px] font-medium border ${
                willFullyPay
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-blue-50 border-blue-200 text-blue-800"
              }`}
            >
              {willFullyPay ? (
                <>This covers the full balance — bill will be marked Paid.</>
              ) : (
                <>
                  New remaining balance:{" "}
                  <span className="font-bold tabular-nums">
                    ₹{afterPayRemaining.toLocaleString("en-IN")}
                  </span>
                </>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="press-scale h-11 rounded-xl text-[13px] font-semibold text-stone-700 bg-stone-50 border border-stone-200 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !(entered > 0)}
              className="press-scale h-11 rounded-xl text-[13px] font-semibold text-white bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md shadow-blue-600/25 flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving…
                </>
              ) : willFullyPay ? (
                "Mark Fully Paid"
              ) : (
                "Save Partial Pay"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default PartialPaymentModal;
