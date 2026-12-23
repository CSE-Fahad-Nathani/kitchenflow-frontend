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
import { useToastStore } from "../store/toastStore";
import { formatDisplayDate, formatDisplayTime } from "../utils/formatDate";

const formatMoney = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDelivery = (datetime) => ({
  date: formatDisplayDate(datetime),
  time: formatDisplayTime(datetime),
});

const FONT_STACK =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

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
    padding: "22px 20px 20px",
    boxSizing: "border-box",
  },
  center: { textAlign: "center" },
  title: {
    margin: 0,
    fontSize: "22px",
    fontWeight: 700,
    color: "#111827",
    letterSpacing: "-0.02em",
  },
  subtitle: {
    margin: "4px 0 0",
    fontSize: "12px",
    color: "#6b7280",
  },
  badgeNormal: {
    margin: "8px 0 0",
    fontSize: "11px",
    fontWeight: 600,
    color: "#f97316",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  badgeReminder: {
    margin: "8px 0 0",
    fontSize: "11px",
    fontWeight: 600,
    color: "#dc2626",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  divider: {
    borderTop: "1px dashed #d1d5db",
    margin: "16px 0",
  },
  dividerSolid: {
    borderTop: "1px solid #e5e7eb",
    margin: "8px 0 0",
    paddingTop: "12px",
  },
  metaBox: {
    backgroundColor: "#f9fafb",
    border: "1px solid #f3f4f6",
    borderRadius: "10px",
    padding: "10px 12px 4px",
    fontSize: "13px",
    color: "#374151",
  },
  meta: {
    fontSize: "13px",
    color: "#374151",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "6px",
  },
  label: { color: "#6b7280" },
  value: { fontWeight: 600, color: "#111827", textAlign: "right" },
  valuePlain: { color: "#111827", textAlign: "right" },
  valueDiscount: { fontWeight: 600, color: "#16a34a", textAlign: "right" },
  colHeader: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "11px",
    fontWeight: 600,
    color: "#9ca3af",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    marginBottom: "8px",
  },
  itemRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    alignItems: "flex-start",
    marginBottom: "12px",
  },
  itemName: {
    margin: 0,
    fontSize: "13px",
    fontWeight: 600,
    color: "#111827",
    lineHeight: 1.35,
  },
  itemMeta: {
    margin: "2px 0 0",
    fontSize: "12px",
    color: "#6b7280",
  },
  itemAmt: {
    margin: 0,
    fontSize: "13px",
    fontWeight: 600,
    color: "#111827",
    whiteSpace: "nowrap",
  },
  totalLabel: {
    fontSize: "16px",
    fontWeight: 700,
    color: "#111827",
  },
  totalValueNormal: {
    fontSize: "20px",
    fontWeight: 700,
    color: "#f97316",
  },
  totalValueReminder: {
    fontSize: "20px",
    fontWeight: 700,
    color: "#dc2626",
  },
  footer: {
    margin: 0,
    textAlign: "center",
    fontSize: "11px",
    color: "#9ca3af",
    lineHeight: 1.6,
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

const BillPreviewModal = ({ open, order, onClose, variant = "bill" }) => {
  const toast = useToastStore();
  const billRef = useRef(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [exporting, setExporting] = useState(null);

  if (!open || !order) return null;

  const isReminder = variant === "reminder";
  const reminderCount = Number(order.reminder_count || 0);
  const paidAmount = Number(order.paid_amount || 0);
  const totalAmount = Number(order.total_amount || 0);
  const remainingBalance = Math.max(
    0,
    Number((totalAmount - paidAmount).toFixed(2))
  );
  const isPartial = !order.is_paid && paidAmount > 0 && remainingBalance > 0;

  const { date: deliveryDate, time: deliveryTime } = formatDelivery(
    order.delivery_datetime
  );

  const fileBase = isReminder
    ? `Arefas-Kitchen-Reminder-${order.order_number || "order"}-${reminderCount}`
    : `Arefas-Kitchen-Bill-${order.order_number || "order"}`;

  const captureBill = async () => {
    const node = billRef.current;
    if (!node) throw new Error("Bill not ready");

    return html2canvas(node, {
      scale: 4,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      // Strip Tailwind stylesheets — v4 uses oklch() which html2canvas cannot parse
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
    const customerName = order.customer_name?.trim();
    const customerMobile = order.customer_mobile?.trim();

    let customerLine = "";
    if (customerName && customerMobile) {
      customerLine = `${customerName} (${customerMobile})\n`;
    } else if (customerName) {
      customerLine = `${customerName}\n`;
    } else if (customerMobile) {
      customerLine = `${customerMobile}\n`;
    }

    const reminderHeader = isReminder
      ? isPartial
        ? `*BALANCE REMINDER #${reminderCount}*\n\n`
        : `*REMINDER #${reminderCount}*\n\n`
      : "";

    const paidNote = isReminder
      ? `

If paid please share screenshot`
      : "";

    const hasPrevBalanceNote =
      Number(order.other_charges) > 0 &&
      typeof order.bill_notes === "string" &&
      order.bill_notes.trim().length > 0;

    const otherChargesLine =
      Number(order.other_charges) > 0
        ? hasPrevBalanceNote
          ? `\n${order.bill_notes.trim()} = *₹${Number(order.other_charges).toLocaleString("en-IN")}/-*`
          : `\nOther Charges = *₹${Number(order.other_charges).toLocaleString("en-IN")}/-*`
        : "";

    const totalsSection =
      isReminder && isPartial
        ? `Bill Total = ₹${totalAmount.toLocaleString("en-IN")}/-
Amount Paid = ₹${paidAmount.toLocaleString("en-IN")}/-
*Remaining Balance = ₹${remainingBalance.toLocaleString("en-IN")}/-*`
        : `*Total = ₹${totalAmount.toLocaleString("en-IN")}/-*`;

    const billText = `${reminderHeader}*Arefa's Kitchen*

${customerLine}Delivery: ${deliveryDate} (${deliveryTime})
--------------------------------
${(order.items || [])
  .map(
    (item) =>
      `${item.dish_name}${
        item.variant_name ? ` (${item.variant_name})` : ""
      } = *₹${Number(item.total_price).toLocaleString("en-IN")}/-*`
  )
  .join("\n")}

Delivery Charge = *₹${Number(order.delivery_charge).toLocaleString("en-IN")}/-*${otherChargesLine}${
      Number(order.discount) > 0
        ? `
Discount = *-₹${Number(order.discount).toLocaleString("en-IN")}/-*`
        : ""
    }

${totalsSection}${paidNote}`;

    try {
      await navigator.clipboard.writeText(billText);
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

  const handleCopyScreenshotNote = async () => {
    try {
      await navigator.clipboard.writeText(
        "Kindly send the screenshot for confirmation. Thank you! (if paying online)"
      );
      toast.success(
        "Copied",
        "Payment screenshot note copied to clipboard."
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to copy note.");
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
            {isReminder ? "Reminder Preview" : "Bill Preview"}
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
          {/* Bill uses hex inline styles only — safe for html2canvas */}
          <div ref={billRef} style={s.captureWrap}>
            <div style={isReminder ? s.billReminder : s.billNormal}>
              {isReminder && (
                <div style={s.reminderTopStrip}>
                  {isPartial
                    ? `Balance Reminder · #${reminderCount}`
                    : `Payment Reminder · #${reminderCount}`}
                </div>
              )}

              <div style={s.inner}>
                <div style={s.center}>
                  <h1 style={s.title}>Arefa&apos;s Kitchen</h1>
                  <p style={s.subtitle}>Homemade Food</p>
                  <p style={isReminder ? s.badgeReminder : s.badgeNormal}>
                    {isReminder
                      ? isPartial
                        ? "Partial Payment Reminder"
                        : "Payment Reminder"
                      : "Bill"}
                  </p>
                </div>

                <div style={s.divider} />

                <div style={s.metaBox}>
                  <div style={s.row}>
                    <span style={s.label}>Bill No</span>
                    <span style={s.value}>#{order.order_number}</span>
                  </div>
                  {order.customer_name?.trim() && (
                    <div style={s.row}>
                      <span style={s.label}>Customer</span>
                      <span style={s.value}>{order.customer_name.trim()}</span>
                    </div>
                  )}
                  {order.customer_mobile?.trim() && (
                    <div style={s.row}>
                      <span style={s.label}>Mobile</span>
                      <span style={s.valuePlain}>
                        {order.customer_mobile.trim()}
                      </span>
                    </div>
                  )}
                  <div style={s.row}>
                    <span style={s.label}>Delivery</span>
                    <span style={s.valuePlain}>
                      {deliveryDate}, {deliveryTime}
                    </span>
                  </div>
                </div>

                <div style={s.divider} />

                <div style={s.colHeader}>
                  <span>Item</span>
                  <span>Amount</span>
                </div>

                {(order.items || []).map((item, idx) => (
                  <div
                    key={item.order_item_id || `${item.dish_name}-${idx}`}
                    style={s.itemRow}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={s.itemName}>
                        {idx + 1}. {item.dish_name}
                      </p>
                      <p style={s.itemMeta}>
                        {[item.variant_name, `× ${item.quantity}`]
                          .filter(Boolean)
                          .join(" · ")}
                        {Number(item.unit_price) > 0
                          ? ` · ${formatMoney(item.unit_price)} each`
                          : ""}
                      </p>
                    </div>
                    <p style={s.itemAmt}>{formatMoney(item.total_price)}</p>
                  </div>
                ))}

                {Number(order.other_charges) > 0 &&
                  order.bill_notes?.trim() && (
                    <div
                      style={{
                        ...s.itemRow,
                        marginTop: "6px",
                        paddingTop: "8px",
                        borderTop: "1px dashed #e5e7eb",
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p style={s.itemName}>Previous Balance</p>
                        <p style={s.itemMeta}>
                          {order.bill_notes
                            .trim()
                            .replace(/^Prev\.\s*Balance:\s*/i, "")}
                        </p>
                      </div>
                      <p style={s.itemAmt}>
                        {formatMoney(order.other_charges)}
                      </p>
                    </div>
                  )}

                <div style={s.divider} />

                <div style={s.meta}>
                  <div style={s.row}>
                    <span style={s.label}>Delivery</span>
                    <span style={s.valuePlain}>
                      {formatMoney(order.delivery_charge)}
                    </span>
                  </div>

                  {Number(order.other_charges) > 0 &&
                    !order.bill_notes?.trim() && (
                      <div style={s.row}>
                        <span style={s.label}>Other Charges</span>
                        <span style={s.valuePlain}>
                          {formatMoney(order.other_charges)}
                        </span>
                      </div>
                    )}

                  {Number(order.discount) > 0 && (
                    <div style={s.row}>
                      <span style={s.label}>Discount</span>
                      <span style={s.valueDiscount}>
                        -{formatMoney(order.discount)}
                      </span>
                    </div>
                  )}

                  {isReminder && isPartial ? (
                    <>
                      <div style={{ ...s.row, marginTop: "6px" }}>
                        <span style={s.label}>Bill Total</span>
                        <span style={s.value}>{formatMoney(totalAmount)}</span>
                      </div>
                      <div style={s.row}>
                        <span style={s.label}>Amount Paid</span>
                        <span style={s.valueDiscount}>
                          -{formatMoney(paidAmount)}
                        </span>
                      </div>
                      <div
                        style={{
                          ...s.dividerSolid,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "baseline",
                        }}
                      >
                        <span style={s.totalLabel}>Balance Due</span>
                        <span style={s.totalValueReminder}>
                          {formatMoney(remainingBalance)}
                        </span>
                      </div>
                    </>
                  ) : (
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
                        {formatMoney(order.total_amount)}
                      </span>
                    </div>
                  )}
                </div>

                <div style={{ ...s.divider, marginTop: 20 }} />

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

        <div className="shrink-0 border-t border-stone-200/80 p-3.5 pb-safe space-y-2 relative bg-white">
          <button
            type="button"
            onClick={handleCopyScreenshotNote}
            className="press-scale w-full h-9 px-3 rounded-xl border border-stone-200 bg-stone-50 text-[12px] font-semibold text-stone-700 flex items-center justify-center gap-1.5 active:bg-stone-100 transition"
          >
            <Copy size={13} className="text-orange-500 shrink-0" />
            <span className="truncate">
              Copy &quot;Share payment screenshot&quot; note
            </span>
          </button>

          <div className="flex gap-2.5">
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

export default BillPreviewModal;
