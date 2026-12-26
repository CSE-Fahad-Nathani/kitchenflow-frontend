import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { useToastStore } from "../store/toastStore";
import { formatDisplayDate, formatDisplayTime } from "../utils/formatDate";

const formatMoney = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

/** hex-only styles — html2canvas cannot parse Tailwind v4 oklch() colors */
const s = {
  captureWrap: {
    backgroundColor: "#ffffff",
    padding: "4px",
    width: "100%",
    maxWidth: "348px",
    margin: "0 auto",
    boxSizing: "border-box",
    borderRadius: "12px",
  },
  bill: {
    backgroundColor: "#ffffff",
    width: "100%",
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif',
    color: "#111827",
    boxSizing: "border-box",
    borderRadius: "10px",
    border: "2px solid #d6d3d1",
    overflow: "hidden",
  },
  inner: {
    padding: "18px 16px 16px",
    boxSizing: "border-box",
  },
  metaBox: {
    backgroundColor: "#f9fafb",
    border: "1px solid #f3f4f6",
    borderRadius: "8px",
    padding: "10px 12px",
    fontSize: "12.5px",
    color: "#374151",
  },
  center: { textAlign: "center" },
  title: {
    margin: 0,
    fontSize: "20px",
    fontWeight: 700,
    color: "#111827",
    letterSpacing: "-0.02em",
  },
  subtitle: {
    margin: "2px 0 0",
    fontSize: "11px",
    color: "#6b7280",
  },
  badge: {
    margin: "6px 0 0",
    fontSize: "10px",
    fontWeight: 600,
    color: "#f97316",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  divider: {
    borderTop: "1px dashed #d1d5db",
    margin: "14px 0",
  },
  dividerSolid: {
    borderTop: "1px solid #e5e7eb",
    margin: "8px 0 0",
    paddingTop: "10px",
  },
  meta: { fontSize: "12.5px", color: "#374151" },
  row: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "4px",
  },
  label: { color: "#6b7280" },
  value: { fontWeight: 600, color: "#111827", textAlign: "right" },
  valuePlain: { color: "#111827", textAlign: "right" },
  itemsHeader: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "10px",
    fontWeight: 600,
    color: "#9ca3af",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    marginBottom: "8px",
  },
  itemRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
    marginBottom: "10px",
  },
  itemName: {
    margin: 0,
    fontSize: "12.5px",
    fontWeight: 600,
    color: "#111827",
    lineHeight: 1.35,
  },
  itemSub: {
    margin: "2px 0 0",
    fontSize: "11px",
    color: "#6b7280",
  },
  itemPrice: {
    margin: 0,
    fontSize: "12.5px",
    fontWeight: 600,
    color: "#111827",
    whiteSpace: "nowrap",
  },
  totalLabel: { fontSize: "14px", fontWeight: 700, color: "#111827" },
  totalValue: { fontSize: "18px", fontWeight: 800, color: "#f97316" },
  notes: {
    margin: 0,
    fontSize: "11px",
    color: "#6b7280",
    lineHeight: 1.5,
  },
  footer: {
    margin: 0,
    textAlign: "center",
    fontSize: "10px",
    color: "#9ca3af",
    lineHeight: 1.5,
  },
};

