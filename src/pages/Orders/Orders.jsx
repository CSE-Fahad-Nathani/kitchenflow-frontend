import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  User,
  Phone,
  CalendarDays,
  Clock,
  ShoppingBag,
  Loader2,
  UserPlus,
  Wallet,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import OrderItemCard from "../../components/OrderItemCard";
import CustomerSearch from "../../components/CustomerSearch";
import useOrderStore from "../../store/orderStore";
import { useNavigate } from "react-router-dom";
import { useToastStore } from "../../store/toastStore";
import {
  addOrder,
  updateOrder,
  fetchCustomerPartialBalance,
  clearCustomerPartialBalance,
} from "../../api/orderApi";
import { addCustomer } from "../../api/customerApi";
import { addDish } from "../../api/dishApi";
import {
  clearOpenCreditsForCustomer,
  fetchOpenCreditsForCustomer,
} from "../../api/customerCreditApi";
import BillPreviewModal from "../../components/BillPreviewModal";
import DateInput from "../../components/DateInput";
import { formatDisplayDate } from "../../utils/formatDate";

const TIME_OPTIONS = (() => {
  const options = [];

  for (let hour = 0; hour < 24; hour++) {
    for (const minute of [0, 30]) {
      const value = `${hour.toString().padStart(2, "0")}:${minute
        .toString()
        .padStart(2, "0")}`;

      const date = new Date();
      date.setHours(hour, minute, 0, 0);

      const label = date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      options.push({ value, label });
    }
  }

  return options;
})();

const QUICK_DELIVERY_FEES = [0, 30, 50, 80, 100];

const getOffsetDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const fieldClass =
  "w-full h-10 bg-stone-50 border border-stone-200 rounded-xl text-[13.5px] font-medium text-stone-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all";

