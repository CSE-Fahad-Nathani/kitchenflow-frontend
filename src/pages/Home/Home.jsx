import {
  ShoppingCart,
  Users,
  UtensilsCrossed,
  Star,
  ChevronRight,
  Route,
  RefreshCw,
  Clock,
  Wallet,
  Sparkles,
  Plus,
  CheckCircle2,
  X,
  Bell,
  Check,
  Coins,
  ClipboardList,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchDashboardStatistics,
  fetchMonthlyStatistics,
  fetchTodaysOrders,
} from "../../api/dashboardApi";
import OrderDetailsModal from "../../components/OrderDetailsModal";
import BillPreviewModal from "../../components/BillPreviewModal";
import {
  markOrderPaid,
  increaseReminder,
  fetchPartialOrders,
  recordPartialPayment,
} from "../../api/orderApi";
import { createPaidExtra } from "../../api/customerCreditApi";
import useOrderStore from "../../store/orderStore";
import { Skeleton } from "../../components/Skeleton";
import WeeklyRevenueBillboard from "./WeeklyRevenueBillboard";
import { useToastStore } from "../../store/toastStore";
import PaidExtraModal from "../../components/credits/PaidExtraModal";
import PartialPaymentModal from "../../components/PartialPaymentModal";
import { formatDisplayDate } from "../../utils/formatDate";

const quickActions = [
  {
    title: "Kitchen List",
    subtitle: "Dishes by date",
    icon: ClipboardList,
    path: "/kitchen-list",
    iconBg: "bg-emerald-50 border-emerald-100 text-emerald-600",
  },
  {
    title: "Delivery Route",
    subtitle: "Plan today's stops",
    icon: Route,
    path: "/delivery-route",
    iconBg: "bg-sky-50 border-sky-100 text-sky-600",
  },
  {
    title: "Customers",
    subtitle: "Add or update",
    icon: Users,
    path: "/customers",
    iconBg: "bg-violet-50 border-violet-100 text-violet-600",
  },
  {
    title: "Dishes",
    subtitle: "Menu & prices",
    icon: UtensilsCrossed,
    path: "/dishes",
    iconBg: "bg-orange-50 border-orange-100 text-orange-600",
  },
  {
    title: "Sunday Menu",
    subtitle: "Create poster",
    icon: Star,
    path: "/sunday-menu",
    iconBg: "bg-amber-50 border-amber-100 text-amber-600",
  },
];

const formatTodayLabel = () =>
  new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

const formatRupees = (value) =>
  `₹${Math.round(Number(value || 0)).toLocaleString("en-IN")}`;

