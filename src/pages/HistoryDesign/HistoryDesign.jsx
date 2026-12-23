import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, ChevronRight, Clock, Wallet } from "lucide-react";

const SAMPLE_ORDERS = [
  {
    id: "u1",
    customer_name: "Rahul Sharma",
    order_number: 202600142,
    time: "1:30 PM",
    total_amount: 450,
    paid_amount: 0,
    is_paid: false,
  },
  {
    id: "p1",
    customer_name: "Ayesha Khan",
    order_number: 202600141,
    time: "12:30 PM",
    total_amount: 1260,
    paid_amount: 1000,
    is_paid: false,
  },
  {
    id: "d1",
    customer_name: "Suresh Mehta",
    order_number: 202600140,
    time: "11:00 AM",
    total_amount: 320,
    paid_amount: 320,
    is_paid: true,
  },
];

const getMeta = (o) => {
  const total = Number(o.total_amount || 0);
  const paid = Number(o.paid_amount || 0);
  const left = Math.max(0, total - paid);
  const isPartial = !o.is_paid && paid > 0 && left > 0;
  const status = o.is_paid ? "paid" : isPartial ? "partial" : "unpaid";
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const initial = (o.customer_name || "O").trim()[0].toUpperCase();
  return { total, paid, left, isPartial, status, pct, initial };
};

const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

