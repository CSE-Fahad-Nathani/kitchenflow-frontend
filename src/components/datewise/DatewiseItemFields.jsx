import { useEffect, useRef, useState } from "react";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { searchDishes } from "../../api/dishApi";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

const itemFieldClass =
  "w-full h-10 bg-white border border-stone-200 rounded-xl px-2.5 text-[13px] text-stone-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

/**
 * Date-wise item fields with dish search suggestions and hold-to-increment stepper.
 */
const DatewiseItemFields = ({ item, onChange, onRemove }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const lastSelectedRef = useRef("");
  const requestIdRef = useRef(0);
  const itemRef = useRef(item);
  const holdTimeoutRef = useRef(null);
  const holdIntervalRef = useRef(null);
  itemRef.current = item;

  const stopHold = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const stepQuantity = (delta) => {
    const current = itemRef.current;
    const nextQty = Math.max(1, Number(current.quantity || 1) + delta);
    if (nextQty === Number(current.quantity)) return;
    onChange({ quantity: String(nextQty) });
  };

  const startHold = (delta) => (e) => {
    e.preventDefault();
    stopHold();
    stepQuantity(delta);

    let ticks = 0;
    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        ticks += 1;
        stepQuantity(delta);
        if (ticks === 10) {
          clearInterval(holdIntervalRef.current);
          holdIntervalRef.current = setInterval(() => {
            stepQuantity(delta);
          }, 50);
        }
      }, 110);
    }, 350);
  };

  const debouncedDishName = useDebouncedValue(item.dish_name || "", 350);
  const variants = item.variants || [];

  useEffect(() => {
    if (!debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    if (debouncedDishName === lastSelectedRef.current) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setSearching(true);

    const fetchData = async () => {
      try {
        const data = await searchDishes(debouncedDishName);
        if (requestId !== requestIdRef.current) return;
        setSuggestions(data || []);
      } catch (error) {
        console.error(error);
        if (requestId !== requestIdRef.current) return;
        setSuggestions([]);
      } finally {
        if (requestId === requestIdRef.current) {
          setSearching(false);
        }
      }
    };

    fetchData();
  }, [debouncedDishName]);

  const selectDish = (dish) => {
    lastSelectedRef.current = dish.dish_name;
    const first = dish.variants?.[0];

    onChange({
      dish_name: dish.dish_name,
      variants: dish.variants || [],
      variant_name: first?.variant_name || "",
      price: first ? String(Number(first.price) || "") : item.price,
    });
    setSuggestions([]);
  };

  const selectVariant = (variant) => {
    onChange({
      variant_name: variant.variant_name || "",
      price: String(Number(variant.price) || ""),
    });
  };

  const updateQuantity = (next) => {
    const n = Math.max(1, Number(next) || 1);
    onChange({ quantity: String(n) });
  };

  return (
    <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-2.5 space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            value={item.dish_name}
            onChange={(e) => {
              lastSelectedRef.current = "";
              onChange({
                dish_name: e.target.value,
                variants: [],
                variant_name: item.variant_name,
              });
            }}
            placeholder="Dish name"
            autoComplete="off"
            className={`${itemFieldClass} font-semibold ${
              searching ? "pr-8" : ""
            }`}
          />

          {searching && (
            <Loader2
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
            />
          )}

          {suggestions.length > 0 && !searching && (
            <div className="animate-dropdown absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg z-30 max-h-40 overflow-y-auto scrollbar-none">
              {suggestions.map((dish) => (
                <button
                  key={dish.dish_id}
                  type="button"
                  onClick={() => selectDish(dish)}
                  className="w-full text-left px-3 py-2 text-[13px] font-medium text-stone-800 active:bg-orange-50 border-b border-stone-100 last:border-0 flex items-center justify-between gap-2"
                >
                  <span className="truncate">{dish.dish_name}</span>
                  {dish.variants?.length === 1 && (
                    <span className="text-[11.5px] font-semibold text-orange-600 tabular-nums shrink-0">
                      ₹{dish.variants[0].price}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onRemove}
          aria-label="Delete item"
          className="press-scale w-10 h-10 rounded-xl bg-red-50/70 border border-red-100 text-red-500 flex items-center justify-center shrink-0 active:bg-red-100"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {variants.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
          {variants.map((variant) => {
            const selected = item.variant_name === variant.variant_name;

            return (
              <button
                key={variant.variant_id || variant.variant_name}
                type="button"
                onClick={() => selectVariant(variant)}
                className={`press-scale shrink-0 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors tabular-nums ${
                  selected
                    ? "bg-orange-500 text-white"
                    : "bg-white text-stone-700 border border-stone-200"
                }`}
              >
                {variant.variant_name}
                <span className={selected ? "text-orange-100" : "text-stone-400"}>
                  {" "}
                  ₹{variant.price}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto_88px] gap-2">
        <input
          value={item.variant_name}
          onChange={(e) => {
            const value = e.target.value;
            const matched = variants.find((v) => v.variant_name === value);
            if (matched) {
              selectVariant(matched);
              return;
            }
            onChange({ variant_name: value });
          }}
          placeholder="Variant (opt.)"
          className={itemFieldClass}
        />

        <div className="flex items-center bg-white border border-stone-200 rounded-xl h-10 shrink-0 select-none">
          <button
            type="button"
            onPointerDown={startHold(-1)}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            onContextMenu={(e) => e.preventDefault()}
            className="press-scale w-8 h-full flex items-center justify-center text-stone-600 active:text-orange-600 touch-none"
            aria-label="Decrease quantity"
          >
            <Minus size={13} strokeWidth={2.5} />
          </button>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={item.quantity}
            onChange={(e) => updateQuantity(e.target.value)}
            className="w-7 text-center bg-transparent outline-none text-[13px] font-bold text-stone-900 tabular-nums"
            aria-label="Quantity"
          />
          <button
            type="button"
            onPointerDown={startHold(1)}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            onContextMenu={(e) => e.preventDefault()}
            className="press-scale w-8 h-full flex items-center justify-center text-stone-600 active:text-orange-600 touch-none"
            aria-label="Increase quantity"
          >
            <Plus size={13} strokeWidth={2.5} />
          </button>
        </div>

        <div className="relative">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px]">
            ₹
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            value={item.price}
            onChange={(e) => onChange({ price: e.target.value })}
            placeholder="Rate"
            className={`${itemFieldClass} pl-6 tabular-nums`}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <input
          value={item.note}
          onChange={(e) => onChange({ note: e.target.value })}
          placeholder="Item note (optional)"
          className="flex-1 h-8 bg-white border border-stone-200 rounded-lg px-2.5 text-[12px] text-stone-700 outline-none focus:border-orange-400"
        />
        {(Number(item.quantity) > 0 || Number(item.price) > 0) && (
          <span className="text-[12px] font-bold text-orange-600 shrink-0 tabular-nums">
            {money((Number(item.quantity) || 0) * (Number(item.price) || 0))}
          </span>
        )}
      </div>
    </div>
  );
};

export default DatewiseItemFields;