const Home = () => {
  const navigate = useNavigate();
  const { loadOrder } = useOrderStore();
  const toast = useToastStore();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    today_orders: 0,
    today_revenue: 0,
    pending_orders: 0,
    pending_amount: 0,
    open_partial_count: 0,
    open_partial_total: 0,
    open_credit_total: 0,
    open_credit_people: 0,
    today_extras_total: 0,
  });
  const [monthlyTotal, setMonthlyTotal] = useState(null);
  const [monthlyLoading, setMonthlyLoading] = useState(true);
  const monthlyRequestRef = useRef(0);
  const [showRevenueModal, setShowRevenueModal] = useState(false);
  const [showPartialModal, setShowPartialModal] = useState(false);
  const [orderFilter, setOrderFilter] = useState("all");
  const [todayOrders, setTodayOrders] = useState([]);
  const [partialOrders, setPartialOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [billPreviewOrder, setBillPreviewOrder] = useState(null);
  const [billPreviewVariant, setBillPreviewVariant] = useState("bill");
  const [paidExtraOrder, setPaidExtraOrder] = useState(null);
  const [payingExtra, setPayingExtra] = useState(false);
  const [partialPayOrder, setPartialPayOrder] = useState(null);
  const [payingPartial, setPayingPartial] = useState(false);

  const loadHome = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const now = new Date();
      const monthRequest = ++monthlyRequestRef.current;
      setMonthlyLoading(true);
      fetchMonthlyStatistics(now.getMonth() + 1, now.getFullYear())
        .then((data) => {
          if (monthRequest !== monthlyRequestRef.current) return;
          setMonthlyTotal({
            label: now.toLocaleDateString("en-IN", {
              month: "long",
              year: "numeric",
            }),
            amount: Number(data?.revenue?.total_revenue || 0),
            month: now.getMonth() + 1,
            year: now.getFullYear(),
            weeks: data?.weekly_revenue || [],
          });
        })
        .catch((error) => {
          console.error(error);
          if (monthRequest === monthlyRequestRef.current) {
            setMonthlyTotal(null);
          }
        })
        .finally(() => {
          if (monthRequest === monthlyRequestRef.current) {
            setMonthlyLoading(false);
          }
        });

      const [dashboard, orders, partials] = await Promise.all([
        fetchDashboardStatistics(),
        fetchTodaysOrders(),
        fetchPartialOrders().catch(() => []),
      ]);

      setStats(dashboard);
      setTodayOrders(orders);
      setPartialOrders(partials);
    } catch (error) {
      console.error(error);
      if (silent) {
        toast.error("Refresh failed", "Could not update dashboard.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const paidOrdersCount = useMemo(
    () => todayOrders.filter((o) => o.is_paid).length,
    [todayOrders]
  );

  const unpaidOrdersCount = useMemo(
    () => todayOrders.filter((o) => !o.is_paid).length,
    [todayOrders]
  );

  const filteredTodayOrders = useMemo(() => {
    if (orderFilter === "paid") {
      return todayOrders.filter((o) => o.is_paid);
    }
    if (orderFilter === "unpaid") {
      return todayOrders.filter((o) => !o.is_paid);
    }
    return todayOrders;
  }, [todayOrders, orderFilter]);

  const openOrdersSheet = (initialFilter = "all") => {
    setOrderFilter(initialFilter);
    setShowRevenueModal(true);
  };

  const handleMarkPaid = async (order_id) => {
    try {
      await markOrderPaid(order_id);

      const [dashboard, partials] = await Promise.all([
        fetchDashboardStatistics(),
        fetchPartialOrders().catch(() => []),
      ]);
      setStats(dashboard);
      setPartialOrders(partials);

      setTodayOrders((prev) =>
        prev.map((order) =>
          order.order_id === order_id
            ? { ...order, is_paid: true, paid_amount: order.total_amount }
            : order
        )
      );

      setSelectedOrder((prev) =>
        prev && prev.order_id === order_id
          ? {
              ...prev,
              is_paid: true,
              paid_amount: prev.total_amount,
            }
          : prev
      );
      toast.success("Marked Paid", "Order marked as fully paid.");
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to mark paid.");
    }
  };

  const handleConfirmPartialPay = async ({ amount }) => {
    if (!partialPayOrder || payingPartial) return;
    setPayingPartial(true);
    try {
      const res = await recordPartialPayment(partialPayOrder.order_id, amount);
      const updated = res?.data;

      const [dashboard, partials] = await Promise.all([
        fetchDashboardStatistics(),
        fetchPartialOrders().catch(() => []),
      ]);
      setStats(dashboard);
      setPartialOrders(partials);

      if (updated) {
        setTodayOrders((prev) =>
          prev.map((order) =>
            order.order_id === partialPayOrder.order_id
              ? {
                  ...order,
                  paid_amount: updated.paid_amount,
                  is_paid: updated.is_paid,
                }
              : order
          )
        );
        setSelectedOrder((prev) =>
          prev && prev.order_id === partialPayOrder.order_id
            ? {
                ...prev,
                paid_amount: updated.paid_amount,
                is_paid: updated.is_paid,
              }
            : prev
        );
      }

      toast.success(
        updated?.is_paid ? "Marked Paid" : "Partial Payment Saved",
        res?.message || "Payment recorded."
      );
      setPartialPayOrder(null);
    } catch (error) {
      console.error(error);
      toast.error(
        "Failed",
        error?.response?.data?.message || "Could not save partial payment."
      );
    } finally {
      setPayingPartial(false);
    }
  };

  const handleConfirmPaidExtra = async ({ amount, note }) => {
    if (!paidExtraOrder || payingExtra) return;

    try {
      setPayingExtra(true);
      await createPaidExtra({
        bill_type: "standard",
        bill_id: paidExtraOrder.order_id,
        amount,
        note,
        customer_id: paidExtraOrder.customer_id || null,
        customer_name: paidExtraOrder.customer_name || "",
        customer_mobile: paidExtraOrder.customer_mobile || "",
      });

      const dashboard = await fetchDashboardStatistics();
      setStats(dashboard);

      setTodayOrders((prev) =>
        prev.map((order) =>
          order.order_id === paidExtraOrder.order_id
            ? { ...order, is_paid: true }
            : order
        )
      );
      setSelectedOrder((prev) =>
        prev?.order_id === paidExtraOrder.order_id
          ? { ...prev, is_paid: true }
          : prev
      );
      setPaidExtraOrder(null);
      toast.success("Saved", "Marked paid and credit recorded.");
    } catch (error) {
      console.error(error);
      toast.error(
        "Failed",
        error?.response?.data?.message || "Unable to save paid extra."
      );
    } finally {
      setPayingExtra(false);
    }
  };

  const handleReminder = async (order_id) => {
    try {
      const response = await increaseReminder(order_id);
      const reminder_count = response.data.reminder_count;

      const baseOrder =
        (selectedOrder?.order_id === order_id ? selectedOrder : null) ||
        todayOrders.find((order) => order.order_id === order_id) ||
        partialOrders.find((order) => order.order_id === order_id);

      setTodayOrders((prev) =>
        prev.map((order) =>
          order.order_id === order_id
            ? {
                ...order,
                reminder_count,
              }
            : order
        )
      );

      setPartialOrders((prev) =>
        prev.map((order) =>
          order.order_id === order_id
            ? {
                ...order,
                reminder_count,
              }
            : order
        )
      );

      setSelectedOrder((prev) =>
        prev?.order_id === order_id
          ? {
              ...prev,
              reminder_count,
            }
          : prev
      );

      if (baseOrder) {
        setBillPreviewOrder({
          ...baseOrder,
          reminder_count,
        });
        setBillPreviewVariant("reminder");
      }

      toast.success(
        "Reminder ready",
        `Reminder #${reminder_count} — download or copy to send.`
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to update reminder.");
    }
  };

  const handleEdit = (order) => {
    setShowRevenueModal(false);
    setSelectedOrder(null);
    loadOrder(order);
    navigate("/orders");
  };

  const hasPending = Number(stats.pending_orders || 0) > 0;
  const hasPartial = Number(stats.open_partial_count || 0) > 0;

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      {/* Slim Modern Header */}
      <header className="px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-orange-600">
              Arefa&apos;s Kitchen
            </span>
            <span className="text-stone-300">•</span>
            <span className="text-[11px] font-medium text-stone-500">
              {formatTodayLabel()}
            </span>
          </div>
          <h1 className="text-[1.2rem] font-bold text-stone-900 leading-tight tracking-tight">
            KitchenFlow
          </h1>
        </div>

        <button
          type="button"
          onClick={() => loadHome({ silent: true })}
          disabled={refreshing || loading}
          aria-label="Refresh dashboard"
          className="press-scale w-8 h-8 rounded-xl bg-white border border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.05)] flex items-center justify-center text-stone-600 active:bg-stone-50 disabled:opacity-60 shrink-0"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin text-orange-500" : ""}
          />
        </button>
      </header>

      <main className="px-4 space-y-2">
        {/* Summary Section: Hero Card + 3-Tile Strip */}
        {loading ? (
          <div className="space-y-2">
            <div className="bg-white rounded-xl border border-stone-200/70 px-3 py-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-28 rounded-md" />
                <Skeleton className="h-4 w-16 rounded-full" />
              </div>
              <Skeleton className="h-7 w-36 rounded-lg" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="bg-white rounded-xl border border-stone-200/70 px-2 py-1.5 space-y-1"
                >
                  <Skeleton className="h-2.5 w-12 rounded-md" />
                  <Skeleton className="h-4 w-14 rounded-md" />
                  <Skeleton className="h-2.5 w-10 rounded-md" />
                </div>
              ))}
            </div>
            <Skeleton className="h-9 w-full rounded-xl" />
          </div>
        ) : (
          <div className="space-y-2">
            {/* Hero Revenue & Orders Card */}
            <button
              type="button"
              onClick={() => openOrdersSheet("all")}
              className="press-scale w-full text-left bg-white rounded-xl border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.05)] px-3 py-3.5 active:border-orange-200 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-stone-400">
                  Today&apos;s Revenue
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-orange-600 bg-orange-50 px-2 rounded-full">
                  Orders
                  <ChevronRight size={13} strokeWidth={2.5} />
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <p className="text-[1.6rem] font-bold text-stone-900 leading-none tracking-tight tabular-nums">
                  {formatRupees(stats.today_revenue)}
                </p>
                <div className="text-right">
                  <p className="text-[11.5px] font-semibold text-stone-600 leading-tight tabular-nums">
                    {stats.today_orders}{" "}
                    {Number(stats.today_orders) === 1 ? "order" : "orders"}
                  </p>
                  <div className="flex items-center justify-end gap-2 text-[11px] leading-tight mt-0.5">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium tabular-nums">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {paidOrdersCount} paid
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                        unpaidOrdersCount > 0
                          ? "text-orange-600"
                          : "text-stone-400"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          unpaidOrdersCount > 0
                            ? "bg-orange-500"
                            : "bg-stone-300"
                        }`}
                      />
                      {unpaidOrdersCount} unpaid
                    </span>
                  </div>
                </div>
              </div>
            </button>

            {/* Compact 3-Tile KPI Strip */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => openOrdersSheet("unpaid")}
                className={`press-scale text-left rounded-xl border px-2 py-1.5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] transition-colors ${
                  hasPending
                    ? "bg-orange-50/70 border-orange-200/80 active:bg-orange-50"
                    : "bg-white border-stone-200/80 active:bg-stone-50"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <Clock
                      size={12}
                      className={`shrink-0 ${
                        hasPending ? "text-orange-600" : "text-stone-400"
                      }`}
                    />
                    <p className="text-[9.5px] font-semibold uppercase tracking-wide text-stone-500 truncate">
                      Pending
                    </p>
                  </div>
                  <ChevronRight
                    size={12}
                    className={`shrink-0 max-[359px]:hidden ${
                      hasPending ? "text-orange-400" : "text-stone-300"
                    }`}
                  />
                </div>
                <p
                  className={`text-[14.5px] font-bold mt-0.5 leading-tight tabular-nums truncate ${
                    hasPending ? "text-orange-600" : "text-stone-900"
                  }`}
                >
                  {formatRupees(stats.pending_amount)}
                </p>
                <p className="text-[10px] font-medium text-stone-500 mt-0.5 tabular-nums truncate">
                  {stats.pending_orders} unpaid
                </p>
              </button>

              <button
                type="button"
                onClick={() => setShowPartialModal(true)}
                className={`press-scale text-left rounded-xl border px-2 py-1.5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] transition-colors ${
                  hasPartial
                    ? "bg-blue-50/70 border-blue-200/80 active:bg-blue-50"
                    : "bg-white border-stone-200/80 active:bg-stone-50"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <Coins
                      size={12}
                      className={`shrink-0 ${
                        hasPartial ? "text-blue-600" : "text-stone-400"
                      }`}
                    />
                    <p className="text-[9.5px] font-semibold uppercase tracking-wide text-stone-500 truncate">
                      Partial
                    </p>
                  </div>
                  <ChevronRight
                    size={12}
                    className={`shrink-0 max-[359px]:hidden ${
                      hasPartial ? "text-blue-400" : "text-stone-300"
                    }`}
                  />
                </div>
                <p
                  className={`text-[14.5px] font-bold mt-0.5 leading-tight tabular-nums truncate ${
                    hasPartial ? "text-blue-700" : "text-stone-900"
                  }`}
                >
                  {formatRupees(stats.open_partial_total)}
                </p>
                <p className="text-[10px] font-medium text-stone-500 mt-0.5 tabular-nums truncate">
                  {Number(stats.open_partial_count || 0)}{" "}
                  {Number(stats.open_partial_count || 0) === 1
                    ? "bill"
                    : "bills"}
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate("/credits")}
                className="press-scale text-left bg-white rounded-xl border border-stone-200/80 px-2 py-1.5 shadow-[0_1px_4px_rgba(28,25,23,0.04)] active:bg-stone-50 transition-colors"
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <Wallet size={12} className="shrink-0 text-amber-600" />
                    <p className="text-[9.5px] font-semibold uppercase tracking-wide text-stone-500 truncate">
                      Credit
                    </p>
                  </div>
                  <ChevronRight
                    size={12}
                    className="shrink-0 max-[359px]:hidden text-stone-300"
                  />
                </div>
                <p className="text-[14.5px] font-bold text-amber-700 mt-0.5 leading-tight tabular-nums truncate">
                  {formatRupees(stats.open_credit_total)}
                </p>
                <p className="text-[10px] font-medium text-stone-500 mt-0.5 tabular-nums truncate">
                  {Number(stats.open_credit_people || 0)}{" "}
                  {Number(stats.open_credit_people || 0) === 1
                    ? "person"
                    : "people"}
                </p>
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate("/analysis")}
              className="press-scale w-full rounded-xl border border-stone-200/80 bg-white px-3 py-2 shadow-[0_1px_4px_rgba(28,25,23,0.04)] flex items-center justify-between gap-2 text-left active:border-orange-200 transition-colors"
            >
              <span className="min-w-0 flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-[12.5px] font-semibold text-stone-800">
                  This Month Total
                </span>
                <span className="text-[10.5px] text-stone-500">
                  All bills
                </span>
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                {monthlyLoading && !monthlyTotal ? (
                  <Skeleton className="h-4 w-20 rounded-md" />
                ) : (
                  <span className="text-[15px] font-bold text-stone-900 tabular-nums">
                    {monthlyTotal
                      ? `₹${monthlyTotal.amount.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}`
                      : "—"}
                  </span>
                )}
                <ChevronRight size={15} className="text-stone-400" />
              </span>
            </button>
          </div>
        )}

        {/* Primary CTA: New Order */}
        {loading ? (
          <div className="bg-white rounded-xl border border-stone-200/70 px-3 py-3 flex items-center gap-2.5">
            <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
            <div className="flex-1 space-y-1">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="h-2.5 w-32 rounded-md" />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate("/orders")}
            className="press-scale w-full bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl px-3 py-3 shadow-[0_6px_16px_-6px_rgba(249,115,22,0.55)] text-white flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Plus size={18} strokeWidth={2.5} />
              </div>
              <div className="text-left">
                <h2 className="text-[14.5px] font-bold leading-tight tracking-tight">
                  New Order
                </h2>
                <p className="text-orange-100 text-[11px] leading-tight">
                  Create bill &amp; share with customer
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-orange-100 shrink-0" />
          </button>
        )}

        {/* Quick Actions Grid */}
        <section>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-stone-400 px-0.5 mb-1.5">
            Quick Actions
          </p>

          {loading ? (
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className={`bg-white rounded-xl border border-stone-200/70 px-2.5 py-2 flex items-center gap-2 ${
                    item === quickActions.length - 1 &&
                    quickActions.length % 2 === 1
                      ? "col-span-2"
                      : ""
                  }`}
                >
                  <Skeleton className="w-7 h-7 rounded-lg shrink-0" />
                  <div className="space-y-1">
                    <Skeleton className="h-3 w-20 rounded-md" />
                    <Skeleton className="h-2.5 w-16 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map((item, index) => {
                const Icon = item.icon;
                const fullWidth =
                  index === quickActions.length - 1 &&
                  quickActions.length % 2 === 1;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`press-scale text-left bg-white rounded-xl border border-stone-200/80 shadow-[0_1px_6px_rgba(28,25,23,0.04)] px-2 py-2 flex items-center gap-2 max-[359px]:gap-1.5 max-[359px]:px-1.5 min-h-[48px] active:border-orange-200 transition-colors ${
                      fullWidth ? "col-span-2" : ""
                    }`}
                  >
                    <div
                      className={`w-7 h-7 max-[359px]:w-6 max-[359px]:h-6 rounded-lg border flex items-center justify-center shrink-0 ${item.iconBg}`}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-[13px] max-[359px]:text-[12px] text-stone-900 leading-tight break-words">
                        {item.title}
                      </h3>
                      <p className="text-[10.5px] text-stone-500 leading-tight break-words">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {loading ? (
          <Skeleton className="w-full h-[48px] rounded-xl" />
        ) : (
          <WeeklyRevenueBillboard
            monthlyTotal={monthlyTotal}
            loading={monthlyLoading}
            onClick={() => navigate("/analysis")}
          />
        )}
      </main>

      {/* Upgraded Today's Orders Bottom Sheet */}
      {showRevenueModal && (
        <div
          className="fixed inset-0 z-[9999] bg-stone-950/45 backdrop-blur-[2px] flex items-end"
          onClick={() => setShowRevenueModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md mx-auto bg-[#FAF8F5] rounded-t-3xl max-h-[86dvh] overflow-hidden animate-slide-up shadow-[0_-8px_40px_rgba(0,0,0,0.18)] flex flex-col"
          >
            <div className="shrink-0 bg-white px-4 pt-2.5 pb-3.5 border-b border-stone-200/80">
              <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3" />

              <div className="flex justify-between items-start gap-3">
                <div>
                  <h2 className="text-[18px] font-bold text-stone-900 leading-tight">
                    Today&apos;s Orders
                  </h2>
                  <p className="text-[13px] text-stone-500 mt-0.5 font-medium tabular-nums">
                    {todayOrders.length}{" "}
                    {todayOrders.length === 1 ? "order" : "orders"} ·{" "}
                    {formatRupees(stats.today_revenue)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRevenueModal(false)}
                  aria-label="Close"
                  className="press-scale w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center text-stone-600 active:bg-stone-200 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Filter Pills: All / Unpaid / Paid */}
              <div className="mt-3 grid grid-cols-3 gap-1.5 bg-stone-100 p-1 rounded-xl">
                {[
                  { id: "all", label: "All", count: todayOrders.length },
                  { id: "unpaid", label: "Unpaid", count: unpaidOrdersCount },
                  { id: "paid", label: "Paid", count: paidOrdersCount },
                ].map((tab) => {
                  const active = orderFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOrderFilter(tab.id)}
                      className={`h-8 rounded-lg text-[12px] font-semibold transition-all tabular-nums ${
                        active
                          ? "bg-white text-stone-900 shadow-sm"
                          : "text-stone-500"
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none p-3 space-y-2">
              {filteredTodayOrders.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-stone-200/80 flex items-center justify-center mx-auto mb-3">
                    {orderFilter === "unpaid" ? (
                      <CheckCircle2 size={22} className="text-emerald-500" />
                    ) : (
                      <ShoppingCart size={22} className="text-orange-400" />
                    )}
                  </div>
                  <p className="font-semibold text-stone-800">
                    {orderFilter === "unpaid"
                      ? "All caught up!"
                      : orderFilter === "paid"
                      ? "No paid orders yet"
                      : "No orders today"}
                  </p>
                  <p className="text-[13px] text-stone-500 mt-1">
                    {orderFilter === "unpaid"
                      ? "Every order today has been paid."
                      : "New bills will show up here."}
                  </p>
                </div>
              ) : (
                filteredTodayOrders.map((order) => {
                  const paidAmount = Number(order.paid_amount || 0);
                  const remaining = Math.max(
                    0,
                    Number(order.total_amount || 0) - paidAmount
                  );
                  const isPartial =
                    !order.is_paid && paidAmount > 0 && remaining > 0;

                  return (
                    <button
                      key={order.order_id}
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className={`press-scale w-full text-left bg-white rounded-2xl border shadow-[0_1px_4px_rgba(28,25,23,0.04)] p-3.5 active:border-orange-200 transition-colors ${
                        isPartial ? "border-blue-300" : "border-stone-200/80"
                      }`}
                    >
                      <div className="flex justify-between items-center gap-3">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[15px] text-stone-900 truncate">
                            {order.customer_name?.trim() ||
                              `Order #${order.order_number}`}
                          </h3>
                          <p className="text-[12px] text-stone-500 mt-0.5 font-medium tabular-nums">
                            #{order.order_number}
                          </p>
                        </div>

                        <div className="text-right shrink-0 flex items-center gap-2.5">
                          <div>
                            <p className="font-bold text-stone-900 text-[15px] tabular-nums">
                              {formatRupees(order.total_amount)}
                            </p>
                            <span
                              className={`inline-block mt-0.5 text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                                order.is_paid
                                  ? "bg-emerald-50 text-emerald-700"
                                  : isPartial
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-orange-50 text-orange-600"
                              }`}
                            >
                              {order.is_paid
                                ? "Paid"
                                : isPartial
                                ? `Partial · ${formatRupees(remaining)} left`
                                : "Unpaid"}
                            </span>
                          </div>
                          <ChevronRight size={16} className="text-stone-300" />
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="shrink-0 p-3 pb-safe border-t border-stone-200/80 bg-white">
              <button
                type="button"
                onClick={() => setShowRevenueModal(false)}
                className="press-scale w-full h-11 rounded-xl border border-stone-200 bg-stone-50 font-semibold text-[14px] text-stone-700 active:bg-stone-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Open Partial Balances Bottom Sheet */}
      {showPartialModal && (
        <div
          className="fixed inset-0 z-[9999] bg-stone-950/45 backdrop-blur-[2px] flex items-end"
          onClick={() => setShowPartialModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md mx-auto bg-[#FAF8F5] rounded-t-3xl max-h-[86dvh] overflow-hidden animate-slide-up shadow-[0_-8px_40px_rgba(0,0,0,0.18)] flex flex-col"
          >
            <div className="shrink-0 bg-white px-4 pt-2.5 pb-3.5 border-b border-stone-200/80">
              <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3" />

              <div className="flex justify-between items-start gap-3">
                <div>
                  <h2 className="text-[18px] font-bold text-stone-900 leading-tight">
                    Partial Balances
                  </h2>
                  <p className="text-[13px] text-stone-500 mt-0.5 font-medium tabular-nums">
                    {partialOrders.length}{" "}
                    {partialOrders.length === 1 ? "bill" : "bills"} ·{" "}
                    {formatRupees(stats.open_partial_total)} due
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPartialModal(false)}
                  aria-label="Close"
                  className="press-scale w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center text-stone-600 active:bg-stone-200 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none p-3 space-y-2.5">
              {partialOrders.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-stone-200/80 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 size={22} className="text-emerald-500" />
                  </div>
                  <p className="font-semibold text-stone-800">
                    No pending partial balances
                  </p>
                  <p className="text-[13px] text-stone-500 mt-1">
                    Partially paid bills will appear here until settled.
                  </p>
                </div>
              ) : (
                partialOrders.map((order) => {
                  const total = Number(order.total_amount || 0);
                  const paid = Number(order.paid_amount || 0);
                  const remaining = Math.max(0, total - paid);

                  return (
                    <div
                      key={order.order_id}
                      className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.04)] p-3.5 space-y-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="w-full text-left flex justify-between items-start gap-3"
                      >
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[15px] text-stone-900 truncate">
                            {order.customer_name?.trim() ||
                              `Order #${order.order_number}`}
                          </h3>
                          <p className="text-[12px] text-stone-500 mt-0.5 tabular-nums">
                            #{order.order_number} ·{" "}
                            {formatDisplayDate(order.delivery_datetime)}
                          </p>
                          <p className="text-[11.5px] text-stone-500 mt-1 tabular-nums">
                            Total {formatRupees(total)} ·{" "}
                            <span className="text-emerald-700 font-medium">
                              Paid {formatRupees(paid)}
                            </span>
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-bold text-blue-700 text-[16px] tabular-nums leading-tight">
                            {formatRupees(remaining)}
                          </p>
                          <span className="inline-block mt-0.5 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                            Balance due
                          </span>
                        </div>
                      </button>

                      <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => handleReminder(order.order_id)}
                          className="press-scale h-8 rounded-xl text-[11.5px] font-semibold text-orange-700 bg-orange-50 border border-orange-200 flex items-center justify-center gap-1"
                        >
                          <Bell size={12} />
                          Remind
                        </button>
                        <button
                          type="button"
                          onClick={() => setPartialPayOrder(order)}
                          className="press-scale h-8 rounded-xl text-[11.5px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 flex items-center justify-center gap-1"
                        >
                          Partial Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(order.order_id)}
                          className="press-scale h-8 rounded-xl text-[11.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 flex items-center justify-center gap-1"
                        >
                          <Check size={12} strokeWidth={2.5} />
                          Mark Paid
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="shrink-0 p-3 pb-safe border-t border-stone-200/80 bg-white">
              <button
                type="button"
                onClick={() => setShowPartialModal(false)}
                className="press-scale w-full h-11 rounded-xl border border-stone-200 bg-stone-50 font-semibold text-[14px] text-stone-700 active:bg-stone-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <OrderDetailsModal
        open={selectedOrder !== null}
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onMarkPaid={handleMarkPaid}
        onPartialPay={(order) => setPartialPayOrder(order)}
        onPaidExtra={(order) => setPaidExtraOrder(order)}
        payingPartial={payingPartial}
        payingExtra={payingExtra}
        onReminder={handleReminder}
        onEdit={handleEdit}
        showDelete={false}
      />

      <PartialPaymentModal
        open={!!partialPayOrder}
        customerName={partialPayOrder?.customer_name || ""}
        billTotal={partialPayOrder?.total_amount}
        alreadyPaid={partialPayOrder?.paid_amount}
        submitting={payingPartial}
        onClose={() => {
          if (!payingPartial) setPartialPayOrder(null);
        }}
        onConfirm={handleConfirmPartialPay}
      />

      <PaidExtraModal
        open={!!paidExtraOrder}
        customerName={paidExtraOrder?.customer_name || ""}
        billTotal={paidExtraOrder?.total_amount}
        submitting={payingExtra}
        onClose={() => {
          if (!payingExtra) setPaidExtraOrder(null);
        }}
        onConfirm={handleConfirmPaidExtra}
      />

      <BillPreviewModal
        open={!!billPreviewOrder}
        order={billPreviewOrder}
        variant={billPreviewVariant}
        onClose={() => {
          setBillPreviewOrder(null);
          setBillPreviewVariant("bill");
        }}
      />
    </div>
  );
};

export default Home;
