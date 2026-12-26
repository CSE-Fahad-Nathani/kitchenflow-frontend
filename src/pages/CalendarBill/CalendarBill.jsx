import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  createCalendarBill,
  deleteCalendarBill,
  fetchCalendarBillById,
  increaseCalendarBillReminder,
  markCalendarBillPaid,
  updateCalendarBill,
} from "../../api/calendarBillApi";
import {
  clearOpenCreditsForCustomer,
  fetchOpenCreditsForCustomer,
} from "../../api/customerCreditApi";
import { addCustomer } from "../../api/customerApi";
import CreateCalendarBillView from "../../components/calendarBill/CreateCalendarBillView";
import CalendarBillDetailView from "../../components/calendarBill/CalendarBillDetailView";
import CalendarBillPreviewModal from "../../components/calendarBill/CalendarBillPreviewModal";
import { useToastStore } from "../../store/toastStore";
import {
  calcCalendarBill,
  normalizeDates,
} from "../../utils/calendarBillCalc";

const newLocalId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const emptyDish = () => ({
  localId: newLocalId(),
  dish_name: "",
  rate_per_day: "",
  quantity: "1",
  delivery_charge_per_day: "",
  dates: [],
});

const initialCustomer = () => ({
  customer_id: null,
  customer_name: "",
  customer_mobile: "",
});

const numberInput = (value, blankZero = false) => {
  if (value == null || value === "") return "";
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  if (blankZero && n === 0) return "";
  return String(n);
};

