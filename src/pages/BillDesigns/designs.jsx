import { formatDisplayDate, formatDisplayTime } from "../../utils/formatDate";

/*
 * Normal Bill (#5 base) with 6 border/frame options + Selected Reminder #1.
 * Inline hex/px styles only so html2canvas exports cleanly.
 */

const SYS =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

export const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

export const NORMAL_BILL_VARIANTS = [
  {
    id: 1,
    name: "No Border (Clean #5)",
    note: "Plain white card — soft customer box, numbered items, green discount",
    border: "none",
    radius: "0px",
    topStripBg: null,
    headerBg: null,
    headerBorderBottom: null,
  },
  {
    id: 2,
    name: "Soft Orange Border",
    note: "Clean 2px warm orange border all around with rounded corners",
    border: "2px solid #fb923c",
    radius: "10px",
    topStripBg: null,
    headerBg: null,
    headerBorderBottom: null,
  },
  {
    id: 3,
    name: "Orange Border + Top Accent Bar",
    note: "3px orange frame + 6px solid orange bar at the top",
    border: "3px solid #f97316",
    radius: "10px",
    topStripBg: "#f97316",
    headerBg: null,
    headerBorderBottom: null,
  },
  {
    id: 4,
    name: "Warm Stone Border + Soft Header",
    note: "Subtle 2px stone border + light cream-orange header tint",
    border: "2px solid #d6d3d1",
    radius: "10px",
    topStripBg: null,
    headerBg: "#fff7ed",
    headerBorderBottom: "1px solid #fed7aa",
  },
  {
    id: 5,
    name: "Classic Double Black Border (Selected)",
    note: "Traditional 4px double black border around the bill",
    border: "4px double #111827",
    radius: "8px",
    topStripBg: null,
    headerBg: null,
    headerBorderBottom: null,
  },
  {
    id: 6,
    name: "Dark Frame Only (Selected)",
    note: "Sharp 2px dark charcoal border, no top bar",
    border: "2px solid #1c1917",
    radius: "10px",
    topStripBg: null,
    headerBg: null,
    headerBorderBottom: null,
  },
  {
    id: 7,
    name: "Warm Stone Frame Only",
    note: "Same 2px warm stone border as #4, clean white header",
    border: "2px solid #d6d3d1",
    radius: "10px",
    topStripBg: null,
    headerBg: null,
    headerBorderBottom: null,
  },
];

export const REMINDER_VARIANTS = [
  {
    id: 1,
    name: "Selected Reminder (#1 — Red Frame)",
    note: "3px red border all around + solid red header strip + red total",
    border: "3px solid #dc2626",
    radius: "10px",
    stripBg: "#dc2626",
    stripFg: "#ffffff",
    stripText: (n) => `Payment Reminder · #${n}`,
    badgeColor: "#dc2626",
    totalLabel: "Total",
    totalColor: "#dc2626",
    noteBg: "#fef2f2",
    noteColor: "#b91c1c",
    noteBorder: "#fecaca",
  },
];

const dividerStyle = {
  borderTop: "1px dashed #d1d5db",
  margin: "16px 0",
};

const rowStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: "12px",
  marginBottom: "6px",
  fontSize: "13px",
};

