import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  createMonthlyTiffinBill,
  deleteMonthlyTiffinBill,
  fetchMonthlyTiffinBillById,
  fetchMonthlyTiffinBills,
  increaseMonthlyTiffinReminder,
  markMonthlyTiffinPaid,
  updateMonthlyTiffinBill,
} from "../../api/monthlyTiffinApi";
import { addCustomer } from "../../api/customerApi";
import CreateMonthlyTiffinView from "../../components/monthlyTiffin/CreateMonthlyTiffinView";
import MonthlyTiffinHistoryView from "../../components/monthlyTiffin/MonthlyTiffinHistoryView";
import MonthlyTiffinDetailView from "../../components/monthlyTiffin/MonthlyTiffinDetailView";
import TiffinBillPreviewModal from "../../components/monthlyTiffin/TiffinBillPreviewModal";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useToastStore } from "../../store/toastStore";
import {
  calcTiffinBill,
  monthRangeInputValues,
  normalizeTiffinDishes,
} from "../../utils/tiffinCalc";

const newLocalId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const emptyDish = () => ({
  localId: newLocalId(),
  dish_name: "",
  variant_name: "",
  quantity: "1",
  rate_per_day: "",
  delivery_charge: "",
});

const initialForm = () => {
  const range = monthRangeInputValues();
  return {
    customer_id: null,
    customer_name: "",
    customer_mobile: "",
    from_date: range.fromDate,
    to_date: range.toDate,
    discount: "",
  };
};

const toDateKey = (value) => String(value || "").slice(0, 10);

const numberInput = (value, blankZero = false) => {
  if (value == null || value === "") return "";
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  if (blankZero && n === 0) return "";
  return String(n);
};