const CalendarBill = () => {
  const navigate = useNavigate();
  const toast = useToastStore();
  const [searchParams] = useSearchParams();
  const editBillId = searchParams.get("edit");
  const editFromHistory = searchParams.get("from") === "history";

  const [view, setView] = useState("create");

  const [customer, setCustomer] = useState(initialCustomer);
  const [discount, setDiscount] = useState("");
  const [dishes, setDishes] = useState(() => [emptyDish()]);
  const [activeDishIndex, setActiveDishIndex] = useState(0);
  const [showDates, setShowDates] = useState(true);
  const [saveNewCustomer, setSaveNewCustomer] = useState(true);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(Boolean(editBillId));
  const [editingBillId, setEditingBillId] = useState(editBillId);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editBillId));
  const [returnToHistory, setReturnToHistory] = useState(false);

  const [pendingCredit, setPendingCredit] = useState(null);
  const [creditLoading, setCreditLoading] = useState(false);
  const [clearingCredit, setClearingCredit] = useState(false);
  const creditRequestIdRef = useRef(0);

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [markingPaid, setMarkingPaid] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewBill, setPreviewBill] = useState(null);
  const [previewVariant, setPreviewVariant] = useState("bill");

  const isNewCustomerCandidate = Boolean(
    (customer.customer_name || "").trim() && !customer.customer_id
  );

  const calc = useMemo(
    () => calcCalendarBill(dishes, discount),
    [dishes, discount]
  );

  const loadPendingCredit = async (selectedCustomerId, selectedName) => {
    if (!selectedCustomerId) {
      setPendingCredit(null);
      return;
    }

    const requestId = ++creditRequestIdRef.current;
    setCreditLoading(true);

    try {
      const data = await fetchOpenCreditsForCustomer(selectedCustomerId, {
        customer_name: selectedName || "",
      });
      if (requestId !== creditRequestIdRef.current) return;

      if (data?.count > 0 && Number(data.total) > 0) {
        setPendingCredit(data);
      } else {
        setPendingCredit(null);
      }
    } catch (error) {
      console.error(error);
      if (requestId !== creditRequestIdRef.current) return;
      setPendingCredit(null);
    } finally {
      if (requestId === creditRequestIdRef.current) {
        setCreditLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!customer.customer_id) {
      creditRequestIdRef.current += 1;
      setPendingCredit(null);
      setCreditLoading(false);
      return;
    }

    loadPendingCredit(customer.customer_id, customer.customer_name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer.customer_id]);

  const handleApplyCreditDiscount = () => {
    if (!pendingCredit?.total) return;
    setDiscount(Number(pendingCredit.total).toFixed(2));
    toast.success(
      "Discount applied",
      `₹${Number(pendingCredit.total).toFixed(2)} set as discount — you can still edit it.`
    );
  };

  const handleClearPendingCredit = async () => {
    if (!customer.customer_id || !pendingCredit?.count) return;

    setClearingCredit(true);
    try {
      const response = await clearOpenCreditsForCustomer(customer.customer_id, {
        customer_name: customer.customer_name || "",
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

  const updateCustomer = (patch) => {
    setCustomer((prev) => {
      const next = { ...prev, ...patch };
      if ("customer_id" in patch && patch.customer_id == null) {
        setSaveNewCustomer(true);
        setPendingCredit(null);
      }
      if (patch.customer_id) {
        setSaveNewCustomer(false);
      }
      return next;
    });
  };

  const resetCreateForm = () => {
    setCustomer(initialCustomer());
    setDiscount("");
    setDishes([emptyDish()]);
    setActiveDishIndex(0);
    setShowDates(true);
    setSaveNewCustomer(true);
    setPendingCredit(null);
    setIsEditing(false);
    setEditingBillId(null);
  };

  const applyBillToForm = (bill) => {
    const loadedDishes = (bill.dishes || []).map((dish) => ({
      localId: newLocalId(),
      dish_name: dish.dish_name || "",
      rate_per_day: numberInput(dish.rate_per_day),
      quantity: numberInput(dish.quantity) || "1",
      delivery_charge_per_day: numberInput(dish.delivery_charge_per_day, true),
      dates: normalizeDates(dish.dates || []),
    }));

    setCustomer({
      customer_id: bill.customer_id || null,
      customer_name: bill.customer_name || "",
      customer_mobile: bill.customer_mobile || "",
    });
    setDiscount(numberInput(bill.discount, true));
    setDishes(loadedDishes.length ? loadedDishes : [emptyDish()]);
    setActiveDishIndex(0);
    setShowDates(bill.show_dates !== false);
    setSaveNewCustomer(!bill.customer_id);
    setIsEditing(true);
    setEditingBillId(bill.bill_id);
    setView("create");
  };

  useEffect(() => {
    if (!editBillId) return;

    const run = async () => {
      try {
        setLoadingEdit(true);
        const bill = await fetchCalendarBillById(editBillId);
        if (!bill) {
          toast.error("Failed", "Unable to load bill for editing.");
          navigate("/history", { state: { tab: "calendar" } });
          return;
        }
        applyBillToForm(bill);
      } catch (error) {
        console.error(error);
        toast.error("Failed", "Unable to load bill for editing.");
        navigate("/history", { state: { tab: "calendar" } });
      } finally {
        setLoadingEdit(false);
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editBillId]);

  useEffect(() => {
    if (view !== "detail" || !selectedId) return;

    const run = async () => {
      try {
        setDetailLoading(true);
        const data = await fetchCalendarBillById(selectedId);
        setDetail(data);
      } catch (error) {
        console.error(error);
        toast.error("Failed", "Unable to load bill.");
        setDetail(null);
      } finally {
        setDetailLoading(false);
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, selectedId]);

  const handleAddDish = () => {
    const nextIdx = dishes.length;
    setDishes((prev) => [...prev, emptyDish()]);
    setActiveDishIndex(nextIdx);
  };

  const handleUpdateDish = (index, patch) => {
    setDishes((prev) =>
      prev.map((dish, i) => {
        if (i !== index) return dish;
        const next = { ...dish, ...patch };
        if (patch.dates) next.dates = normalizeDates(patch.dates);
        return next;
      })
    );
  };

  const handleRemoveDish = (index) => {
    setDishes((prev) => prev.filter((_, i) => i !== index));
    setActiveDishIndex((prev) => {
      if (prev === index) return Math.max(0, prev - 1);
      if (index < prev) return prev - 1;
      return prev;
    });
  };

  const validateForm = () => {
    if (!(customer.customer_name || "").trim()) {
      toast.warning("Missing", "Customer name is required.");
      return false;
    }
    if (dishes.length === 0) {
      toast.warning("Missing", "Add at least one dish.");
      return false;
    }

    for (let i = 0; i < dishes.length; i++) {
      const dish = dishes[i];
      if (!dish.dish_name?.trim()) {
        setActiveDishIndex(i);
        toast.warning("Missing", `Enter a name for dish ${i + 1}.`);
        return false;
      }
      if (!(Number(dish.rate_per_day) > 0)) {
        setActiveDishIndex(i);
        toast.warning("Missing", `Dish ${i + 1} needs a price/day > 0.`);
        return false;
      }
      if (!(Number(dish.quantity) > 0)) {
        setActiveDishIndex(i);
        toast.warning("Missing", `Dish ${i + 1} needs quantity/day > 0.`);
        return false;
      }
      if (!dish.dates?.length) {
        setActiveDishIndex(i);
        toast.warning("Missing", `Select dates for dish ${i + 1}.`);
        return false;
      }
    }

    if (calc.grandTotal <= 0) {
      toast.warning("Invalid", "Grand total must be greater than 0.");
      return false;
    }

    return true;
  };

  const ensureCustomerId = async () => {
    let customerId = customer.customer_id;

    if (
      !customerId &&
      saveNewCustomer &&
      (customer.customer_name || "").trim()
    ) {
      const response = await addCustomer({
        name: customer.customer_name.trim(),
        mobile: (customer.customer_mobile || "").trim() || "",
        address: "",
        notes: "",
      });
      customerId = response.data.customer_id;
      updateCustomer({ customer_id: customerId });
      setSaveNewCustomer(false);
    }

    return customerId;
  };

  const handlePreviewCreate = async () => {
    if (!validateForm() || submitting) return;

    try {
      setSubmitting(true);

      const customerId = await ensureCustomerId();

      const dishesPayload = dishes.map((dish) => ({
        dish_name: dish.dish_name.trim(),
        rate_per_day: Number(dish.rate_per_day) || 0,
        quantity: Number(dish.quantity) || 1,
        delivery_charge_per_day: Number(dish.delivery_charge_per_day) || 0,
        dates: normalizeDates(dish.dates),
      }));

      const payload = {
        customer_id: customerId || null,
        customer_name: customer.customer_name.trim(),
        customer_mobile: (customer.customer_mobile || "").trim() || "",
        show_dates: Boolean(showDates),
        discount: Number(discount) || 0,
        total_amount: calc.grandTotal,
        dishes: dishesPayload,
      };

      if (isEditing && editingBillId) {
        await updateCalendarBill({
          ...payload,
          bill_id: editingBillId,
        });

        setPreviewBill({
          ...payload,
          bill_id: editingBillId,
        });
        setPreviewVariant("bill");
        setPreviewOpen(true);
        toast.success("Updated", "Calendar bill updated.");
        setReturnToHistory(editFromHistory);
        resetCreateForm();
        return;
      }

      const response = await createCalendarBill(payload);
      const billId = response?.data?.bill_id;

      setPreviewBill({
        ...payload,
        bill_id: billId,
      });
      setPreviewVariant("bill");
      setPreviewOpen(true);
      toast.success("Created", "Calendar bill saved.");
      resetCreateForm();
    } catch (error) {
      console.error(error);
      toast.error(
        "Failed",
        error?.response?.data?.message ||
          (isEditing ? "Unable to update bill." : "Unable to create bill.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const syncBillPayment = (bill_id, patch) => {
    setDetail((prev) =>
      prev?.bill_id === bill_id ? { ...prev, ...patch } : prev
    );
    setPreviewBill((prev) =>
      prev?.bill_id === bill_id ? { ...prev, ...patch } : prev
    );
  };

  const handleMarkPaid = () => {
    if (!detail?.bill_id || markingPaid || detail.is_paid) return;

    toast.confirm({
      title: "Mark as Paid?",
      message: "This will mark the calendar bill as paid.",
      confirmLabel: "Mark Paid",
      cancelLabel: "Cancel",
      onConfirm: async () => {
        try {
          setMarkingPaid(true);
          await markCalendarBillPaid(detail.bill_id);
          syncBillPayment(detail.bill_id, { is_paid: true });
          toast.success("Marked Paid", "Payment updated successfully.");
        } catch (error) {
          console.error(error);
          toast.error("Failed", "Unable to update payment.");
        } finally {
          setMarkingPaid(false);
        }
      },
    });
  };

  const handleReminder = async () => {
    if (!detail?.bill_id) return;

    try {
      const response = await increaseCalendarBillReminder(detail.bill_id);
      const reminder_count = response.data.reminder_count;
      const updated = { ...detail, reminder_count };
      syncBillPayment(detail.bill_id, { reminder_count });
      setPreviewBill(updated);
      setPreviewVariant("reminder");
      setPreviewOpen(true);
      toast.success(
        "Reminder ready",
        `Reminder #${reminder_count} — download or copy to send.`
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to update reminder.");
    }
  };

  const handleDelete = () => {
    if (!detail?.bill_id || deleting) return;

    toast.confirm({
      title: "Delete bill?",
      message: "This calendar bill will be removed permanently.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      onConfirm: async () => {
        try {
          setDeleting(true);
          await deleteCalendarBill(detail.bill_id);
          toast.success("Deleted", "Calendar bill removed.");
          setDetail(null);
          setSelectedId(null);
          setView("create");
        } catch (error) {
          console.error(error);
          toast.error(
            "Failed",
            error?.response?.data?.message || "Unable to delete bill."
          );
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  const headerMeta =
    view === "detail"
      ? {
          eyebrow: "Calendar Bill",
          title: detail?.customer_name || "Bill Details",
          back: () => {
            setSelectedId(null);
            setDetail(null);
            setView("create");
          },
        }
      : {
          eyebrow: isEditing ? "Editing Calendar Bill" : "Calendar Bill",
          title: (customer.customer_name || "").trim() || "New Calendar Bill",
          back: () => {
            if (isEditing) {
              resetCreateForm();
              if (editFromHistory) {
                navigate("/history", { state: { tab: "calendar" } });
                return;
              }
              setView("create");
              return;
            }
            navigate("/orders");
          },
        };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/70 px-4 pt-safe pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={headerMeta.back}
            aria-label="Back"
            className="press-scale w-10 h-10 rounded-xl bg-white border border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.05)] flex items-center justify-center text-stone-700 shrink-0"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-orange-600">
              {headerMeta.eyebrow}
            </p>
            <h1 className="text-[1.18rem] font-bold text-stone-900 leading-tight truncate">
              {headerMeta.title}
            </h1>
          </div>
        </div>

        {view === "create" && (
          <button
            type="button"
            onClick={handleAddDish}
            className="press-scale shrink-0 h-9 px-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 text-[12.5px] font-bold flex items-center gap-1 active:bg-orange-100"
          >
            <Plus size={15} strokeWidth={2.6} />
            Dish
          </button>
        )}
      </header>

      {loadingEdit ? (
        <div className="px-4 py-16 flex justify-center text-stone-400">
          <Loader2 size={28} className="animate-spin" />
        </div>
      ) : view === "create" && (
        <CreateCalendarBillView
          customer={customer}
          onCustomerChange={updateCustomer}
          discount={discount}
          onDiscountChange={setDiscount}
          dishes={dishes}
          activeDishIndex={activeDishIndex}
          onActivateDish={setActiveDishIndex}
          onAddDish={handleAddDish}
          onUpdateDish={handleUpdateDish}
          onRemoveDish={handleRemoveDish}
          calc={calc}
          showDates={showDates}
          onShowDatesChange={setShowDates}
          isNewCustomerCandidate={isNewCustomerCandidate}
          saveNewCustomer={saveNewCustomer}
          setSaveNewCustomer={setSaveNewCustomer}
          addingCustomer={addingCustomer}
          onAddCustomerNow={async () => {
            if (!(customer.customer_name || "").trim() || addingCustomer) return;
            try {
              setAddingCustomer(true);
              await ensureCustomerId();
              toast.success("Customer added", "Saved for this bill.");
            } catch (error) {
              console.error(error);
              toast.error(
                "Failed",
                error?.response?.data?.message || "Unable to add customer."
              );
            } finally {
              setAddingCustomer(false);
            }
          }}
          pendingCredit={pendingCredit}
          creditLoading={creditLoading}
          clearingCredit={clearingCredit}
          onApplyCreditDiscount={handleApplyCreditDiscount}
          onClearPendingCredit={handleClearPendingCredit}
          submitting={submitting}
          onPreview={handlePreviewCreate}
          isEditing={isEditing}
        />
      )}

      {view === "detail" && (
        <CalendarBillDetailView
          loading={detailLoading}
          bill={detail}
          deleting={deleting}
          markingPaid={markingPaid}
          onPreview={() => {
            setPreviewBill(detail);
            setPreviewVariant("bill");
            setPreviewOpen(true);
          }}
          onMarkPaid={handleMarkPaid}
          onReminder={handleReminder}
          onDelete={handleDelete}
          onEdit={() => {
            if (!detail) return;
            applyBillToForm(detail);
          }}
        />
      )}

      <CalendarBillPreviewModal
        open={previewOpen}
        bill={previewBill}
        variant={previewVariant}
        onClose={() => {
          setPreviewOpen(false);
          setPreviewBill(null);
          setPreviewVariant("bill");
          if (returnToHistory) {
            setReturnToHistory(false);
            navigate("/history", { state: { tab: "calendar" } });
          }
        }}
      />
    </div>
  );
};

export default CalendarBill;