export const BillVariantPreview = ({
  variant,
  order,
  isReminder = false,
  reminderCount = 1,
}) => {
  const deliveryDate = formatDisplayDate(order.delivery_datetime);
  const deliveryTime = formatDisplayTime(order.delivery_datetime);

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        width: "100%",
        maxWidth: "340px",
        margin: "0 auto",
        fontFamily: SYS,
        color: "#111827",
        boxSizing: "border-box",
        overflow: "hidden",
        border: variant.border || "none",
        borderRadius: variant.radius || "0px",
      }}
    >
      {/* Top strip for reminder OR bordered normal bill */}
      {isReminder ? (
        <div
          style={{
            backgroundColor: variant.stripBg,
            color: variant.stripFg,
            padding: "10px 16px",
            textAlign: "center",
            fontSize: "12px",
            fontWeight: 800,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {variant.stripText(reminderCount)}
        </div>
      ) : variant.topStripBg ? (
        <div style={{ height: "6px", backgroundColor: variant.topStripBg }} />
      ) : null}

      {/* Optional tinted header band (variant #4) */}
      {!isReminder && variant.headerBg ? (
        <div
          style={{
            backgroundColor: variant.headerBg,
            borderBottom: variant.headerBorderBottom,
            padding: "20px 20px 16px",
            textAlign: "center",
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: "22px",
              fontWeight: 700,
              color: "#111827",
              letterSpacing: "-0.02em",
            }}
          >
            Arefa&apos;s Kitchen
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#6b7280" }}>
            Homemade Food
          </p>
          <p
            style={{
              margin: "8px 0 0",
              fontSize: "11px",
              fontWeight: 600,
              color: "#ea580c",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            Bill
          </p>
        </div>
      ) : null}

      <div
        style={{
          padding:
            !isReminder && variant.headerBg
              ? "16px 20px 20px"
              : "22px 20px 20px",
          boxSizing: "border-box",
        }}
      >
        {(isReminder || !variant.headerBg) && (
          <>
            <div style={{ textAlign: "center" }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: "22px",
                  fontWeight: 700,
                  color: "#111827",
                  letterSpacing: "-0.02em",
                }}
              >
                Arefa&apos;s Kitchen
              </h1>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "12px",
                  color: "#6b7280",
                }}
              >
                Homemade Food
              </p>
              <p
                style={{
                  margin: "8px 0 0",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: isReminder ? variant.badgeColor : "#f97316",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                {isReminder ? "Payment Reminder" : "Bill"}
              </p>
            </div>
            <div style={dividerStyle} />
          </>
        )}

        {/* Soft Meta Box (#5 base) */}
        <div
          style={{
            backgroundColor: "#f9fafb",
            border: "1px solid #f3f4f6",
            borderRadius: "10px",
            padding: "10px 12px 4px",
            color: "#374151",
          }}
        >
          <div style={rowStyle}>
            <span style={{ color: "#6b7280" }}>Bill No</span>
            <span
              style={{ fontWeight: 600, color: "#111827", textAlign: "right" }}
            >
              #{order.order_number}
            </span>
          </div>
          {order.customer_name?.trim() && (
            <div style={rowStyle}>
              <span style={{ color: "#6b7280" }}>Customer</span>
              <span
                style={{
                  fontWeight: 600,
                  color: "#111827",
                  textAlign: "right",
                }}
              >
                {order.customer_name.trim()}
              </span>
            </div>
          )}
          {order.customer_mobile?.trim() && (
            <div style={rowStyle}>
              <span style={{ color: "#6b7280" }}>Mobile</span>
              <span style={{ color: "#111827", textAlign: "right" }}>
                {order.customer_mobile.trim()}
              </span>
            </div>
          )}
          <div style={rowStyle}>
            <span style={{ color: "#6b7280" }}>Delivery</span>
            <span style={{ color: "#111827", textAlign: "right" }}>
              {deliveryDate}, {deliveryTime}
            </span>
          </div>
        </div>

        <div style={dividerStyle} />

        {/* Numbered Items (#5 base) */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "11px",
            fontWeight: 600,
            color: "#9ca3af",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            marginBottom: "8px",
          }}
        >
          <span>Item</span>
          <span>Amount</span>
        </div>

        {(order.items || []).map((item, idx) => (
          <div
            key={item.order_item_id || `${item.dish_name}-${idx}`}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "12px",
              alignItems: "flex-start",
              marginBottom: "12px",
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#111827",
                  lineHeight: 1.35,
                }}
              >
                {idx + 1}. {item.dish_name}
              </p>
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: "12px",
                  color: "#6b7280",
                }}
              >
                {[item.variant_name, `× ${item.quantity}`]
                  .filter(Boolean)
                  .join(" · ")}
                {Number(item.unit_price) > 0
                  ? ` · ${money(item.unit_price)} each`
                  : ""}
              </p>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                fontWeight: 600,
                color: "#111827",
                whiteSpace: "nowrap",
              }}
            >
              {money(item.total_price)}
            </p>
          </div>
        ))}

        <div style={dividerStyle} />

        {/* Charges + Green Discount */}
        <div>
          <div style={rowStyle}>
            <span style={{ color: "#6b7280" }}>Delivery</span>
            <span style={{ color: "#111827", textAlign: "right" }}>
              {money(order.delivery_charge)}
            </span>
          </div>

          {Number(order.discount) > 0 && (
            <div style={rowStyle}>
              <span style={{ color: "#6b7280" }}>Discount</span>
              <span
                style={{
                  color: "#16a34a",
                  fontWeight: 600,
                  textAlign: "right",
                }}
              >
                -{money(order.discount)}
              </span>
            </div>
          )}

          <div
            style={{
              borderTop: "1px solid #e5e7eb",
              margin: "8px 0 0",
              paddingTop: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <span
              style={{ fontSize: "16px", fontWeight: 700, color: "#111827" }}
            >
              Total
            </span>
            <span
              style={{
                fontSize: "20px",
                fontWeight: 700,
                color: isReminder ? variant.totalColor : "#f97316",
              }}
            >
              {money(order.total_amount)}
            </span>
          </div>
        </div>

        <div style={{ ...dividerStyle, marginTop: 20 }} />

        <p
          style={{
            margin: 0,
            textAlign: "center",
            fontSize: "11px",
            color: "#9ca3af",
            lineHeight: 1.6,
          }}
        >
          Thank you for your order!
          <br />
          Homemade with care · Arefa&apos;s Kitchen
        </p>

        {isReminder && (
          <p
            style={{
              margin: "12px 0 0",
              padding: "8px 10px",
              backgroundColor: variant.noteBg,
              border: `1px solid ${variant.noteBorder}`,
              borderRadius: "8px",
              textAlign: "center",
              fontSize: "12px",
              fontWeight: 700,
              color: variant.noteColor,
              lineHeight: 1.45,
            }}
          >
            If paid please share screenshot
          </p>
        )}
      </div>
    </div>
  );
};