/* 1. Left Accent Stripe */
const Card1 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const stripe =
    status === "paid"
      ? "bg-emerald-500"
      : status === "partial"
      ? "bg-blue-500"
      : "bg-orange-500";
  return (
    <div className="bg-white rounded-xl border border-stone-200/80 overflow-hidden flex shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      <div className={`w-1 shrink-0 ${stripe}`} />
      <div className="flex-1 p-3 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-[14px] text-stone-900 truncate">
              {order.customer_name}
            </p>
            <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
              #{order.order_number} · {order.time}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="font-bold text-[14.5px] text-stone-900 tabular-nums">
              {fmt(total)}
            </p>
            <p
              className={`text-[10.5px] font-semibold tabular-nums ${
                status === "paid"
                  ? "text-emerald-600"
                  : status === "partial"
                  ? "text-blue-600"
                  : "text-orange-600"
              }`}
            >
              {status === "paid"
                ? "Paid"
                : status === "partial"
                ? `${fmt(left)} left`
                : "Unpaid"}
            </p>
          </div>
        </div>
        {!order.is_paid && (
          <div className="flex gap-1.5 mt-2.5">
            <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              ✓ Paid
            </button>
            <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
              Partial
            </button>
            <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
              Credit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 2. Minimal Ledger (Grouped Hairline Rows) */
const Card2Group = ({ orders }) => (
  <div className="bg-white rounded-2xl border border-stone-200/80 divide-y divide-stone-100 overflow-hidden">
    {orders.map((order) => {
      const { total, left, status } = getMeta(order);
      return (
        <div key={order.id} className="px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    status === "paid"
                      ? "bg-emerald-500"
                      : status === "partial"
                      ? "bg-blue-500"
                      : "bg-orange-500"
                  }`}
                />
                <p className="font-semibold text-[13.5px] text-stone-900 truncate">
                  {order.customer_name}
                </p>
              </div>
              <p className="text-[11px] text-stone-400 pl-3.5 tabular-nums">
                #{order.order_number} · {order.time}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-bold text-[14px] text-stone-900 tabular-nums">
                {fmt(total)}
              </p>
              <p
                className={`text-[10.5px] font-medium tabular-nums ${
                  status === "paid"
                    ? "text-emerald-600"
                    : status === "partial"
                    ? "text-blue-600"
                    : "text-orange-600"
                }`}
              >
                {status === "paid"
                  ? "Paid"
                  : status === "partial"
                  ? `${fmt(left)} due`
                  : "Unpaid"}
              </p>
            </div>
          </div>
          {!order.is_paid && (
            <div className="flex items-center gap-2 mt-2 pl-3.5">
              <button className="px-2.5 h-6 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700">
                Paid
              </button>
              <button className="px-2.5 h-6 rounded-md text-[10.5px] font-semibold bg-blue-50 text-blue-700">
                Partial
              </button>
              <button className="px-2.5 h-6 rounded-md text-[10.5px] font-semibold bg-amber-50 text-amber-800">
                Credit
              </button>
            </div>
          )}
        </div>
      );
    })}
  </div>
);

/* 3. Split Ticket (Dashed Divider) */
const Card3 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  return (
    <div
      className={`bg-white rounded-2xl border overflow-hidden ${
        status === "partial" ? "border-blue-300" : "border-stone-200/80"
      }`}
    >
      <div className="flex items-stretch">
        <div className="flex-1 p-3 min-w-0">
          <p className="font-bold text-[14px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5 tabular-nums">
            #{order.order_number} · {order.time}
          </p>
          {!order.is_paid && (
            <div className="flex gap-1 mt-2">
              <button className="px-2 h-6 rounded-lg text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                Paid
              </button>
              <button className="px-2 h-6 rounded-lg text-[10.5px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                Partial
              </button>
              <button className="px-2 h-6 rounded-lg text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
                Credit
              </button>
            </div>
          )}
        </div>
        <div className="w-[96px] border-l border-dashed border-stone-200 bg-stone-50/60 p-2.5 flex flex-col items-end justify-center shrink-0">
          <p className="font-extrabold text-[15px] text-stone-900 tabular-nums">
            {fmt(total)}
          </p>
          <span
            className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
              status === "paid"
                ? "bg-emerald-100 text-emerald-700"
                : status === "partial"
                ? "bg-blue-100 text-blue-700"
                : "bg-orange-100 text-orange-700"
            }`}
          >
            {status === "paid"
              ? "Paid"
              : status === "partial"
              ? `${fmt(left)} left`
              : "Unpaid"}
          </span>
        </div>
      </div>
    </div>
  );
};

/* 4. Compact Two-Row Pill Footer */
const Card4 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-[14px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-400 tabular-nums">
            #{order.order_number} · {order.time}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-bold text-[15px] text-stone-900 tabular-nums leading-none">
            {fmt(total)}
          </p>
          <p
            className={`text-[10.5px] font-semibold mt-1 tabular-nums ${
              status === "paid"
                ? "text-emerald-600"
                : status === "partial"
                ? "text-blue-600"
                : "text-orange-600"
            }`}
          >
            {status === "paid"
              ? "Paid"
              : status === "partial"
              ? `Partial · ${fmt(left)} left`
              : "Unpaid"}
          </p>
        </div>
      </div>
      {!order.is_paid && (
        <div className="bg-stone-50 border-t border-stone-100 px-2.5 py-1.5 flex items-center justify-end gap-1.5">
          <button className="px-2.5 h-7 rounded-full text-[11px] font-semibold bg-white border border-stone-200 text-amber-800">
            Credit
          </button>
          <button className="px-2.5 h-7 rounded-full text-[11px] font-semibold bg-white border border-blue-200 text-blue-700">
            Partial
          </button>
          <button className="px-3 h-7 rounded-full text-[11px] font-semibold bg-emerald-600 text-white">
            ✓ Paid
          </button>
        </div>
      )}
    </div>
  );
};

/* 5. Soft Tinted Status Surface */
const Card5 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const surface =
    status === "paid"
      ? "bg-white border-stone-200/70"
      : status === "partial"
      ? "bg-blue-50/55 border-blue-200"
      : "bg-orange-50/45 border-orange-200/80";
  return (
    <div className={`rounded-2xl border p-3 ${surface}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-[14px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums">
            #{order.order_number} · {order.time}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-extrabold text-[15px] text-stone-900 tabular-nums">
            {fmt(total)}
          </p>
          <p
            className={`text-[10.5px] font-bold tabular-nums ${
              status === "paid"
                ? "text-emerald-600"
                : status === "partial"
                ? "text-blue-700"
                : "text-orange-600"
            }`}
          >
            {status === "paid"
              ? "Paid"
              : status === "partial"
              ? `${fmt(left)} due`
              : "Unpaid"}
          </p>
        </div>
      </div>
      {!order.is_paid && (
        <div className="grid grid-cols-3 gap-1.5 mt-2.5">
          <button className="h-7 rounded-xl text-[11px] font-semibold bg-white text-emerald-700 border border-emerald-200/80">
            Paid
          </button>
          <button className="h-7 rounded-xl text-[11px] font-semibold bg-white text-blue-700 border border-blue-200/80">
            Partial
          </button>
          <button className="h-7 rounded-xl text-[11px] font-semibold bg-white text-amber-800 border border-amber-200/80">
            Credit
          </button>
        </div>
      )}
    </div>
  );
};

/* 6. Bold Price Left, Info Right */
const Card6 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const badge =
    status === "paid"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
      : status === "partial"
      ? "bg-blue-50 text-blue-700 border-blue-200/80"
      : "bg-orange-50 text-orange-700 border-orange-200/70";
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-2.5 flex items-center gap-3">
      <div
        className={`w-[74px] py-2 px-1.5 rounded-xl border text-center shrink-0 ${badge}`}
      >
        <p className="font-extrabold text-[14px] leading-none tabular-nums">
          {fmt(total)}
        </p>
        <p className="text-[9.5px] font-bold uppercase mt-1 truncate tabular-nums">
          {status === "paid"
            ? "Paid"
            : status === "partial"
            ? `${fmt(left)} left`
            : "Unpaid"}
        </p>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[14px] text-stone-900 truncate">
          {order.customer_name}
        </p>
        <p className="text-[11px] text-stone-400 tabular-nums">
          #{order.order_number} · {order.time}
        </p>
        {!order.is_paid && (
          <div className="flex gap-1.5 mt-1.5">
            <button className="px-2 h-6 rounded-md text-[10.5px] font-semibold bg-emerald-600 text-white">
              Paid
            </button>
            <button className="px-2 h-6 rounded-md text-[10.5px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              Partial
            </button>
            <button className="px-2 h-6 rounded-md text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Credit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 7. Avatar Initials Card */
const Card7 = ({ order }) => {
  const { total, left, status, initial } = getMeta(order);
  const avatar =
    status === "paid"
      ? "bg-emerald-100 text-emerald-700"
      : status === "partial"
      ? "bg-blue-100 text-blue-700"
      : "bg-orange-100 text-orange-700";
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-3">
      <div className="flex items-center gap-2.5">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[14px] shrink-0 ${avatar}`}
        >
          {initial}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[14px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-400 tabular-nums">
            #{order.order_number} · {order.time}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-bold text-[14.5px] text-stone-900 tabular-nums">
            {fmt(total)}
          </p>
          <p
            className={`text-[10.5px] font-semibold tabular-nums ${
              status === "paid"
                ? "text-emerald-600"
                : status === "partial"
                ? "text-blue-600"
                : "text-orange-600"
            }`}
          >
            {status === "paid"
              ? "Paid"
              : status === "partial"
              ? `${fmt(left)} left`
              : "Unpaid"}
          </p>
        </div>
      </div>
      {!order.is_paid && (
        <div className="flex gap-1.5 mt-2.5 pl-11">
          <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold bg-stone-900 text-white">
            Paid
          </button>
          <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Partial
          </button>
          <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold bg-stone-100 text-stone-700">
            Credit
          </button>
        </div>
      )}
    </div>
  );
};

/* 8. Floating Action Chips Bottom-Right */
const Card8 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 px-3.5 py-3 shadow-[0_2px_8px_rgba(28,25,23,0.04)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-[14.5px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
            {order.time} · #{order.order_number}
          </p>
        </div>
        <p className="font-extrabold text-[16px] text-stone-900 tabular-nums shrink-0">
          {fmt(total)}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2 mt-2.5">
        <span
          className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
            status === "paid"
              ? "bg-emerald-50 text-emerald-700"
              : status === "partial"
              ? "bg-blue-50 text-blue-700"
              : "bg-red-50 text-red-600"
          }`}
        >
          {status === "paid"
            ? "Paid"
            : status === "partial"
            ? `${fmt(left)} left`
            : "Unpaid"}
        </span>
        {!order.is_paid && (
          <div className="flex items-center gap-1">
            <button className="px-2.5 h-7 rounded-lg text-[11px] font-semibold text-emerald-700 bg-emerald-50">
              Paid
            </button>
            <button className="px-2.5 h-7 rounded-lg text-[11px] font-semibold text-blue-700 bg-blue-50">
              Partial
            </button>
            <button className="px-2.5 h-7 rounded-lg text-[11px] font-semibold text-amber-800 bg-amber-50">
              Credit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 9. Top Status Micro-Bar */
const Card9 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const bar =
    status === "paid"
      ? "bg-emerald-500"
      : status === "partial"
      ? "bg-blue-500"
      : "bg-orange-500";
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
      <div className={`h-[3px] w-full ${bar}`} />
      <div className="p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-[14px] text-stone-900 truncate">
              {order.customer_name}
            </p>
            <p className="text-[11px] text-stone-400 tabular-nums">
              #{order.order_number} · {order.time}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="font-bold text-[15px] text-stone-900 tabular-nums">
              {fmt(total)}
            </p>
            <p className="text-[10.5px] font-semibold text-stone-500 tabular-nums">
              {status === "paid"
                ? "Settled"
                : status === "partial"
                ? `${fmt(left)} due`
                : "Pending"}
            </p>
          </div>
        </div>
        {!order.is_paid && (
          <div className="flex gap-1.5 mt-2.5">
            <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold bg-emerald-600 text-white">
              Mark Paid
            </button>
            <button className="px-3 h-7 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              Partial
            </button>
            <button className="px-3 h-7 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Credit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 10. Dark-Accent Price Pill */
const Card10 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const pill =
    status === "paid"
      ? "bg-emerald-600 text-white"
      : status === "partial"
      ? "bg-blue-600 text-white"
      : "bg-stone-900 text-white";
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-[14.5px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-400 tabular-nums mt-0.5">
            #{order.order_number} · {order.time}
            {status === "partial" && (
              <span className="text-blue-600 font-semibold">
                {" "}
                · {fmt(left)} left
              </span>
            )}
          </p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-xl font-bold text-[13.5px] tabular-nums shrink-0 ${pill}`}
        >
          {fmt(total)}
        </span>
      </div>
      {!order.is_paid && (
        <div className="flex gap-1.5 mt-2.5 pt-2 border-t border-stone-100">
          <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold text-emerald-700 bg-emerald-50">
            ✓ Paid
          </button>
          <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold text-blue-700 bg-blue-50">
            Partial
          </button>
          <button className="flex-1 h-7 rounded-lg text-[11px] font-semibold text-amber-800 bg-amber-50">
            Credit
          </button>
        </div>
      )}
    </div>
  );
};

/* 11. Progress Bar Partial Card */
const Card11 = ({ order }) => {
  const { total, paid, left, status, pct } = getMeta(order);
  return (
    <div
      className={`bg-white rounded-2xl border p-3 ${
        status === "partial" ? "border-blue-300" : "border-stone-200/80"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-[14px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-400 tabular-nums">
            #{order.order_number} · {order.time}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-bold text-[15px] text-stone-900 tabular-nums">
            {fmt(total)}
          </p>
          {status !== "partial" && (
            <p
              className={`text-[10.5px] font-semibold ${
                status === "paid" ? "text-emerald-600" : "text-orange-600"
              }`}
            >
              {status === "paid" ? "Paid" : "Unpaid"}
            </p>
          )}
        </div>
      </div>

      {status === "partial" && (
        <div className="mt-2 space-y-1">
          <div className="flex justify-between text-[10.5px] font-semibold tabular-nums">
            <span className="text-emerald-700">Paid {fmt(paid)}</span>
            <span className="text-blue-700">{fmt(left)} left</span>
          </div>
          <div className="h-1.5 w-full bg-blue-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {!order.is_paid && (
        <div className="grid grid-cols-3 gap-1.5 mt-2.5">
          <button className="h-7 rounded-xl text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
            Paid
          </button>
          <button className="h-7 rounded-xl text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
            Partial
          </button>
          <button className="h-7 rounded-xl text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
            Credit
          </button>
        </div>
      )}
    </div>
  );
};

/* 12. Ultra-Compact High-Density Row */
const Card12 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  return (
    <div
      className={`bg-white rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
        status === "partial" ? "border-blue-300" : "border-stone-200/80"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="font-semibold text-[13.5px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <span className="text-[10px] text-stone-400 shrink-0">
            {order.time}
          </span>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="font-bold text-[12.5px] text-stone-800 tabular-nums">
            {fmt(total)}
          </span>
          <span
            className={`text-[10px] font-semibold tabular-nums ${
              status === "paid"
                ? "text-emerald-600"
                : status === "partial"
                ? "text-blue-600"
                : "text-orange-600"
            }`}
          >
            ·{" "}
            {status === "paid"
              ? "Paid"
              : status === "partial"
              ? `${fmt(left)} left`
              : "Unpaid"}
          </span>
        </div>
      </div>
      {!order.is_paid ? (
        <div className="flex items-center gap-1 shrink-0">
          <button className="h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Paid
          </button>
          <button className="h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Part
          </button>
          <button className="h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            Cr
          </button>
        </div>
      ) : (
        <ChevronRight size={15} className="text-stone-300 shrink-0" />
      )}
    </div>
  );
};

/* 13. Editorial Receipt Card */
const Card13 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  return (
    <div className="bg-[#FFFDF9] rounded-xl border border-stone-300/80 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-mono text-[10.5px] text-stone-400">
          #{order.order_number}
        </p>
        <p className="font-mono text-[10.5px] text-stone-400">{order.time}</p>
      </div>
      <div className="flex items-baseline justify-between gap-2 mt-1">
        <p className="font-bold text-[15px] text-stone-900 truncate">
          {order.customer_name}
        </p>
        <p className="font-extrabold text-[15px] text-stone-900 tabular-nums shrink-0">
          {fmt(total)}
        </p>
      </div>
      <div className="border-t border-dashed border-stone-200 mt-2 pt-2 flex items-center justify-between gap-2">
        <span
          className={`text-[10.5px] font-bold uppercase tracking-wider tabular-nums ${
            status === "paid"
              ? "text-emerald-700"
              : status === "partial"
              ? "text-blue-700"
              : "text-orange-600"
          }`}
        >
          {status === "paid"
            ? "Paid"
            : status === "partial"
            ? `Bal ${fmt(left)}`
            : "Unpaid"}
        </span>
        {!order.is_paid && (
          <div className="flex gap-1.5">
            <button className="text-[11px] font-bold text-emerald-700">
              Paid
            </button>
            <span className="text-stone-300">·</span>
            <button className="text-[11px] font-bold text-blue-700">
              Partial
            </button>
            <span className="text-stone-300">·</span>
            <button className="text-[11px] font-bold text-amber-700">
              Credit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 14. Two-Tone Micro-Header Card */
const Card14 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const hdr =
    status === "paid"
      ? "bg-emerald-50 text-emerald-700"
      : status === "partial"
      ? "bg-blue-50 text-blue-700"
      : "bg-orange-50 text-orange-700";
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
      <div
        className={`px-3 py-1 flex items-center justify-between text-[10.5px] font-bold ${hdr}`}
      >
        <span className="tabular-nums">
          {status === "paid"
            ? "PAID"
            : status === "partial"
            ? `PARTIAL · ${fmt(left)} LEFT`
            : "UNPAID"}
        </span>
        <span className="inline-flex items-center gap-1 opacity-80 font-medium">
          <Clock size={10} />
          {order.time}
        </span>
      </div>
      <div className="p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-bold text-[14.5px] text-stone-900 truncate">
              {order.customer_name}
            </p>
            <p className="text-[11px] text-stone-400 tabular-nums">
              #{order.order_number}
            </p>
          </div>
          <p className="font-extrabold text-[16px] text-stone-900 tabular-nums shrink-0">
            {fmt(total)}
          </p>
        </div>
        {!order.is_paid && (
          <div className="grid grid-cols-3 gap-1.5 mt-2.5">
            <button className="h-7 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700">
              Paid
            </button>
            <button className="h-7 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700">
              Partial
            </button>
            <button className="h-7 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800">
              Credit
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 15. Outlined Minimalist with Icon Actions */
const Card15 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const border =
    status === "paid"
      ? "border-stone-200"
      : status === "partial"
      ? "border-blue-400"
      : "border-orange-300";
  return (
    <div className={`bg-white rounded-2xl border-[1.5px] p-3 ${border}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-[14px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums">
            #{order.order_number} · {order.time}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-extrabold text-[15px] text-stone-900 tabular-nums">
            {fmt(total)}
          </p>
          <p
            className={`text-[10.5px] font-bold tabular-nums ${
              status === "paid"
                ? "text-emerald-600"
                : status === "partial"
                ? "text-blue-600"
                : "text-orange-600"
            }`}
          >
            {status === "paid"
              ? "Paid"
              : status === "partial"
              ? `${fmt(left)} left`
              : "Unpaid"}
          </p>
        </div>
      </div>
      {!order.is_paid && (
        <div className="flex items-center gap-1.5 mt-2.5">
          <button className="flex-1 h-7 rounded-full text-[11px] font-semibold bg-emerald-600 text-white flex items-center justify-center gap-1">
            <Check size={12} strokeWidth={2.6} />
            Paid
          </button>
          <button className="flex-1 h-7 rounded-full text-[11px] font-semibold border border-blue-300 text-blue-700 bg-blue-50/50">
            Partial
          </button>
          <button className="flex-1 h-7 rounded-full text-[11px] font-semibold border border-amber-300 text-amber-800 bg-amber-50/50 flex items-center justify-center gap-1">
            <Wallet size={11} />
            Credit
          </button>
        </div>
      )}
    </div>
  );
};

/* 16. Compact Soft Tinted (White Unpaid + Soft Blue Partial + Ultra-Compact) */
const Card16 = ({ order }) => {
  const { total, left, status } = getMeta(order);
  const surface =
    status === "partial"
      ? "bg-blue-50/60 border-blue-200"
      : "bg-white border-stone-200/80";

  return (
    <div
      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${surface}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="font-bold text-[13.5px] text-stone-900 truncate">
            {order.customer_name}
          </p>
          <span className="text-[10px] text-stone-400 shrink-0 tabular-nums">
            {order.time}
          </span>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="font-extrabold text-[13px] text-stone-900 tabular-nums">
            {fmt(total)}
          </span>
          {status === "partial" ? (
            <span className="text-[13px] font-bold text-blue-700 tabular-nums">
              → {fmt(left)} Due
            </span>
          ) : (
            <span
              className={`text-[10.5px] font-bold tabular-nums ${
                status === "paid" ? "text-emerald-600" : "text-orange-600"
              }`}
            >
              · {status === "paid" ? "Paid" : "Unpaid"}
            </span>
          )}
        </div>
      </div>

      {!order.is_paid ? (
        <div className="flex items-center gap-1 shrink-0">
          <button className="h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-white text-emerald-700 border border-emerald-200/80">
            Paid
          </button>
          <button className="h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-white text-blue-700 border border-blue-200/80">
            Partial
          </button>
          <button className="h-7 px-2 rounded-lg text-[10.5px] font-semibold bg-white text-amber-800 border border-amber-200/80">
            Credit
          </button>
        </div>
      ) : (
        <ChevronRight size={15} className="text-stone-300 shrink-0" />
      )}
    </div>
  );
};

const DESIGNS = [
  {
    id: 16,
    name: "Compact Soft Tinted (White Unpaid)",
    render: (o) => <Card16 order={o} />,
  },
  { id: 1, name: "Left Accent Stripe", render: (o) => <Card1 order={o} /> },
  {
    id: 2,
    name: "Minimal Ledger (Grouped Card)",
    grouped: true,
    renderGroup: (orders) => <Card2Group orders={orders} />,
  },
  { id: 3, name: "Split Ticket (Dashed Tear-Line)", render: (o) => <Card3 order={o} /> },
  { id: 4, name: "Two-Row Pill Footer", render: (o) => <Card4 order={o} /> },
  { id: 5, name: "Soft Tinted Status Surface", render: (o) => <Card5 order={o} /> },
  { id: 6, name: "Bold Price Left, Info Right", render: (o) => <Card6 order={o} /> },
  { id: 7, name: "Avatar Initials Card", render: (o) => <Card7 order={o} /> },
  { id: 8, name: "Floating Action Chips", render: (o) => <Card8 order={o} /> },
  { id: 9, name: "Top Status Micro-Bar", render: (o) => <Card9 order={o} /> },
  { id: 10, name: "Dark-Accent Price Pill", render: (o) => <Card10 order={o} /> },
  { id: 11, name: "Progress Bar Partial Card", render: (o) => <Card11 order={o} /> },
  { id: 12, name: "Ultra-Compact High-Density", render: (o) => <Card12 order={o} /> },
  { id: 13, name: "Editorial Receipt Card", render: (o) => <Card13 order={o} /> },
  { id: 14, name: "Two-Tone Micro-Header", render: (o) => <Card14 order={o} /> },
  { id: 15, name: "Outlined Minimalist Pills", render: (o) => <Card15 order={o} /> },
];

const HistoryDesign = () => {
  const navigate = useNavigate();
  const [stateFilter, setStateFilter] = useState("all");

  const visibleOrders =
    stateFilter === "all"
      ? SAMPLE_ORDERS
      : stateFilter === "unpaid"
      ? [SAMPLE_ORDERS[0]]
      : stateFilter === "partial"
      ? [SAMPLE_ORDERS[1]]
      : [SAMPLE_ORDERS[2]];

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80 px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/history")}
              className="press-scale w-9 h-9 rounded-xl bg-white border border-stone-200/80 flex items-center justify-center text-stone-700"
            >
              <ArrowLeft size={17} />
            </button>
            <div>
              <h1 className="text-[15.5px] font-bold text-stone-900 leading-tight">
                History Card Designs
              </h1>
              <p className="text-[11px] text-stone-500">
                16 options · pick a number (or mix)
              </p>
            </div>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1 bg-stone-200/60 p-1 rounded-xl">
          {[
            { id: "all", label: "All 3" },
            { id: "unpaid", label: "Unpaid" },
            { id: "partial", label: "Partial" },
            { id: "paid", label: "Paid" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStateFilter(tab.id)}
              className={`h-7 rounded-lg text-[11.5px] font-semibold transition ${
                stateFilter === tab.id
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-500"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="px-3.5 py-4 space-y-6">
        {DESIGNS.map((design) => (
          <section key={design.id} className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[12.5px] font-bold text-stone-800">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-stone-900 text-white text-[11px] mr-1.5 tabular-nums">
                  {design.id}
                </span>
                {design.name}
              </h2>
            </div>

            {design.grouped ? (
              design.renderGroup(visibleOrders)
            ) : (
              <div className="space-y-2">
                {visibleOrders.map((order) => (
                  <div key={order.id}>{design.render(order)}</div>
                ))}
              </div>
            )}
          </section>
        ))}
      </main>
    </div>
  );
};

export default HistoryDesign;