const OrderDetailsModal = ({
  open,
  order,
  onClose,
  onMarkPaid,
  onPartialPay,
  onPaidExtra,
  onEdit,
  onDelete,
  onReminder,
  showDelete = true,
  payingPartial = false,
  payingExtra = false,
}) => {
  const toast = useToastStore();
  const billRef = useRef(null);
  const ghostClickTimerRef = useRef(null);
  const ghostClickHandlerRef = useRef(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [exporting, setExporting] = useState(null);

  const stopGhostClickGuard = () => {
    if (ghostClickHandlerRef.current) {
      document.removeEventListener("click", ghostClickHandlerRef.current, true);
      ghostClickHandlerRef.current = null;
    }
    if (ghostClickTimerRef.current) {
      window.clearTimeout(ghostClickTimerRef.current);
      ghostClickTimerRef.current = null;
    }
  };

  useEffect(() => stopGhostClickGuard, []);

  const ignoreGhostClick = () => {
    stopGhostClickGuard();

    const swallow = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };

    ghostClickHandlerRef.current = swallow;
    document.addEventListener("click", swallow, true);
    ghostClickTimerRef.current = window.setTimeout(() => {
      stopGhostClickGuard();
    }, 450);
  };

  if (!open || !order) return null;

  const date = formatDisplayDate(order.delivery_datetime);
  const time = formatDisplayTime(order.delivery_datetime);
  const fileBase = `Arefas-Kitchen-Bill-${order.order_number || "order"}`;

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
        cloned.style.borderRadius = "0px";
        cloned.style.boxShadow = "none";
        cloned.style.fontFamily =
          'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';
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

  const handleDownloadImage = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    ignoreGhostClick();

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

      toast.success("Downloaded", "Bill saved as image.");
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to download image.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    ignoreGhostClick();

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

      toast.success("Downloaded", "Bill saved as PDF.");
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to download PDF.");
    } finally {
      setExporting(null);
    }
  };

  const handleCopyBill = async () => {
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

    const billText = `*Arefa's Kitchen*

${customerLine}Delivery: ${date} (${time})
--------------------------------
${(order.items || [])
  .map(
    (item) =>
      `${item.dish_name}${
        item.variant_name ? ` (${item.variant_name})` : ""
      } = *₹${Number(item.total_price).toLocaleString("en-IN")}/-*`
  )
  .join("\n")}

Delivery Charge = *₹${Number(order.delivery_charge).toLocaleString("en-IN")}/-*${
      Number(order.other_charges) > 0
        ? order.bill_notes?.trim()
          ? `\n${order.bill_notes.trim()} = *₹${Number(order.other_charges).toLocaleString("en-IN")}/-*`
          : `\nOther Charges = *₹${Number(order.other_charges).toLocaleString("en-IN")}/-*`
        : ""
    }${
      Number(order.discount) > 0
        ? `
Discount = *-₹${Number(order.discount).toLocaleString("en-IN")}/-*`
        : ""
    }
--------------------------------
*Total = ₹${Number(order.total_amount).toLocaleString("en-IN")}/-*

Thank you for your order!`;

    try {
      await navigator.clipboard.writeText(billText);
      toast.success("Copied", "Bill copied to clipboard.");
    } catch (error) {
      console.error(error);
      toast.error("Failed", "Unable to copy bill.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/45 backdrop-blur-[2px] flex items-end"
      onClick={() => {
        if (exporting) return;
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md mx-auto bg-white rounded-t-3xl max-h-[90dvh] overflow-hidden animate-slide-up shadow-[0_-8px_40px_rgba(0,0,0,0.15)] flex flex-col"
      >
        {exporting && (
          <div
            className="absolute inset-0 z-[60] bg-white/80 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2"
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <Loader2 size={28} className="animate-spin text-orange-500" />
            <p className="text-[13px] font-semibold text-gray-700">
              {exporting === "pdf" ? "Saving PDF…" : "Saving image…"}
            </p>
          </div>
        )}
        {/* Compact header with Edit / Delete / Close */}
        <div className="shrink-0 px-4 pt-2.5 pb-3 border-b border-gray-100">
          <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />

          <div className="flex justify-between items-center gap-2">
            <div className="min-w-0 flex items-center gap-2">
              <h2 className="text-[15px] font-bold text-gray-900 truncate">
                #{order.order_number}
              </h2>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  order.is_paid
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-600 border border-red-200"
                }`}
              >
                {order.is_paid ? "Paid" : "Unpaid"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={!!exporting}
                onClick={() => onEdit(order)}
                aria-label="Edit order"
                title="Edit"
                className="press-scale w-8 h-8 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 active:bg-orange-100 disabled:opacity-60"
              >
                <Pencil size={14} />
              </button>

              {showDelete && (
                <button
                  type="button"
                  disabled={!!exporting}
                  onClick={() => onDelete(order.order_id)}
                  aria-label="Delete order"
                  title="Delete"
                  className="press-scale w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 active:bg-rose-100 disabled:opacity-60"
                >
                  <Trash2 size={14} />
                </button>
              )}

              <button
                type="button"
                disabled={!!exporting}
                onClick={onClose}
                aria-label="Close"
                className="press-scale w-8 h-8 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-500 active:bg-gray-100 disabled:opacity-60"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Bill-style body (captured directly for Download Image / PDF) */}
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none bg-[#FAF8F5] p-3">
          <div ref={billRef} style={s.captureWrap}>
            <div style={s.bill}>
              <div style={s.inner}>
                <div style={s.center}>
                  <h1 style={s.title}>Arefa's Kitchen</h1>
                  <p style={s.subtitle}>Homemade Food</p>
                  <p style={s.badge}>Bill</p>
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

                  <div style={{ ...s.row, marginBottom: 0 }}>
                    <span style={s.label}>Delivery</span>
                    <span style={s.valuePlain}>
                      {date}, {time}
                    </span>
                  </div>
                </div>

                <div style={s.divider} />

                <div style={s.itemsHeader}>
                  <span>Item</span>
                  <span>Amount</span>
                </div>

                <div>
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={item.order_item_id || `${item.dish_name}-${idx}`}
                      style={s.itemRow}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p style={s.itemName}>
                          {idx + 1}. {item.dish_name}
                        </p>
                      <p style={s.itemSub}>
                        {[item.variant_name, `× ${item.quantity}`]
                          .filter(Boolean)
                          .join(" · ")}
                        {Number(item.unit_price) > 0
                          ? ` · ${formatMoney(item.unit_price)} each`
                          : ""}
                      </p>
                    </div>
                    <p style={s.itemPrice}>{formatMoney(item.total_price)}</p>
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
                        <p style={s.itemSub}>
                          {order.bill_notes
                            .trim()
                            .replace(/^Prev\.\s*Balance:\s*/i, "")}
                        </p>
                      </div>
                      <p style={s.itemPrice}>
                        {formatMoney(order.other_charges)}
                      </p>
                    </div>
                  )}
              </div>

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
                    <span
                      style={{
                        fontWeight: 600,
                        color: "#16a34a",
                        textAlign: "right",
                      }}
                    >
                      -{formatMoney(order.discount)}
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
                  <span style={s.totalValue}>
                    {formatMoney(order.total_amount)}
                  </span>
                </div>

                {!order.is_paid && Number(order.paid_amount) > 0 && (
                  <div style={{ marginTop: "8px" }}>
                    <div style={s.row}>
                      <span style={s.label}>Amount Paid</span>
                      <span
                        style={{
                          fontWeight: 600,
                          color: "#16a34a",
                          textAlign: "right",
                        }}
                      >
                        -{formatMoney(order.paid_amount)}
                      </span>
                    </div>
                    <div style={s.row}>
                      <span style={{ fontWeight: 700, color: "#111827" }}>
                        Balance Due
                      </span>
                      <span
                        style={{
                          fontWeight: 700,
                          color: "#dc2626",
                          textAlign: "right",
                        }}
                      >
                        {formatMoney(
                          Math.max(
                            0,
                            Number(order.total_amount || 0) -
                              Number(order.paid_amount || 0)
                          )
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {order.bill_notes && !(Number(order.other_charges) > 0) && (
                <>
                  <div style={s.divider} />
                  <p style={s.notes}>
                    <strong style={{ color: "#4b5563" }}>Notes: </strong>
                    {order.bill_notes}
                  </p>
                </>
              )}

              <div style={s.divider} />

              <p style={s.footer}>
                Thank you for your order!
                <br />
                Homemade with care · Arefa's Kitchen
              </p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean sticky footer */}
        <div className="shrink-0 border-t border-gray-100 bg-white p-3 space-y-2">
          {onReminder && (
            <button
              type="button"
              disabled={!!exporting}
              onClick={() => onReminder(order.order_id)}
              className={`press-scale w-full flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50/80 px-3 py-2 text-left active:bg-orange-100/70 transition-colors disabled:opacity-60 ${
                showDownloadMenu || exporting ? "pointer-events-none" : ""
              }`}
            >
              <span className="flex items-center gap-2 text-[12.5px] font-semibold text-gray-700">
                <span className="w-6 h-6 rounded-lg bg-white border border-orange-100 flex items-center justify-center text-orange-500">
                  <Bell size={13} />
                </span>
                Send Reminder
              </span>
              <span className="text-[11px] font-bold text-orange-600 bg-white border border-orange-100 px-2 py-0.5 rounded-full">
                {order.reminder_count || 0}
              </span>
            </button>
          )}

          {!order.is_paid && (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={payingExtra || payingPartial || !!exporting}
                onClick={() => onMarkPaid(order.order_id)}
                className="press-scale h-10 rounded-xl text-[12px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 flex items-center justify-center gap-1 active:bg-emerald-100 transition-colors disabled:opacity-60"
              >
                <Check size={14} strokeWidth={2.5} />
                Paid
              </button>
              <button
                type="button"
                disabled={payingExtra || payingPartial || !!exporting}
                onClick={() => onPartialPay?.(order)}
                className="press-scale h-10 rounded-xl text-[12px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 flex items-center justify-center gap-1 active:bg-blue-100 transition-colors disabled:opacity-60"
              >
                Partial Pay
              </button>
              <button
                type="button"
                disabled={payingExtra || payingPartial || !!exporting}
                onClick={() => onPaidExtra?.(order)}
                className="press-scale h-10 rounded-xl text-[12px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 flex items-center justify-center gap-1 active:bg-amber-100 transition-colors disabled:opacity-60"
              >
                Paid Extra
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 relative z-20">
            <div className="relative">
              <button
                type="button"
                disabled={!!exporting}
                onClick={(event) => {
                  event.stopPropagation();
                  setShowDownloadMenu((prev) => !prev);
                }}
                className="press-scale w-full h-10 rounded-xl text-[12.5px] font-semibold text-gray-800 bg-gray-50 border border-gray-200 flex items-center justify-center gap-1.5 active:bg-gray-100 transition-colors disabled:opacity-60"
              >
                {exporting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Download size={14} />
                    Download Bill
                    <ChevronUp
                      size={13}
                      className={`text-gray-400 transition ${
                        showDownloadMenu ? "" : "rotate-180"
                      }`}
                    />
                  </>
                )}
              </button>

              {showDownloadMenu && !exporting && (
                <>
                  <button
                    type="button"
                    aria-label="Close download menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={(event) => {
                      event.stopPropagation();
                      setShowDownloadMenu(false);
                    }}
                  />
                  <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden z-50">
                    <button
                      type="button"
                      onClick={handleDownloadImage}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[12.5px] font-medium text-gray-800 active:bg-orange-50 border-b border-gray-100"
                    >
                      <ImageIcon size={15} className="text-orange-500" />
                      Image (PNG)
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[12.5px] font-medium text-gray-800 active:bg-orange-50"
                    >
                      <FileText size={15} className="text-orange-500" />
                      PDF
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              disabled={!!exporting}
              onClick={handleCopyBill}
              className="press-scale h-10 rounded-xl text-[12.5px] font-semibold text-white bg-gradient-to-br from-orange-500 to-orange-600 shadow-md shadow-orange-500/25 flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Copy size={14} />
              Copy Bill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsModal;
