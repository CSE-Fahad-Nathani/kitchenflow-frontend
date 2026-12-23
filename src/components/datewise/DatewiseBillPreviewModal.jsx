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
  calcDatewiseBill,
  calcDayTotals,
  itemLineTotal,
} from "../../utils/datewiseCalc";

const formatMoney = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const FONT_STACK =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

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
  dayBlock: {
    padding: "4px 0",
  },
  dayTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: "8px",
    marginBottom: "2px",
  },
  dateHeading: {
    margin: 0,
    fontSize: "12.5px",
    fontWeight: 700,
    color: "#111827",
  },
  dayAmt: {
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

const itemLabel = (item) => {
  const name = item.dish_name || "Item";
  return item.variant_name?.trim()
    ? `${name} (${item.variant_name.trim()})`
    : name;
};

const itemLeftText = (item) => {
  const qty = Number(item.quantity) || 0;
  return qty ? `${itemLabel(item)} ×${qty}` : itemLabel(item);
};

export const buildDatewiseCopyText = (
  bill,
  { isReminder = false, reminderCount = 0 } = {}
) => {
  const customerName = bill.customer_name?.trim();
  const customerMobile = bill.customer_mobile?.trim();

  let customerLine = "";
  if (customerName && customerMobile) {
    customerLine = `${customerName} (${customerMobile})\n`;
  } else if (customerName) {
    customerLine = `${customerName}\n`;
  } else if (customerMobile) {
    customerLine = `${customerMobile}\n`;
  }

  const days = bill.days || [];
  const dayBlocks = days
    .map((day) => {
      const dayCalc = calcDayTotals(day);
      const lines = [
        `${formatShortDate(day.bill_date)} = *₹${dayCalc.dayTotal.toLocaleString("en-IN")}/-*`,
        ...(day.items || []).map(
          (item) =>
            `  ${itemLeftText(item)} = ₹${itemLineTotal(item).toLocaleString("en-IN")}/-`
        ),
      ];

      if (Number(day.delivery_charge) > 0) {
        lines.push(
          `  Delivery = ₹${Number(day.delivery_charge).toLocaleString("en-IN")}/-`
        );
      }

      if (day.note?.trim()) {
        lines.push(`  ${day.note.trim()}`);
      }

      return lines.join("\n");
    })
    .join("\n");

  const discountLine =
    Number(bill.discount) > 0
      ? `
Discount = *-₹${Number(bill.discount).toLocaleString("en-IN")}/-*`
      : "";

  const calc = calcDatewiseBill(days, bill.discount);
  const total = Number(bill.total_amount ?? calc.grandTotal);
  const paidNote = isReminder ? "\n\nIf paid please share screenshot" : "";

  return `${isReminder ? `*REMINDER #${reminderCount}*\n\n` : ""}*Arefa's Kitchen*

${customerLine}
${dayBlocks}${discountLine}

*Total = ₹${total.toLocaleString("en-IN")}/-*${paidNote}`;
};

const DatewiseBillPreviewModal = ({ open, bill, onClose, variant = "bill" }) => {
  const toast = useToastStore();
  const billRef = useRef(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [exporting, setExporting] = useState(null);

  if (!open || !bill) return null;

  const isReminder = variant === "reminder";
  const reminderCount = Number(bill.reminder_count || 0);

  const days = bill.days || [];
  const calc = calcDatewiseBill(days, bill.discount);
  const grandTotal = Number(bill.total_amount ?? calc.grandTotal);
  const fileBase = isReminder
    ? `Arefas-Kitchen-Datewise-Reminder-${bill.customer_name || "bill"}-${reminderCount}`
    : `Arefas-Kitchen-Datewise-${bill.customer_name || "bill"}`;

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

      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const pdfWidth = 80;
      const pdfHeight = (imgHeight * pdfWidth) / imgWidth;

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
      await navigator.clipboard.writeText(
        buildDatewiseCopyText(bill, { isReminder, reminderCount })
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
            {isReminder ? "Reminder Preview" : "Date-wise Bill Preview"}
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
                    {isReminder ? "Payment Reminder" : "Date-wise Bill"}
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
                  <div style={s.row}>
                    <span style={s.label}>Days</span>
                    <span style={s.valuePlain}>{days.length}</span>
                  </div>
                </div>

                <div style={s.divider} />

                {days.map((day, idx) => {
                  const dayCalc = calcDayTotals(day);
                  return (
                    <div
                      key={day.day_id || day.localId || day.bill_date || idx}
                    >
                      {idx > 0 ? <div style={s.hairline} /> : null}
                      <div style={s.dayBlock}>
                        <div style={s.dayTop}>
                          <p style={s.dateHeading}>
                            {idx + 1}. {formatShortDate(day.bill_date)}
                          </p>
                          <p style={s.dayAmt}>
                            {formatMoney(dayCalc.dayTotal)}
                          </p>
                        </div>

                        {(day.items || []).map((item, itemIdx) => (
                          <div
                            key={item.item_id || item.localId || itemIdx}
                            style={s.itemLine}
                          >
                            <p style={s.itemLeft}>{itemLeftText(item)}</p>
                            <p style={s.itemRight}>
                              {formatMoney(itemLineTotal(item))}
                            </p>
                          </div>
                        ))}

                        {Number(day.delivery_charge) > 0 ? (
                          <div style={s.itemLine}>
                            <p style={s.itemLeft}>Delivery</p>
                            <p style={s.itemRight}>
                              {formatMoney(day.delivery_charge)}
                            </p>
                          </div>
                        ) : null}

                        {day.note?.trim() ? (
                          <p
                            style={{
                              ...s.itemLeft,
                              paddingLeft: "10px",
                              fontStyle: "italic",
                            }}
                          >
                            {day.note.trim()}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}

                <div style={s.divider} />

                <div style={s.meta}>
                  {Number(bill.discount) > 0 && (
                    <div style={s.row}>
                      <span style={s.label}>Discount</span>
                      <span style={s.valueDiscount}>
                        -{formatMoney(bill.discount)}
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

        <div className="shrink-0 border-t border-stone-200/80 p-3.5 pb-safe flex gap-2.5 relative bg-white">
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
  );
};

export default DatewiseBillPreviewModal;
