import { useRef, useState } from "react";
import {
  X,
  Download,
  Image as ImageIcon,
  FileText,
  Copy,
  Loader2,
  ChevronUp,
} from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { useToastStore } from "../../store/toastStore";
import { formatShortDate } from "../../utils/formatDate";
import {
  buildCalendarBillText,
  calcCalendarBill,
  calcDishTotals,
  groupDatesByMonth,
} from "../../utils/calendarBillCalc";

const formatMoney = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const FONT_STACK =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

const MONTH_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Compact month lines: "August: 1, 2, 5" (year only if spanning years). */
const formatDateGroups = (dates = []) => {
  const groups = groupDatesByMonth(dates);
  if (groups.length === 0) return [];
  const years = new Set(groups.map((g) => g.key.slice(0, 4)));
  const includeYear = years.size > 1;

  return groups.map((g) => {
    const [y, m] = g.key.split("-").map(Number);
    const label = includeYear
      ? `${MONTH_FULL[m - 1]} ${y}`
      : MONTH_FULL[m - 1];
    return { key: g.key, text: `${label}: ${g.days.join(", ")}` };
  });
};

/** hex-only styles — html2canvas cannot parse Tailwind v4 oklch() colors */
const s = {
  captureWrap: {
    backgroundColor: "#ffffff",
    padding: "4px",
    width: "100%",
    maxWidth: "348px",
    margin: "0 auto",
    boxSizing: "border-box",
  },
  billNormal: {
    backgroundColor: "#ffffff",
    width: "100%",
    fontFamily: FONT_STACK,
    color: "#111827",
    boxSizing: "border-box",
    overflow: "hidden",
    border: "2px solid #d6d3d1",
    borderRadius: "10px",
  },
  billReminder: {
    backgroundColor: "#ffffff",
    width: "100%",
    fontFamily: FONT_STACK,
    color: "#111827",
    boxSizing: "border-box",
    overflow: "hidden",
    border: "3px solid #dc2626",
    borderRadius: "10px",
  },
  reminderTopStrip: {
    backgroundColor: "#dc2626",
    color: "#ffffff",
    padding: "10px 16px",
    textAlign: "center",
    fontSize: "12px",
    fontWeight: 800,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },
  inner: {
    padding: "20px 18px 18px",
    boxSizing: "border-box",
  },
  center: { textAlign: "center" },
  title: {
    margin: 0,
    fontSize: "21px",
    fontWeight: 700,
    color: "#111827",
    letterSpacing: "-0.02em",
  },
  subtitle: {
    margin: "3px 0 0",
    fontSize: "12px",
    color: "#6b7280",
  },
  badgeNormal: {
    margin: "7px 0 0",
    fontSize: "11px",
    fontWeight: 600,
    color: "#f97316",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  badgeReminder: {
    margin: "7px 0 0",
    fontSize: "11px",
    fontWeight: 600,
    color: "#dc2626",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  divider: {
    borderTop: "1px dashed #d1d5db",
    margin: "12px 0",
  },
  hairline: {
    borderTop: "1px solid #f3f4f6",
    margin: "5px 0",
  },
  dividerSolid: {
    borderTop: "1px solid #e5e7eb",
    margin: "8px 0 0",
    paddingTop: "10px",
  },
  metaBox: {
    backgroundColor: "#f9fafb",
    border: "1px solid #f3f4f6",
    borderRadius: "10px",
    padding: "9px 11px 4px",
    fontSize: "12.5px",
    color: "#374151",
  },
  meta: { fontSize: "12.5px", color: "#374151" },
  row: {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    marginBottom: "5px",
  },
  label: { color: "#6b7280" },
  value: { fontWeight: 600, color: "#111827", textAlign: "right" },
  valuePlain: { color: "#111827", textAlign: "right" },
  valueDiscount: { fontWeight: 600, color: "#16a34a", textAlign: "right" },
  dishBlock: {
    padding: "4px 0",
  },
  dishTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: "8px",
    marginBottom: "2px",
  },
  dishHeading: {
    margin: 0,
    fontSize: "12.5px",
    fontWeight: 700,
    color: "#111827",
    minWidth: 0,
    flex: 1,
  },
  dishAmt: {
    margin: 0,
    fontSize: "13px",
    fontWeight: 700,
    color: "#111827",
    whiteSpace: "nowrap",
  },
  itemLine: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: "8px",
    marginTop: "1px",
    paddingLeft: "10px",
  },
  itemLeft: {
    margin: 0,
    fontSize: "11px",
    color: "#6b7280",
    lineHeight: 1.3,
    minWidth: 0,
    flex: 1,
  },
  itemRight: {
    margin: 0,
    fontSize: "11px",
    fontWeight: 500,
    color: "#9ca3af",
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  dateLine: {
    margin: "2px 0 0",
    paddingLeft: "10px",
    fontSize: "10.5px",
    color: "#6b7280",
    lineHeight: 1.4,
  },
  dateMonth: {
    fontWeight: 700,
    color: "#374151",
  },
  totalLabel: {
    fontSize: "15.5px",
    fontWeight: 700,
    color: "#111827",
  },
  totalValueNormal: {
    fontSize: "19px",
    fontWeight: 700,
    color: "#f97316",
  },
  totalValueReminder: {
    fontSize: "19px",
    fontWeight: 700,
    color: "#dc2626",
  },
  footer: {
    margin: 0,
    textAlign: "center",
    fontSize: "11px",
    color: "#9ca3af",
    lineHeight: 1.55,
  },
  paidNote: {
    margin: "12px 0 0",
    padding: "8px 10px",
    backgroundColor: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: "8px",
    textAlign: "center",
    fontSize: "12px",
    fontWeight: 700,
    color: "#b91c1c",
    lineHeight: 1.45,
  },
};

const CalendarBillPreviewModal = ({ open, bill, onClose, variant = "bill" }) => {
  const toast = useToastStore();
  const billRef = useRef(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [exporting, setExporting] = useState(null);

  if (!open || !bill) return null;

  const isReminder = variant === "reminder";
  const reminderCount = Number(bill.reminder_count || 0);
  const dishes = bill.dishes || [];
  const calc = calcCalendarBill(dishes, bill.discount);
  const grandTotal = Number(bill.total_amount ?? calc.grandTotal);
  const discount = Number(bill.discount ?? calc.discount) || 0;
  const showDates = Boolean(bill.show_dates);

  const fileBase = isReminder
    ? `Arefas-Kitchen-Calendar-Reminder-${bill.customer_name || "bill"}-${reminderCount}`
    : `Arefas-Kitchen-Calendar-${bill.customer_name || "bill"}`;

  const captureBill = async () => {
    const node = billRef.current;
    if (!node) throw new Error("Bill not ready");

    return html2canvas(node, {
      scale: 4,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      onclone: (doc, cloned) => {
        doc
          .querySelectorAll('style, link[rel="stylesheet"]')
          .forEach((el) => el.remove());

        cloned.style.color = "#111827";
        cloned.style.backgroundColor = "#ffffff";
        cloned.style.fontFamily = FONT_STACK;
      },
    });
  };

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadImage = async () => {
    try {
      setExporting("image");
      setShowDownloadMenu(false);
      const canvas = await captureBill();
      await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error("Failed to create image"));
            return;
          }
          downloadBlob(blob, `${fileBase}.png`);
          resolve();
        }, "image/png");
      });
      toast.success(
        "Downloaded",
        isReminder ? "Reminder saved as image." : "Bill saved as image."
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to download image.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setExporting("pdf");
      setShowDownloadMenu(false);
      const canvas = await captureBill();
      const imgData = canvas.toDataURL("image/png");
      const pdfWidth = 80;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      const pdf = new jsPDF({
        orientation: pdfHeight > pdfWidth ? "portrait" : "landscape",
        unit: "mm",
        format: [pdfWidth, pdfHeight],
      });
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${fileBase}.pdf`);
      toast.success(
        "Downloaded",
        isReminder ? "Reminder saved as PDF." : "Bill saved as PDF."
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to download PDF.");
    } finally {
      setExporting(null);
    }
  };

  const handleCopyText = async () => {
    try {
      const prefix = isReminder ? `*REMINDER #${reminderCount}*\n\n` : "";
      const suffix = isReminder ? "\n\nIf paid please share screenshot" : "";
      await navigator.clipboard.writeText(
        prefix + buildCalendarBillText(bill, calc) + suffix
      );
      toast.success(
        "Copied",
        isReminder
          ? "Reminder text copied successfully."
          : "Bill text copied successfully."
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to copy bill.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10000] bg-stone-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[92dvh] overflow-hidden animate-slide-up flex flex-col"
      >
        <div className="shrink-0 flex justify-between items-center border-b border-stone-200/80 px-5 py-3.5">
          <h2 className="font-bold text-[18px] text-stone-900">
            {isReminder ? "Reminder Preview" : "Calendar Bill Preview"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="press-scale w-9 h-9 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center active:bg-stone-200"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none bg-[#FAF8F5] p-4">
          <div ref={billRef} style={s.captureWrap}>
            <div style={isReminder ? s.billReminder : s.billNormal}>
              {isReminder && (
                <div style={s.reminderTopStrip}>
                  Payment Reminder · #{reminderCount}
                </div>
              )}

              <div style={s.inner}>
                <div style={s.center}>
                  <h1 style={s.title}>Arefa&apos;s Kitchen</h1>
                  <p style={s.subtitle}>Homemade Food</p>
                  <p style={isReminder ? s.badgeReminder : s.badgeNormal}>
                    {isReminder ? "Payment Reminder" : "Calendar Bill"}
                  </p>
                </div>

                <div style={s.divider} />

                <div style={s.metaBox}>
                  {bill.customer_name?.trim() && (
                    <div style={s.row}>
                      <span style={s.label}>Customer</span>
                      <span style={s.value}>{bill.customer_name.trim()}</span>
                    </div>
                  )}
                  {bill.customer_mobile?.trim() && (
                    <div style={s.row}>
                      <span style={s.label}>Mobile</span>
                      <span style={s.valuePlain}>
                        {bill.customer_mobile.trim()}
                      </span>
                    </div>
                  )}
                  {calc.fromDate && calc.toDate ? (
                    <div style={s.row}>
                      <span style={s.label}>Period</span>
                      <span style={s.valuePlain}>
                        {formatShortDate(calc.fromDate)} →{" "}
                        {formatShortDate(calc.toDate)}
                      </span>
                    </div>
                  ) : null}
                </div>

                <div style={s.divider} />

                {dishes.map((dish, idx) => {
                  const summary =
                    calc.dishSummaries[idx] || calcDishTotals(dish);
                  const delivery = Number(dish.delivery_charge_per_day) || 0;
                  const dateGroups = showDates
                    ? formatDateGroups(summary.dates)
                    : [];

                  return (
                    <div key={dish.dish_entry_id || dish.localId || idx}>
                      {idx > 0 ? <div style={s.hairline} /> : null}
                      <div style={s.dishBlock}>
                        <div style={s.dishTop}>
                          <p style={s.dishHeading}>
                            {idx + 1}. {dish.dish_name || `Dish ${idx + 1}`}
                          </p>
                          <p style={s.dishAmt}>
                            {formatMoney(summary.dishTotal)}
                          </p>
                        </div>

                        <div style={s.itemLine}>
                          <p style={s.itemLeft}>
                            {Number(dish.quantity) || 1}×
                            {formatMoney(dish.rate_per_day)}/day ·{" "}
                            {summary.dayCount}d
                            {delivery > 0
                              ? ` · +${formatMoney(delivery)} del`
                              : ""}
                          </p>
                          <p style={s.itemRight}>
                            {formatMoney(summary.dayAmount)}/d
                          </p>
                        </div>

                        {dateGroups.map((g) => {
                          const [monthPart, ...rest] = g.text.split(": ");
                          const daysPart = rest.join(": ");
                          return (
                            <p key={g.key} style={s.dateLine}>
                              <span style={s.dateMonth}>{monthPart}:</span>{" "}
                              {daysPart}
                            </p>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <div style={s.divider} />

                <div style={s.meta}>
                  {discount > 0 && (
                    <div style={s.row}>
                      <span style={s.label}>Discount</span>
                      <span style={s.valueDiscount}>
                        -{formatMoney(discount)}
                      </span>
                    </div>
                  )}

                  <div
                    style={{
                      ...s.dividerSolid,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                    }}
                  >
                    <span style={s.totalLabel}>Total</span>
                    <span
                      style={
                        isReminder ? s.totalValueReminder : s.totalValueNormal
                      }
                    >
                      {formatMoney(grandTotal)}
                    </span>
                  </div>
                </div>

                <div style={{ ...s.divider, marginTop: 14 }} />

                <p style={s.footer}>
                  Thank you for your order!
                  <br />
                  Homemade with care · Arefa&apos;s Kitchen
                </p>

                {isReminder && (
                  <p style={s.paidNote}>If paid please share screenshot</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-stone-200/80 p-3.5 pb-safe relative bg-white">
          <div className="flex gap-2.5 relative">
            <div className="relative flex-1">
              <button
                type="button"
                disabled={!!exporting}
                onClick={() => setShowDownloadMenu((prev) => !prev)}
                className="press-scale w-full border border-stone-200 rounded-xl py-3 font-semibold text-[14px] text-stone-800 bg-stone-50 flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {exporting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    Download
                    <ChevronUp
                      size={14}
                      className={`text-stone-400 transition ${
                        showDownloadMenu ? "" : "rotate-180"
                      }`}
                    />
                  </>
                )}
              </button>

              {showDownloadMenu && !exporting && (
                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden z-10">
                  <button
                    type="button"
                    onClick={handleDownloadImage}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium active:bg-orange-50 border-b border-stone-100"
                  >
                    <ImageIcon size={16} className="text-orange-500" />
                    Download as Image
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium active:bg-orange-50"
                  >
                    <FileText size={16} className="text-orange-500" />
                    Download as PDF
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyText}
              className="press-scale flex-1 bg-orange-500 text-white rounded-xl py-3 font-semibold text-[14px] flex items-center justify-center gap-2 shadow-sm shadow-orange-500/25 transition"
            >
              <Copy size={16} />
              Copy Text
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarBillPreviewModal;
