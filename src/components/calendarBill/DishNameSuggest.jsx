import { useEffect, useMemo, useRef, useState } from "react";

/** Frontend-only dish name suggestions for Calendar Bill */
export const CALENDAR_DISH_SUGGESTIONS = [
  "Veg-Tiffin",
  "Mini Veg-Tiffin",
  "Non-Veg Tiffin",
  "Mini Non-Veg Tiffin",
  "Customized Tiffin",
  "Customized Veg-Tiffin",
  "Customized Non-Veg Tiffin",
  "Custom Menu",
];

const DishNameSuggest = ({
  value = "",
  onChange,
  placeholder = "e.g. Veg-Tiffin",
  className = "",
}) => {
  const wrapRef = useRef(null);
  const draftRef = useRef(value);
  const valueRef = useRef(value);
  const [editing, setEditing] = useState(() => !value.trim());
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  draftRef.current = draft;
  valueRef.current = value;

  const filtered = useMemo(() => {
    const q = draft.trim().toLowerCase();
    if (!q) return [];
    return CALENDAR_DISH_SUGGESTIONS.filter((name) =>
      name.toLowerCase().includes(q)
    );
  }, [draft]);

  const lockName = (nextName) => {
    const typed = (nextName ?? draftRef.current).trim();
    const current = (valueRef.current || "").trim();
    const saved = typed || current;
    if (saved && saved !== current) onChange?.(saved);
    setDraft(saved);
    setEditing(!saved);
    setDirty(false);
    setOpen(false);
  };

  useEffect(() => {
    if (editing) return;
    setDraft(value || "");
    if (!value.trim()) setEditing(true);
  }, [value, editing]);

  useEffect(() => {
    if (!editing) return undefined;

    const onDoc = (e) => {
      if (!wrapRef.current?.contains(e.target)) lockName();
    };

    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [editing]);

  const showInput = editing || !value.trim();
  const showList = showInput && dirty && open && filtered.length > 0;

  if (!showInput) {
    return (
      <div className="h-10 px-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-stone-900 truncate">
          {value}
        </span>
        <button
          type="button"
          onClick={() => {
            setDraft(value || "");
            setEditing(true);
            setDirty(false);
            setOpen(false);
          }}
          className="press-scale h-7 px-2 rounded-lg text-[11px] font-semibold text-orange-700 bg-white border border-orange-200"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative">
      <input
        type="text"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setDirty(true);
          setOpen(true);
          setEditing(true);
        }}
        placeholder={placeholder}
        autoComplete="off"
        className={className}
      />

      {showList ? (
        <div className="animate-dropdown absolute left-0 right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-30 max-h-44 overflow-y-auto scrollbar-none">
          {filtered.map((name) => (
            <button
              key={name}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange?.(name);
                setDraft(name);
                setEditing(false);
                setDirty(false);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-gray-700 active:bg-orange-50 border-b border-gray-50 last:border-0"
            >
              {name}
              {name.startsWith("Customized") || name === "Custom Menu" ? (
                <span className="ml-1.5 text-[10px] font-semibold text-amber-600">
                  custom
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {!draft.trim() ? (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {CALENDAR_DISH_SUGGESTIONS.slice(0, 4).map((name) => (
            <button
              key={name}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange?.(name);
                setDraft(name);
                setEditing(false);
                setDirty(false);
                setOpen(false);
              }}
              className="press-scale px-2 py-1 rounded-md text-[10.5px] font-semibold text-orange-700 bg-orange-50 border border-orange-100"
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default DishNameSuggest;