const MonthlyTiffin = () => {
  const navigate = useNavigate();
  const toast = useToastStore();
  const [searchParams] = useSearchParams();
  const editBillId = searchParams.get("edit");
  const editFromHistory = searchParams.get("from") === "history";

  const [view, setView] = useState("create"); // create | history | detail

  const [form, setForm] = useState(initialForm);
  const [dishes, setDishes] = useState([emptyDish()]);
  const [activeDishIndex, setActiveDishIndex] = useState(0);
  const [excludedDates, setExcludedDates] = useState([]);
  const [saveNewCustomer, setSaveNewCustomer] = useState(true);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(Boolean(editBillId));
  const [editingBillId, setEditingBillId] = useState(editBillId);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editBillId));
  const [returnToHistory, setReturnToHistory] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [bills, setBills] = useState([]);
  const [listLoading, setListLoading] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [markingPaid, setMarkingPaid] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewBill, setPreviewBill] = useState(null);
  const [previewVariant, setPreviewVariant] = useState("bill");

  const isNewCustomerCandidate = Boolean(
    form.customer_name.trim() && !form.customer_id
  );

  const calc = useMemo(
    () =>
      calcTiffinBill({
        fromDate: form.from_date,
        toDate: form.to_date,
        dishes: dishes.map((d) => ({
          dish_name: d.dish_name,
          variant_name: d.variant_name,
          rate_per_day: d.rate_per_day,
          quantity: d.quantity,
          delivery_charge_per_day: d.delivery_charge,
        })),
        discount: form.discount,
        excludedDates,
      }),
    [form, dishes, excludedDates]
  );

  const updateForm = (patch) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if ("customer_id" in patch && patch.customer_id == null) {
        setSaveNewCustomer(true);
      }
      if (patch.customer_id) {
        setSaveNewCustomer(false);
      }
      return next;
    });
  };

  const resetCreateForm = () => {
    setForm(initialForm());
    setDishes([emptyDish()]);
    setActiveDishIndex(0);
    setExcludedDates([]);
    setSaveNewCustomer(true);
    setIsEditing(false);
    setEditingBillId(null);
  };

  const applyBillToForm = (bill) => {
    const dishesList = normalizeTiffinDishes(bill);
    setForm({
      customer_id: bill.customer_id || null,
      customer_name: bill.customer_name || "",
      customer_mobile: bill.customer_mobile || "",
      from_date: toDateKey(bill.from_date),
      to_date: toDateKey(bill.to_date),
      discount: numberInput(bill.discount, true),
    });
    setDishes(
      (dishesList.length ? dishesList : [{}]).map((dish) => ({
        localId: newLocalId(),
        dish_name: dish.dish_name || "",
        variant_name: dish.variant_name || "",
        quantity: numberInput(dish.quantity) || "1",
        rate_per_day: numberInput(dish.rate_per_day),
        delivery_charge: numberInput(
          dish.delivery_charge_per_day ?? dish.delivery_charge,
          true
        ),
      }))
    );
    setActiveDishIndex(0);
    setExcludedDates(
      (bill.excluded_dates || [])
        .map((row) => toDateKey(row?.excluded_date || row))
        .filter(Boolean)
    );
    setSaveNewCustomer(!bill.customer_id);
    setIsEditing(true);
    setEditingBillId(bill.bill_id);
    setView("create");
  };

  const handleAddDish = () => {
    const nextIdx = dishes.length;
    setDishes((prev) => [...prev, emptyDish()]);
    setActiveDishIndex(nextIdx);
  };

  const handleRemoveDish = (index) => {
    if (dishes.length <= 1) return;
    setDishes((prev) => prev.filter((_, i) => i !== index));
    setActiveDishIndex((prev) => {
      if (prev === index) return Math.max(0, prev - 1);
      if (index < prev) return prev - 1;
      return prev;
    });
  };

  useEffect(() => {
    if (!editBillId) return;

    const run = async () => {
      try {
        setLoadingEdit(true);
        const bill = await fetchMonthlyTiffinBillById(editBillId);
        if (!bill) {
          toast.error("Failed", "Unable to load bill for editing.");
          navigate("/history", { state: { tab: "monthly" } });
          return;
        }
        applyBillToForm(bill);
      } catch (error) {
        console.error(error);
        toast.error("Failed", "Unable to load bill for editing.");
        navigate("/history", { state: { tab: "monthly" } });
      } finally {
        setLoadingEdit(false);
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editBillId]);

  // Drop excluded dates that fall outside the bill range
  useEffect(() => {
    if (!form.from_date || !form.to_date) return;
    setExcludedDates((prev) =>
      prev.filter((d) => {
        const key = String(d).slice(0, 10);
        return key >= form.from_date && key <= form.to_date;
      })
    );
  }, [form.from_date, form.to_date]);

  useEffect(() => {
    if (view !== "history") return;

    const run = async () => {
      try {
        setListLoading(true);
        const data = await fetchMonthlyTiffinBills(debouncedSearch);
        setBills(data || []);
      } catch (error) {
        console.error(error);
        toast.error("Failed", "Unable to load tiffin bills.");
      } finally {
        setListLoading(false);
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, debouncedSearch]);

  useEffect(() => {
    if (view !== "detail" || !selectedId) return;

    const run = async () => {
      try {
        setDetailLoading(true);
        const data = await fetchMonthlyTiffinBillById(selectedId);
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

  const handleAddCustomerNow = async () => {
    if (!form.customer_name.trim() || addingCustomer) return;

    try {
      setAddingCustomer(true);
      const response = await addCustomer({
        name: form.customer_name.trim(),
        mobile: form.customer_mobile.trim() || "",
        address: "",
        notes: "",
      });
      const created = response.data;
      updateForm({
        customer_id: created.customer_id,
        customer_name: created.name || form.customer_name,
        customer_mobile: created.mobile || form.customer_mobile,
      });
      setSaveNewCustomer(false);
      toast.success(
        "Customer added",
        form.customer_mobile.trim()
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

  const validateForm = () => {
    if (!form.customer_name.trim()) {
      toast.warning("Missing", "Customer name is required.");
      return false;
    }
    if (!form.from_date || !form.to_date) {
      toast.warning("Missing", "From and To dates are required.");
      return false;
    }
    if (form.to_date < form.from_date) {
      toast.warning("Invalid", "To date must be on or after From date.");
      return false;
    }

    for (let i = 0; i < dishes.length; i += 1) {
      const dish = dishes[i];
      if (!dish.dish_name.trim()) {
        setActiveDishIndex(i);
        toast.warning("Missing", `Dish ${i + 1}: name is required.`);
        return false;
      }
      if (!(Number(dish.quantity) > 0)) {
        setActiveDishIndex(i);
        toast.warning("Missing", `Dish ${i + 1}: quantity must be > 0.`);
        return false;
      }
      if (!(Number(dish.rate_per_day) > 0)) {
        setActiveDishIndex(i);
        toast.warning("Missing", `Dish ${i + 1}: rate/day must be > 0.`);
        return false;
      }
    }

    if (calc.billableDays <= 0) {
      toast.warning("Invalid", "Billable days must be at least 1.");
      return false;
    }

    return true;
  };

  const ensureCustomerId = async () => {
    let customerId = form.customer_id;

    if (!customerId && saveNewCustomer && form.customer_name.trim()) {
      const response = await addCustomer({
        name: form.customer_name.trim(),
        mobile: form.customer_mobile.trim() || "",
        address: "",
        notes: "",
      });
      customerId = response.data.customer_id;
      updateForm({ customer_id: customerId });
      setSaveNewCustomer(false);
    }

    return customerId;
  };

  const handlePreviewCreate = async () => {
    if (!validateForm() || submitting) return;

    try {
      setSubmitting(true);

      const customerId = await ensureCustomerId();

      const dishesPayload = dishes.map((d) => ({
        dish_name: d.dish_name.trim(),
        variant_name: d.variant_name.trim() || "",
        quantity: Number(d.quantity) || 1,
        rate_per_day: Number(d.rate_per_day),
        delivery_charge_per_day: Number(d.delivery_charge) || 0,
      }));

      const excludedPayload = (excludedDates || [])
        .filter(Boolean)
        .map((date) => ({
          excluded_date: String(date).slice(0, 10),
          reason: "",
        }));

      const payload = {
        customer_id: customerId || null,
        customer_name: form.customer_name.trim(),
        customer_mobile: form.customer_mobile.trim() || "",
        from_date: form.from_date,
        to_date: form.to_date,
        dishes: dishesPayload,
        discount: Number(form.discount) || 0,
        total_amount: calc.grandTotal,
        excluded_dates: excludedPayload,
      };

      if (isEditing && editingBillId) {
        await updateMonthlyTiffinBill({
          ...payload,
          bill_id: editingBillId,
        });

        setPreviewBill({
          ...payload,
          bill_id: editingBillId,
          excluded_dates: excludedPayload,
        });
        setPreviewVariant("bill");
        setPreviewOpen(true);
        toast.success("Updated", "Monthly tiffin bill updated.");
        setReturnToHistory(editFromHistory);
        resetCreateForm();
        return;
      }

      const response = await createMonthlyTiffinBill(payload);
      const billId = response?.data?.bill_id;

      const preview = {
        ...payload,
        bill_id: billId,
        excluded_dates: excludedPayload,
      };

      setPreviewBill(preview);
      setPreviewVariant("bill");
      setPreviewOpen(true);
      toast.success("Created", "Monthly tiffin bill saved.");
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
    setBills((prev) =>
      prev.map((bill) =>
        bill.bill_id === bill_id ? { ...bill, ...patch } : bill
      )
    );
    setPreviewBill((prev) =>
      prev?.bill_id === bill_id ? { ...prev, ...patch } : prev
    );
  };

  const handleMarkPaid = () => {
    if (!detail?.bill_id || markingPaid || detail.is_paid) return;

    toast.confirm({
      title: "Mark as Paid?",
      message: "This will mark the tiffin bill as paid.",
      confirmLabel: "Mark Paid",
      cancelLabel: "Cancel",
      onConfirm: async () => {
        try {
          setMarkingPaid(true);
          await markMonthlyTiffinPaid(detail.bill_id);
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
      const response = await increaseMonthlyTiffinReminder(detail.bill_id);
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
      message: "This monthly tiffin bill will be removed permanently.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      onConfirm: async () => {
        try {
          setDeleting(true);
          await deleteMonthlyTiffinBill(detail.bill_id);
          toast.success("Deleted", "Monthly tiffin bill removed.");
          setDetail(null);
          setSelectedId(null);
          setView("history");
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

  const headerMeta = (() => {
    if (view === "create") {
      return {
        eyebrow: isEditing ? "Editing Tiffin Bill" : "Monthly Tiffin",
        title: form.customer_name.trim() || "New Tiffin Bill",
        back: () => {
          if (isEditing) {
            resetCreateForm();
            if (editFromHistory) {
              navigate("/history", { state: { tab: "monthly" } });
              return;
            }
            setView("history");
            return;
          }
          navigate("/orders");
        },
      };
    }
    if (view === "history") {
      return {
        eyebrow: "Monthly Tiffin",
        title: "Tiffin History",
        back: () => setView("create"),
      };
    }
    if (view === "detail") {
      return {
        eyebrow: "Tiffin Bill",
        title: detail?.customer_name || "Bill Details",
        back: () => {
          setSelectedId(null);
          setDetail(null);
          setView("history");
        },
      };
    }
    return {
      eyebrow: "Monthly Tiffin",
      title: "Tiffin Bill",
      back: () => navigate("/orders"),
    };
  })();

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      {/* Minimal Crisp Top Bar */}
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
        <CreateMonthlyTiffinView
          form={form}
          onFormChange={updateForm}
          dishes={dishes}
          activeDishIndex={activeDishIndex}
          onActivateDish={setActiveDishIndex}
          onAddDish={handleAddDish}
          onUpdateDish={(index, patch) =>
            setDishes((prev) =>
              prev.map((row, i) => (i === index ? { ...row, ...patch } : row))
            )
          }
          onRemoveDish={handleRemoveDish}
          excludedDates={excludedDates}
          onExcludedDatesChange={setExcludedDates}
          calc={calc}
          isNewCustomerCandidate={isNewCustomerCandidate}
          saveNewCustomer={saveNewCustomer}
          setSaveNewCustomer={setSaveNewCustomer}
          addingCustomer={addingCustomer}
          onAddCustomerNow={handleAddCustomerNow}
          submitting={submitting}
          onPreview={handlePreviewCreate}
          isEditing={isEditing}
        />
      )}

      {view === "history" && (
        <MonthlyTiffinHistoryView
          search={search}
          onSearchChange={setSearch}
          bills={bills}
          loading={listLoading}
          onSelect={(billId) => {
            setSelectedId(billId);
            setView("detail");
          }}
        />
      )}

      {view === "detail" && (
        <MonthlyTiffinDetailView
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

      <TiffinBillPreviewModal
        open={previewOpen}
        bill={previewBill}
        variant={previewVariant}
        onClose={() => {
          setPreviewOpen(false);
          setPreviewBill(null);
          setPreviewVariant("bill");
          if (returnToHistory) {
            setReturnToHistory(false);
            navigate("/history", { state: { tab: "monthly" } });
          }
        }}
      />
    </div>
  );
};

export default MonthlyTiffin;
