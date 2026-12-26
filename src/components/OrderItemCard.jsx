import { useEffect, useRef, useState } from "react";
import { Loader2, Minus, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { searchDishes } from "../api/dishApi";
import { useDebouncedValue } from "../hooks/useDebouncedValue";

const inputClass =
  "w-full h-10 bg-stone-50 border border-stone-200 rounded-xl px-2.5 text-[13px] text-stone-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all";

const OrderItemCard = ({
  item,
  index,
  isActive = false,
  onActivate,
  onChange,
  onDelete,
  onAddDishNow,
  addingDish = false,
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [nameEditing, setNameEditing] = useState(() => !item.dish_name?.trim());
  const [nameDirty, setNameDirty] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [draftName, setDraftName] = useState(item.dish_name || "");
  const nameWrapRef = useRef(null);
  const requestIdRef = useRef(0);
  const itemRef = useRef(item);
  const draftNameRef = useRef(draftName);

  itemRef.current = item;
  draftNameRef.current = draftName;

  const stepQuantity = (delta) => {
    const current = itemRef.current;
    const nextQty = Math.max(1, Number(current.quantity || 1) + delta);
    if (nextQty === Number(current.quantity)) return;

    onChange(index, {
      ...current,
      quantity: nextQty,
      total: nextQty * Number(current.unit_price || 0),
    });
  };

  const debouncedDishName = useDebouncedValue(draftName, 350);
  const isNewDishCandidate = Boolean(item.dish_name?.trim() && !item.dish_id);
  const isComplete = Boolean(item.dish_name?.trim() && Number(item.total) > 0);
  const showCompact = !isActive && isComplete;
  const showNameInput = nameEditing || !item.dish_name?.trim();

  const lockDishName = () => {
    requestIdRef.current += 1;
    setNameEditing(false);
    setNameDirty(false);
    setSuggestionsOpen(false);
    setSuggestions([]);
    setSearching(false);
  };

  const commitTypedName = () => {
    const typed = draftNameRef.current.trim();
    const current = itemRef.current;

    if (!typed) {
      if (current.dish_name?.trim()) {
        setDraftName(current.dish_name);
        lockDishName();
      } else {
        setNameDirty(false);
        setSuggestionsOpen(false);
        setSuggestions([]);
        setSearching(false);
      }
      return;
    }

    if (typed !== (current.dish_name || "").trim()) {
      onChange(index, {
        ...current,
        dish_name: typed,
        dish_id: null,
        variant_id: null,
        variants: [],
        saveNewDish: true,
      });
    }

    setDraftName(typed);
    lockDishName();
  };

  const selectDish = (dish) => {
    const current = itemRef.current;
    const dishVariants = dish.variants || [];
    const single = dishVariants.length === 1 ? dishVariants[0] : null;
    const qty = Number(current.quantity || 1);

    requestIdRef.current += 1;
    onChange(index, {
      ...current,
      dish_id: dish.dish_id,
      dish_name: dish.dish_name,
      variant_id: single ? single.variant_id : null,
      variant_name: single ? single.variant_name : "",
      unit_price: single ? Number(single.price) : 0,
      total: single ? Number(single.price) * qty : 0,
      variants: dishVariants,
      saveNewDish: false,
    });
    setDraftName(dish.dish_name);
    lockDishName();
  };

  useEffect(() => {
    if (nameEditing) return;
    setDraftName(item.dish_name || "");
  }, [item.dish_name, nameEditing]);

  useEffect(() => {
    if (
      !nameEditing ||
      !nameDirty ||
      !suggestionsOpen ||
      !debouncedDishName.trim()
    ) {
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
  }, [debouncedDishName, nameDirty, nameEditing, suggestionsOpen]);

  useEffect(() => {
    if (!nameEditing) return undefined;

    const onDoc = (e) => {
      if (!nameWrapRef.current?.contains(e.target)) commitTypedName();
    };

    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [nameEditing, index, onChange]);

  const updateField = (field, value) => {
    const updated = {
      ...item,
      [field]: value,
    };

    if (field === "quantity" || field === "unit_price") {
      updated.total = Number(updated.quantity) * Number(updated.unit_price);
    }

    if (field === "total") {
      updated.unit_price = Number(value) / Number(updated.quantity || 1);
    }

    onChange(index, updated);
  };

  const selectVariant = (variant) => {
    onChange(index, {
      ...item,
      variant_id: variant.variant_id,
      variant_name: variant.variant_name,
      unit_price: Number(variant.price),
      total: Number(variant.price) * Number(item.quantity),
      variants: item.variants,
    });
  };

  const variants = item.variants || [];

  // Compact 1-line receipt row when inactive & complete
  if (showCompact) {
    return (
      <div
        onClick={onActivate}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onActivate?.();
        }}
        className="press-scale bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_4px_rgba(28,25,23,0.03)] px-3 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer active:border-orange-200"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="shrink-0 w-6 h-6 rounded-lg bg-stone-100 text-stone-600 text-[11px] font-bold flex items-center justify-center tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-stone-900 truncate leading-tight">
              {item.dish_name}
              {item.variant_name ? (
                <span className="text-stone-400 font-medium">
                  {" "}
                  · {item.variant_name}
                </span>
              ) : null}
            </p>
            <p className="text-[11.5px] text-stone-500 mt-0.5 tabular-nums">
              {item.quantity} × ₹{Number(item.unit_price || 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[14px] font-bold text-orange-600 tabular-nums">
            ₹{Number(item.total || 0).toLocaleString("en-IN")}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(index);
            }}
            aria-label="Delete item"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 active:text-red-500 active:bg-red-50"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onFocus={onActivate}
      onPointerDown={onActivate}
      className="rounded-2xl bg-white border border-orange-300 shadow-[0_0_0_3px_rgba(249,115,22,0.12)] p-3 space-y-2.5 transition-all"
    >
      {/* Dish Name Row */}
      <div className="flex gap-2 items-center">
        <div className="shrink-0 w-6 h-6 rounded-lg bg-orange-500 text-white flex items-center justify-center">
          <span className="text-[11px] font-bold tabular-nums">
            {index + 1}
          </span>
        </div>

        {showNameInput ? (
          <div ref={nameWrapRef} className="relative flex-1 min-w-0">
            <input
              autoFocus={isActive}
              placeholder="Search or type dish name"
              value={draftName}
              onChange={(e) => {
                setDraftName(e.target.value);
                setNameDirty(true);
                setSuggestionsOpen(true);
                setNameEditing(true);
              }}
              className={`${inputClass} font-semibold ${searching ? "pr-8" : ""}`}
            />

            {searching && (
              <Loader2
                size={14}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
              />
            )}

            {suggestionsOpen &&
              nameDirty &&
              suggestions.length > 0 &&
              !searching && (
                <div className="animate-dropdown absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg z-20 max-h-40 overflow-y-auto scrollbar-none">
                  {suggestions.map((dish) => (
                    <button
                      key={dish.dish_id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectDish(dish)}
                      className="w-full text-left px-3 py-2.5 text-[13px] font-medium text-stone-800 active:bg-orange-50 border-b border-stone-100 last:border-0 flex items-center justify-between gap-2"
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
        ) : (
          <div className="flex-1 min-w-0 h-10 px-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-stone-900 truncate">
              {item.dish_name}
            </span>
            <button
              type="button"
              onClick={() => {
                setDraftName(item.dish_name || "");
                setNameEditing(true);
                setNameDirty(false);
                setSuggestionsOpen(false);
                setSuggestions([]);
              }}
              className="press-scale h-7 px-2 rounded-lg text-[11px] font-semibold text-orange-700 bg-white border border-orange-200"
            >
              Change
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => onDelete(index)}
          aria-label="Delete item"
          className="press-scale w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-red-500 bg-red-50/70 active:bg-red-100 border border-red-100"
        >
          <Trash2 size={15} />
        </button>
      </div>

      {/* Variants */}
      <div className="space-y-2">
        {variants.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {variants.map((variant) => {
              const selected =
                item.variant_id === variant.variant_id ||
                item.variant_name === variant.variant_name;

              return (
                <button
                  key={variant.variant_id}
                  type="button"
                  onClick={() => selectVariant(variant)}
                  className={`press-scale shrink-0 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors tabular-nums ${
                    selected
                      ? "bg-orange-500 text-white shadow-sm"
                      : "bg-stone-100 text-stone-700"
                  }`}
                >
                  {variant.variant_name}
                  <span
                    className={selected ? "text-orange-100" : "text-stone-400"}
                  >
                    {" "}
                    ₹{variant.price}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <input
          list={`variants-${index}`}
          placeholder="Variant (e.g. Full, Half, Plate)"
          value={item.variant_name}
          onChange={(e) => {
            const value = e.target.value;
            const matched = variants.find((v) => v.variant_name === value);

            if (matched) {
              selectVariant(matched);
              return;
            }

            onChange(index, {
              ...item,
              variant_id: null,
              variant_name: value,
            });
          }}
          className={inputClass}
        />

        <datalist id={`variants-${index}`}>
          {variants.map((variant) => (
            <option key={variant.variant_id} value={variant.variant_name} />
          ))}
        </datalist>
      </div>

      {/* Qty (tap to step) / Price / Total */}
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
        <div className="flex items-center bg-stone-50 border border-stone-200 rounded-xl h-10 select-none">
          <button
            type="button"
            onClick={() => stepQuantity(-1)}
            className="press-scale w-8 h-full flex items-center justify-center text-stone-600 active:text-orange-600"
            aria-label="Decrease quantity"
          >
            <Minus size={14} strokeWidth={2.5} />
          </button>

          <input
            type="number"
            inputMode="numeric"
            min="1"
            value={item.quantity}
            onChange={(e) =>
              updateField("quantity", Number(e.target.value) || 1)
            }
            className="w-8 text-center bg-transparent outline-none text-[13.5px] font-bold text-stone-900 tabular-nums"
          />

          <button
            type="button"
            onClick={() => stepQuantity(1)}
            className="press-scale w-8 h-full flex items-center justify-center text-stone-600 active:text-orange-600"
            aria-label="Increase quantity"
          >
            <Plus size={14} strokeWidth={2.5} />
          </button>
        </div>

        <div className="relative min-w-0">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 text-[12px] font-medium">
            ₹
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            placeholder="Price"
            value={item.unit_price || ""}
            onChange={(e) =>
              updateField("unit_price", Number(e.target.value) || 0)
            }
            className={`${inputClass} pl-6 tabular-nums`}
          />
        </div>

        <div className="relative min-w-0">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-orange-500 text-[12px] font-bold">
            ₹
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            placeholder="Total"
            value={item.total || ""}
            onChange={(e) => updateField("total", Number(e.target.value) || 0)}
            className="w-full h-10 bg-orange-50 border border-orange-200 rounded-xl pl-6 pr-2.5 text-[13.5px] font-bold text-orange-600 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all tabular-nums"
          />
        </div>
      </div>

      {/* Save new dish helper */}
      {isNewDishCandidate && (
        <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-2.5 space-y-2">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={item.saveNewDish !== false}
              onChange={(e) =>
                onChange(index, {
                  ...item,
                  saveNewDish: e.target.checked,
                })
              }
              className="mt-0.5 accent-orange-500"
            />
            <span className="text-[12px] font-medium text-stone-700 leading-snug">
              Save as new dish when creating bill
              <span className="block text-[11px] font-normal text-stone-500">
                Needs variant + price
              </span>
            </span>
          </label>

          <button
            type="button"
            disabled={addingDish}
            onClick={() => onAddDishNow?.(index)}
            className="press-scale w-full h-9 rounded-xl text-[12px] font-semibold text-orange-700 bg-white border border-orange-200 flex items-center justify-center gap-1.5 active:bg-orange-50 disabled:opacity-60"
          >
            {addingDish ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Adding…
              </>
            ) : (
              <>
                <UtensilsCrossed size={13} />
                Add dish now
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default OrderItemCard;