const Orders = () => {
  const navigate = useNavigate();
  const toast = useToastStore();

  const [showBillModal, setShowBillModal] = useState(false);
  const [billData, setBillData] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [returnToHistory, setReturnToHistory] = useState(false);
  const [saveNewCustomer, setSaveNewCustomer] = useState(true);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [addingDishIndex, setAddingDishIndex] = useState(null);
  const [activeItemIndex, setActiveItemIndex] = useState(null);
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const [pendingCredit, setPendingCredit] = useState(null);
  const [creditLoading, setCreditLoading] = useState(false);
  const [clearingCredit, setClearingCredit] = useState(false);
  const [pendingPartial, setPendingPartial] = useState(null);
  const [clearingPartial, setClearingPartial] = useState(false);
  const scrollRef = useRef(null);
  const creditRequestIdRef = useRef(0);

  const {
    customer,
    customer_id,
    mobile,
    deliveryDate,
    deliveryTime,
    deliveryCharge,
    otherCharges,
    discount,
    billNotes,
    grandTotal,
    items,
    isEditing,
    editingOrderId,
    setCustomer,
    setCustomerId,
    setMobile,
    setDeliveryDate,
    setDeliveryTime,
    setCharges,
    setBillNotes,
    addItem,
    setItems,
    resetOrder,
  } = useOrderStore();

  const todayStr = useMemo(() => getOffsetDate(0), []);
  const tomorrowStr = useMemo(() => getOffsetDate(1), []);

  const canFinalize = items.length > 0 && !submitting;
  const isNewCustomerCandidate = Boolean(
    (customer || "").trim() && !customer_id
  );

  const timeLabel = useMemo(
    () =>
      TIME_OPTIONS.find((t) => t.value === deliveryTime)?.label || deliveryTime,
    [deliveryTime]
  );

  const dateSummaryLabel = useMemo(() => {
    if (!deliveryDate) return "No date";
    if (deliveryDate === todayStr) return "Today";
    if (deliveryDate === tomorrowStr) return "Tomorrow";
    return formatDisplayDate(deliveryDate);
  }, [deliveryDate, todayStr, tomorrowStr]);

  useEffect(() => {
    if (items.length === 0) {
      setActiveItemIndex(null);
      return;
    }

    setActiveItemIndex((prev) => {
      if (prev == null) return items.length - 1;
      if (prev >= items.length) return items.length - 1;
      return prev;
    });
  }, [items.length]);

  const loadPendingCredit = async (selectedCustomerId, selectedName) => {
    if (!selectedCustomerId) {
      setPendingCredit(null);
      setPendingPartial(null);
      return;
    }

    const requestId = ++creditRequestIdRef.current;
    setCreditLoading(true);

    try {
      const [creditData, partialData] = await Promise.all([
        fetchOpenCreditsForCustomer(selectedCustomerId, {
          customer_name: selectedName || "",
        }).catch(() => null),
        fetchCustomerPartialBalance({
          customer_id: selectedCustomerId,
          customer_name: selectedName || "",
        }).catch(() => null),
      ]);
      if (requestId !== creditRequestIdRef.current) return;

      if (creditData?.count > 0 && Number(creditData.total) > 0) {
        setPendingCredit(creditData);
        setDetailsCollapsed(false);
      } else {
        setPendingCredit(null);
      }

      if (partialData?.count > 0 && Number(partialData.total_remaining) > 0) {
        setPendingPartial(partialData);
        setDetailsCollapsed(false);
      } else {
        setPendingPartial(null);
      }
    } catch (error) {
      console.error(error);
      if (requestId !== creditRequestIdRef.current) return;
      setPendingCredit(null);
      setPendingPartial(null);
    } finally {
      if (requestId === creditRequestIdRef.current) {
        setCreditLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!customer_id) {
      creditRequestIdRef.current += 1;
      setPendingCredit(null);
      setPendingPartial(null);
      setCreditLoading(false);
      return;
    }

    loadPendingCredit(customer_id, customer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer_id]);

  const handleApplyPartialToBill = () => {
    if (!pendingPartial?.total_remaining) return;
    const balance = Number(pendingPartial.total_remaining);
    setCharges("otherCharges", balance.toFixed(2));

    const details = (pendingPartial.orders || [])
      .map((o) => {
        const dt = o.delivery_datetime
          ? formatDisplayDate(o.delivery_datetime)
          : `#${o.order_number}`;
        return `${dt} (Total ₹${Number(o.total_amount).toLocaleString("en-IN")}, Paid ₹${Number(o.paid_amount).toLocaleString("en-IN")}, Bal ₹${Number(o.remaining_amount).toLocaleString("en-IN")})`;
      })
      .join(" | ");

    setBillNotes(
      details ? `Prev. Balance: ${details}` : `Prev. Balance: ₹${balance}`
    );

    toast.success(
      "Balance added to bill",
      `₹${balance.toLocaleString("en-IN")} added as Previous Balance.`
    );
  };

  const handleClearPendingPartial = async () => {
    if (!customer_id || !pendingPartial?.count) return;

    setClearingPartial(true);
    try {
      const response = await clearCustomerPartialBalance({
        customer_id,
        customer_name: customer || "",
      });
      setPendingPartial(null);
      toast.success(
        "Balance settled",
        response.message || "Previous partial balance marked as paid."
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Could not settle partial balance. Try again.");
    } finally {
      setClearingPartial(false);
    }
  };

  const handleApplyCreditDiscount = () => {
    if (!pendingCredit?.total) return;
    setCharges("discount", Number(pendingCredit.total).toFixed(2));
    toast.success(
      "Discount applied",
      `₹${Number(pendingCredit.total).toFixed(2)} set as discount — you can still edit it.`
    );
  };

  const handleClearPendingCredit = async () => {
    if (!customer_id || !pendingCredit?.count) return;

    setClearingCredit(true);
    try {
      const response = await clearOpenCreditsForCustomer(customer_id, {
        customer_name: customer || "",
      });
      setPendingCredit(null);
      toast.success(
        "Credit cleared",
        response.message || "Open credit removed for this customer."
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Could not clear credit. Try again.");
    } finally {
      setClearingCredit(false);
    }
  };

  const itemsSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.total || 0), 0),
    [items]
  );

  const createCustomerFromForm = async () => {
    const response = await addCustomer({
      name: (customer || "").trim(),
      mobile: (mobile || "").trim() || "",
      address: "",
      notes: "",
    });

    return response.data;
  };

  const buildDishPayloadFromItem = (item) => {
    const dishName = item.dish_name?.trim();
    const variantName = item.variant_name?.trim() || "Regular";
    const price = Number(item.unit_price) || Number(item.total) || 0;

    if (!dishName) {
      throw new Error("Dish name is required");
    }

    if (price <= 0) {
      throw new Error("Add a price before saving this dish");
    }

    return {
      dish_name: dishName,
      category: "",
      variants: [
        {
          variant_name: variantName,
          price,
        },
      ],
    };
  };

  const applyCreatedDishToItem = (item, created) => {
    const matchedVariant =
      created.variants?.find(
        (v) =>
          v.variant_name?.toLowerCase() ===
          (item.variant_name?.trim() || "Regular").toLowerCase()
      ) || created.variants?.[0];

    return {
      ...item,
      dish_id: created.dish_id,
      dish_name: created.dish_name || item.dish_name,
      variant_id: matchedVariant?.variant_id || null,
      variant_name:
        matchedVariant?.variant_name || item.variant_name || "Regular",
      unit_price: Number(matchedVariant?.price ?? item.unit_price),
      total:
        Number(matchedVariant?.price ?? item.unit_price) *
        Number(item.quantity || 1),
      variants: created.variants || [],
      saveNewDish: false,
    };
  };

  const createDishFromItem = async (item) => {
    const response = await addDish(buildDishPayloadFromItem(item));
    return response.data;
  };

  const handleAddCustomerNow = async () => {
    if (!(customer || "").trim() || addingCustomer) return;

    try {
      setAddingCustomer(true);
      const created = await createCustomerFromForm();
      setCustomerId(created.customer_id);
      setSaveNewCustomer(false);
      toast.success(
        "Customer added",
        (mobile || "").trim()
          ? "Name and mobile saved."
          : "Customer saved with name only."
      );
    } catch (error) {
      console.error(error);
      toast.error(
        "Failed",
        error?.response?.data?.message || "Unable to add customer."
      );
    } finally {
      setAddingCustomer(false);
    }
  };

  const handleAddDishNow = async (index) => {
    const item = items[index];
    if (!item || addingDishIndex !== null) return;

    try {
      setAddingDishIndex(index);
      const created = await createDishFromItem(item);
      const nextItems = [...items];
      nextItems[index] = applyCreatedDishToItem(item, created);
      setItems(nextItems);
      toast.success("Dish added", "Dish and variant saved.");
    } catch (error) {
      console.error(error);
      toast.error(
        "Failed",
        error?.message ||
          error?.response?.data?.message ||
          "Unable to add dish."
      );
    } finally {
      setAddingDishIndex(null);
    }
  };

  const handleItemChange = (index, updatedItem) => {
    const updatedItems = [...items];
    updatedItems[index] = updatedItem;
    setItems(updatedItems);
  };

  const handleDeleteItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
    setActiveItemIndex((prev) => {
      if (prev == null) return null;
      if (items.length <= 1) return null;
      if (index === prev) return Math.max(0, prev - 1);
      if (index < prev) return prev - 1;
      return prev;
    });
  };

  const handleAddItem = () => {
    const nextIndex = items.length;
    addItem();
    setActiveItemIndex(nextIndex);

    setTimeout(() => {
      const el = scrollRef.current;
      if (!el) return;

      el.scrollTo({
        top: el.scrollHeight,
        behavior: "smooth",
      });
    }, 80);
  };

  const handlePreview = async () => {
    if (!canFinalize) return;

    const incompleteIndex = items.findIndex(
      (item) => !item.dish_name.trim() || Number(item.total) <= 0
    );

    if (incompleteIndex !== -1) {
      setActiveItemIndex(incompleteIndex);
      return toast.warning(
        "Incomplete Item",
        `Item #${incompleteIndex + 1} needs a dish name and amount.`
      );
    }

    try {
      setSubmitting(true);

      let resolvedCustomerId = customer_id || null;
      let resolvedItems = items.map((item) => ({ ...item }));
      let dishesCreated = false;

      if (
        saveNewCustomer &&
        (customer || "").trim() &&
        !resolvedCustomerId
      ) {
        try {
          const created = await createCustomerFromForm();
          resolvedCustomerId = created.customer_id;
          setCustomerId(created.customer_id);
        } catch (error) {
          console.error(error);
          toast.error(
            "Customer not saved",
            error?.response?.data?.message ||
              "Could not add customer. Order was not created."
          );
          return;
        }
      }

      for (let i = 0; i < resolvedItems.length; i++) {
        const item = resolvedItems[i];
        if (item.dish_id || item.saveNewDish === false) continue;
        if (!item.dish_name?.trim()) continue;

        try {
          const created = await createDishFromItem(item);
          resolvedItems[i] = applyCreatedDishToItem(item, created);
          dishesCreated = true;
        } catch (error) {
          console.error(error);
          toast.error(
            "Dish not saved",
            error?.message ||
              error?.response?.data?.message ||
              `Could not add dish "${item.dish_name}". Order was not created.`
          );
          return;
        }
      }

      if (dishesCreated) {
        setItems(resolvedItems);
      }

      const payload = {
        customer_id: resolvedCustomerId,
        customer_name: (customer || "").trim() || null,
        customer_mobile: (mobile || "").trim() || null,
        delivery_datetime: `${deliveryDate}T${deliveryTime}:00`,
        delivery_charge: Number(deliveryCharge),
        discount: Number(discount),
        other_charges: Number(otherCharges || 0),
        total_amount: Number(grandTotal),
        bill_notes: billNotes || "",
        items: resolvedItems.map((item) => ({
          dish_id: item.dish_id,
          variant_id: item.variant_id,
          dish_name: item.dish_name,
          variant_name: item.variant_name,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          total_price: Number(item.total),
        })),
      };

      if (isEditing) {
        const response = await updateOrder({
          order_id: editingOrderId,
          ...payload,
        });

        setBillData(response.data);
        setShowBillModal(true);
        setReturnToHistory(true);

        toast.success("Order Updated", "Updated bill is ready.");
        resetOrder();
        setSaveNewCustomer(true);
        setDetailsCollapsed(false);
        return;
      }

      const response = await addOrder(payload);

      setBillData(response.data);
      setShowBillModal(true);

      toast.success("Order Created", "Bill generated successfully.");
      resetOrder();
      setSaveNewCustomer(true);
      setDetailsCollapsed(false);
    } catch (error) {
      console.error(error);
      toast.error(
        "Failed",
        isEditing ? "Unable to update order." : "Unable to create order."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (isEditing) {
      resetOrder();
      navigate("/history");
      return;
    }
    navigate("/orders");
  };

  return (
    <div className="max-w-md mx-auto h-[calc(100dvh-4rem)] -mb-20 overflow-hidden bg-[#FAF8F5] flex flex-col">
      {/* Crisp Minimal Top Bar */}
      <header className="shrink-0 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/70 px-4 pt-safe pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back"
            className="press-scale w-10 h-10 rounded-xl bg-white border border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.05)] flex items-center justify-center text-stone-700 shrink-0"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-orange-600">
              {isEditing ? "Editing Order" : "Standard Bill"}
            </p>
            <h1 className="text-[1.18rem] font-bold text-stone-900 leading-tight truncate">
              {(customer || "").trim() || "New Order"}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddItem}
          className="press-scale shrink-0 h-9 px-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 text-[12.5px] font-bold flex items-center gap-1 active:bg-orange-100"
        >
          <Plus size={15} strokeWidth={2.6} />
          Item
        </button>
      </header>

      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-4 pt-3 pb-36 space-y-3.5"
      >
        {/* Unified Collapsible Customer & Delivery Card */}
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
                    ? (customer || "").trim() || "Walk-in Customer"
                    : "Customer & Delivery"}
                </p>
                {detailsCollapsed && (
                  <p className="text-[11px] text-stone-500 truncate">
                    {dateSummaryLabel}, {timeLabel}
                    {(mobile || "").trim() ? ` · ${mobile.trim()}` : ""}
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
              {/* Customer Name & Mobile */}
              <div className="space-y-2">
                <CustomerSearch
                  value={customer}
                  onChange={(value) => {
                    setCustomer(value);
                    setCustomerId(null);
                    setSaveNewCustomer(true);
                    setPendingCredit(null);
                    setPendingPartial(null);
                  }}
                  onSelect={(selected) => {
                    setCustomer(selected.name);
                    setCustomerId(selected.customer_id);
                    setMobile(selected.mobile || "");
                    setSaveNewCustomer(false);
                  }}
                />

                <div className="relative">
                  <Phone
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="Mobile number (optional)"
                    className={`${fieldClass} pl-9 pr-3`}
                  />
                </div>
              </div>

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
                        Apply as discount on this bill, then mark credit
                        cleared.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleApplyCreditDiscount}
                      className="press-scale flex-1 h-9 rounded-xl text-[12px] font-semibold text-white bg-orange-600 active:bg-orange-700"
                    >
                      Apply as discount
                    </button>
                    <button
                      type="button"
                      disabled={clearingCredit}
                      onClick={handleClearPendingCredit}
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

              {pendingPartial?.count > 0 && (
                <div className="rounded-xl border-2 border-blue-300 bg-blue-50/70 p-2.5 space-y-2">
                  <div className="flex items-start gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Wallet size={15} strokeWidth={2.4} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                        Pending partial balance
                      </p>
                      <p className="text-[14.5px] font-extrabold text-stone-900 leading-tight mt-0.5 tabular-nums">
                        ₹{Number(pendingPartial.total_remaining).toLocaleString("en-IN")}
                        <span className="ml-1.5 text-[11px] font-semibold text-blue-800/80">
                          ({pendingPartial.count}{" "}
                          {pendingPartial.count === 1 ? "bill" : "bills"})
                        </span>
                      </p>
                      <p className="text-[11px] text-blue-900/75 mt-0.5 leading-snug">
                        Add remaining balance to this bill, then mark settled.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleApplyPartialToBill}
                      className="press-scale flex-1 h-9 rounded-xl text-[12px] font-semibold text-white bg-blue-600 active:bg-blue-700"
                    >
                      Add to bill
                    </button>
                    <button
                      type="button"
                      disabled={clearingPartial}
                      onClick={handleClearPendingPartial}
                      className="press-scale flex-1 h-9 rounded-xl text-[12px] font-semibold text-blue-800 bg-white border border-blue-300 flex items-center justify-center gap-1 active:bg-blue-50 disabled:opacity-60"
                    >
                      {clearingPartial ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          Settling…
                        </>
                      ) : (
                        <>
                          <CheckCheck size={14} />
                          Mark settled
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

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
                    onClick={handleAddCustomerNow}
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

              {/* Divider + Delivery Strip */}
              <div className="pt-2.5 border-t border-stone-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-stone-400">
                    <CalendarDays size={12} className="text-orange-500" />
                    Delivery Slot
                  </span>
                  <div className="flex gap-1.5">
                    {[
                      { label: "Today", value: todayStr },
                      { label: "Tomorrow", value: tomorrowStr },
                    ].map((chip) => {
                      const active = deliveryDate === chip.value;
                      return (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => setDeliveryDate(chip.value)}
                          className={`press-scale px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                            active
                              ? "bg-orange-500 text-white"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-[1.2fr_0.95fr] gap-2">
                  <DateInput
                    value={deliveryDate}
                    onChange={setDeliveryDate}
                    placeholder="Select date"
                  />

                  <div className="relative">
                    <Clock
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
                    />
                    <select
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(e.target.value)}
                      className="w-full h-9 bg-stone-50 border border-stone-200 rounded-xl text-[13px] font-medium text-stone-900 pl-8 pr-2 appearance-none outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all"
                    >
                      {TIME_OPTIONS.map((time) => (
                        <option key={time.value} value={time.value}>
                          {time.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Order Items Workspace */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <ShoppingBag size={14} className="text-orange-600" />
              <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-stone-500">
                Dishes ({items.length})
              </h2>
            </div>

            {items.length > 0 && (
              <span className="text-[12px] font-bold text-stone-700 tabular-nums">
                Subtotal: ₹{itemsSubtotal.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          {items.length === 0 ? (
            <button
              type="button"
              onClick={handleAddItem}
              className="press-scale w-full bg-white border-2 border-dashed border-orange-300 rounded-2xl py-7 px-4 text-center flex flex-col items-center justify-center gap-2 active:bg-orange-50/60 transition-colors"
            >
              <span className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
                <Plus size={22} strokeWidth={2.5} />
              </span>
              <div>
                <p className="text-[14.5px] font-bold text-stone-900">
                  Add First Dish
                </p>
                <p className="text-[12px] text-stone-500 mt-0.5">
                  Search menu or type any custom item
                </p>
              </div>
            </button>
          ) : (
            <>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <OrderItemCard
                    key={index}
                    item={item}
                    index={index}
                    isActive={activeItemIndex === index}
                    onActivate={() => setActiveItemIndex(index)}
                    onChange={handleItemChange}
                    onDelete={handleDeleteItem}
                    onAddDishNow={handleAddDishNow}
                    addingDish={addingDishIndex === index}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddItem}
                className="press-scale w-full h-11 rounded-2xl border border-dashed border-orange-300 bg-orange-50/70 text-[13.5px] text-orange-600 font-bold flex items-center justify-center gap-1.5 active:bg-orange-100/70 transition-colors"
              >
                <Plus size={16} strokeWidth={2.6} />
                Add Another Dish
              </button>
            </>
          )}
        </section>

        {/* Previous Balance (if added from partial payment) */}
        {Number(otherCharges) > 0 && (
          <section className="bg-blue-50/80 border border-blue-200 rounded-2xl px-3.5 py-2.5 flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Previous Balance
              </p>
              {billNotes && (
                <p className="text-[11.5px] text-blue-900/80 mt-0.5 leading-snug">
                  {billNotes.replace(/^Prev\.\s*Balance:\s*/i, "")}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[14px] font-extrabold text-blue-900 tabular-nums">
                +₹{Number(otherCharges).toLocaleString("en-IN")}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCharges("otherCharges", 0);
                  setBillNotes("");
                }}
                className="press-scale text-[11px] font-semibold text-blue-700 bg-white border border-blue-200 rounded-lg px-2 py-1"
              >
                Remove
              </button>
            </div>
          </section>
        )}

        {/* Charges & Bill Summary Card */}
        <section className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_10px_rgba(28,25,23,0.04)] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.08em] text-stone-500">
              <Sparkles size={13} className="text-orange-500" />
              Delivery &amp; Discount
            </span>
          </div>

          {/* Quick Delivery Fee Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-medium text-stone-400 shrink-0 mr-0.5">
              Delivery:
            </span>
            {QUICK_DELIVERY_FEES.map((fee) => {
              const active = Number(deliveryCharge || 0) === fee;
              return (
                <button
                  key={fee}
                  type="button"
                  onClick={() => setCharges("deliveryCharge", String(fee))}
                  className={`press-scale shrink-0 h-7 px-2.5 rounded-full text-[11.5px] font-semibold tabular-nums transition-colors ${
                    active
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {fee === 0 ? "Free" : `₹${fee}`}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                Delivery Fee
              </span>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-xs font-semibold">
                  ₹
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  placeholder="0"
                  value={deliveryCharge || ""}
                  onChange={(e) => setCharges("deliveryCharge", e.target.value)}
                  className={`${fieldClass} pl-7 pr-2.5 tabular-nums`}
                />
              </div>
            </label>

            <label className="block">
              <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                Discount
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
                  onChange={(e) => setCharges("discount", e.target.value)}
                  className={`${fieldClass} pl-7 pr-2.5 tabular-nums`}
                />
              </div>
            </label>
          </div>

          {items.length > 0 && (
            <div className="pt-2.5 border-t border-dashed border-stone-200 space-y-1 text-[12.5px] tabular-nums">
              <div className="flex justify-between text-stone-500">
                <span>Items ({items.length})</span>
                <span className="font-semibold text-stone-700">
                  ₹{itemsSubtotal.toLocaleString("en-IN")}
                </span>
              </div>
              {Number(deliveryCharge) > 0 && (
                <div className="flex justify-between text-stone-500">
                  <span>Delivery</span>
                  <span className="font-semibold text-stone-700">
                    +₹{Number(deliveryCharge).toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              {Number(discount) > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discount</span>
                  <span>-₹{Number(discount).toLocaleString("en-IN")}</span>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Sleek Dark Floating Checkout Bar */}
      <div className="fixed bottom-16 left-0 right-0 z-40 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-2.5 pointer-events-auto">
          <div className="bg-stone-900 rounded-2xl shadow-[0_10px_28px_-6px_rgba(28,25,23,0.45)] px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                {items.length} {items.length === 1 ? "item" : "items"} · Total
              </p>
              <p className="text-[1.35rem] font-extrabold text-white leading-tight truncate tabular-nums">
                ₹
                {Number(grandTotal).toLocaleString("en-IN", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>

            <button
              type="button"
              onClick={handlePreview}
              disabled={!canFinalize}
              className={`press-scale shrink-0 h-11 rounded-xl px-5 text-[14px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                canFinalize
                  ? "bg-orange-500 text-white active:bg-orange-600 shadow-[0_4px_14px_rgba(249,115,22,0.45)]"
                  : "bg-stone-700 text-stone-400 cursor-not-allowed"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving
                </>
              ) : (
                <>
                  {isEditing ? "Update" : "Finalize"}
                  <ArrowRight size={16} strokeWidth={2.5} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <BillPreviewModal
        open={showBillModal}
        order={billData}
        onClose={() => {
          setShowBillModal(false);
          setBillData(null);

          if (returnToHistory) {
            setReturnToHistory(false);
            navigate("/history");
          }
        }}
      />
    </div>
  );
};

export default Orders;
