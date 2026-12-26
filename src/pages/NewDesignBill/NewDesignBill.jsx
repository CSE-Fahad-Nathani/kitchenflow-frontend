import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Loader2,
  Pencil,
  Search,
  X,
} from "lucide-react";
import { searchDishes } from "../../api/dishApi";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import DateInput from "../../components/DateInput";
import { todayInputValue } from "../../utils/datewiseCalc";

const SEED_DISH = "Mutton Keema Green";

const inputClass =
  "w-full h-10 bg-stone-50 border border-stone-200 rounded-xl px-2.5 text-[13px] font-semibold text-stone-900 outline-none focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100 transition-all";

const FALLBACK_DISHES = [
  {
    dish_id: "demo-1",
    dish_name: "Mutton Keema",
    variants: [{ variant_id: "v1", variant_name: "Regular", price: 180 }],
  },
  {
    dish_id: "demo-2",
    dish_name: "Mutton Keema Red",
    variants: [{ variant_id: "v2", variant_name: "Regular", price: 200 }],
  },
  {
    dish_id: "demo-3",
    dish_name: "Mutton Keema Green",
    variants: [{ variant_id: "v3", variant_name: "Regular", price: 200 }],
  },
  {
    dish_id: "demo-4",
    dish_name: "Mutton Curry",
    variants: [{ variant_id: "v4", variant_name: "Regular", price: 220 }],
  },
];

const filterFallback = (query) => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return FALLBACK_DISHES.filter((dish) =>
    dish.dish_name.toLowerCase().includes(q)
  );
};

const fetchDishSuggestions = async (query) => {
  try {
    const data = await searchDishes(query);
    if (Array.isArray(data) && data.length > 0) return data;
  } catch (error) {
    console.error(error);
  }
  return filterFallback(query);
};

const SuggestionList = ({ dishes, onPick }) => (
  <div className="animate-dropdown absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg z-20 max-h-40 overflow-y-auto scrollbar-none">
    {dishes.map((dish) => (
      <button
        key={dish.dish_id}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onPick(dish)}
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
);

const FieldShell = ({ children, hint }) => (
  <div className="rounded-2xl bg-white border border-orange-300 shadow-[0_0_0_3px_rgba(249,115,22,0.12)] p-3 space-y-2">
    <div className="flex gap-2 items-center">
      <div className="shrink-0 w-6 h-6 rounded-lg bg-orange-500 text-white flex items-center justify-center">
        <span className="text-[11px] font-bold">1</span>
      </div>
      <div className="relative flex-1 min-w-0">{children}</div>
    </div>
    {hint ? (
      <p className="text-[11px] text-stone-500 leading-snug pl-8">{hint}</p>
    ) : null}
  </div>
);

/** 1. Current production logic */
const SolutionCurrent = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const lastSelectedRef = useRef("");
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setSuggestions([]);
    lastSelectedRef.current = "";
  }, [remountKey]);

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
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName]);

  return (
    <FieldShell hint="Starts filled like edit mode. Dropdown often reopens because lastSelected is empty after remount.">
      <input
        value={dishName}
        onChange={(e) => {
          lastSelectedRef.current = "";
          setDishName(e.target.value);
        }}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            lastSelectedRef.current = dish.dish_name;
            setDishName(dish.dish_name);
            setSuggestions([]);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 2. Lock after select + Edit */
const SolutionLockEdit = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [locked, setLocked] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setLocked(true);
    setSuggestions([]);
  }, [remountKey]);

  useEffect(() => {
    if (locked || !debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName, locked]);

  if (locked) {
    return (
      <FieldShell hint="Selected dish stays locked. Tap Edit to search again.">
        <div className="h-10 px-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-stone-900 truncate flex items-center gap-1.5">
            <Check size={14} className="text-emerald-600 shrink-0" />
            {dishName}
          </span>
          <button
            type="button"
            onClick={() => setLocked(false)}
            className="press-scale h-7 px-2 rounded-lg text-[11px] font-semibold text-orange-700 bg-white border border-orange-200 flex items-center gap-1"
          >
            <Pencil size={11} />
            Edit
          </button>
        </div>
      </FieldShell>
    );
  }

  return (
    <FieldShell hint="Editing unlocked. Pick a suggestion to lock again.">
      <input
        autoFocus
        value={dishName}
        onChange={(e) => setDishName(e.target.value)}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            setDishName(dish.dish_name);
            setSuggestions([]);
            setLocked(true);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 3. Skip search while dish_id is set */
const SolutionDishIdGuard = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [dishId, setDishId] = useState("demo-1");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setDishId("demo-1");
    setSuggestions([]);
  }, [remountKey]);

  useEffect(() => {
    if (dishId || !debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName, dishId]);

  return (
    <FieldShell hint="Search stays off while a saved dish is selected. Typing clears the lock.">
      <input
        value={dishName}
        onChange={(e) => {
          setDishId(null);
          setDishName(e.target.value);
        }}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            setDishId(dish.dish_id);
            setDishName(dish.dish_name);
            setSuggestions([]);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 4. Seed lastSelected from current name on mount */
const SolutionSeedOnMount = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const lastSelectedRef = useRef(SEED_DISH);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    lastSelectedRef.current = SEED_DISH;
    setSuggestions([]);
  }, [remountKey]);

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
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      if (debouncedDishName === lastSelectedRef.current) {
        setSuggestions([]);
        setSearching(false);
        return;
      }
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName]);

  return (
    <FieldShell hint="On edit/remount, current dish name is treated as already selected.">
      <input
        value={dishName}
        onChange={(e) => {
          lastSelectedRef.current = "";
          setDishName(e.target.value);
        }}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            requestIdRef.current += 1;
            lastSelectedRef.current = dish.dish_name;
            setDishName(dish.dish_name);
            setSuggestions([]);
            setSearching(false);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 5. Cancel in-flight search on select */
const SolutionCancelInflight = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const lastSelectedRef = useRef(SEED_DISH);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setSuggestions([]);
    lastSelectedRef.current = SEED_DISH;
    requestIdRef.current += 1;
  }, [remountKey]);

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
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName]);

  return (
    <FieldShell hint="Type Mutton, pick a dish. Late search results are ignored after select.">
      <input
        value={dishName}
        onChange={(e) => {
          lastSelectedRef.current = "";
          setDishName(e.target.value);
        }}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            requestIdRef.current += 1;
            lastSelectedRef.current = dish.dish_name;
            setDishName(dish.dish_name);
            setSuggestions([]);
            setSearching(false);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 6. Close on blur / outside tap */
const SolutionCloseOnBlur = ({ remountKey }) => {
  const wrapRef = useRef(null);
  const [dishName, setDishName] = useState(SEED_DISH);
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setSuggestions([]);
    setOpen(false);
  }, [remountKey]);

  useEffect(() => {
    if (!open || !debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName, open]);

  useEffect(() => {
    const onDoc = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, []);

  return (
    <FieldShell hint="Dropdown closes when you tap outside or leave the field.">
      <div ref={wrapRef}>
        <input
          value={dishName}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setDishName(e.target.value);
            setOpen(true);
          }}
          placeholder="Search or type dish name"
          className={`${inputClass} ${searching ? "pr-8" : ""}`}
        />
        {searching && (
          <Loader2
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
          />
        )}
        {open && suggestions.length > 0 && !searching && (
          <SuggestionList
            dishes={suggestions}
            onPick={(dish) => {
              setDishName(dish.dish_name);
              setSuggestions([]);
              setOpen(false);
            }}
          />
        )}
      </div>
    </FieldShell>
  );
};

/** 7. Suppress until user types again */
const SolutionDirtyFlag = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [dirty, setDirty] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setDirty(false);
    setSuggestions([]);
  }, [remountKey]);

  useEffect(() => {
    if (!dirty || !debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName, dirty]);

  return (
    <FieldShell hint="After select or remount, suggestions stay closed until you type.">
      <input
        value={dishName}
        onChange={(e) => {
          setDirty(true);
          setDishName(e.target.value);
        }}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {dirty && suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            setDishName(dish.dish_name);
            setSuggestions([]);
            setDirty(false);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 8. Exact match auto-close */
const SolutionExactMatch = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setSuggestions([]);
  }, [remountKey]);

  useEffect(() => {
    if (!debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      const list = data || [];
      const exact = list.some(
        (dish) =>
          dish.dish_name.trim().toLowerCase() ===
          debouncedDishName.trim().toLowerCase()
      );
      setSuggestions(exact ? [] : list);
      setSearching(false);
    });
  }, [debouncedDishName]);

  return (
    <FieldShell hint="If the typed name exactly matches a dish, the dropdown stays closed.">
      <input
        value={dishName}
        onChange={(e) => setDishName(e.target.value)}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            requestIdRef.current += 1;
            setDishName(dish.dish_name);
            setSuggestions([]);
            setSearching(false);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 9. Bottom sheet picker */
const SolutionBottomSheet = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const debouncedQuery = useDebouncedValue(query, 250);

  useEffect(() => {
    setDishName(SEED_DISH);
    setOpen(false);
    setQuery("");
  }, [remountKey]);

  useEffect(() => {
    if (!open) return;
    if (!debouncedQuery.trim()) {
      setSuggestions(FALLBACK_DISHES);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedQuery).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedQuery, open]);

  return (
    <>
      <FieldShell hint="Tap the field to open a sheet. Picking a dish closes it fully.">
        <button
          type="button"
          onClick={() => {
            setQuery(dishName);
            setOpen(true);
          }}
          className={`${inputClass} text-left flex items-center justify-between gap-2`}
        >
          <span className={dishName ? "text-stone-900" : "text-stone-400"}>
            {dishName || "Search or type dish name"}
          </span>
          <Search size={14} className="text-stone-400 shrink-0" />
        </button>
      </FieldShell>

      {open && (
        <div
          className="fixed inset-0 z-[10000] bg-stone-950/45 flex items-end"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md mx-auto bg-white rounded-t-3xl max-h-[70dvh] overflow-hidden flex flex-col"
          >
            <div className="px-4 pt-3 pb-2 border-b border-stone-100">
              <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3" />
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dish"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-10 h-10 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {searching ? (
                <p className="text-center text-[12px] text-stone-500 py-6">
                  Searching…
                </p>
              ) : (
                suggestions.map((dish) => (
                  <button
                    key={dish.dish_id}
                    type="button"
                    onClick={() => {
                      setDishName(dish.dish_name);
                      setOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-stone-800 active:bg-orange-50"
                  >
                    {dish.dish_name}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

/** 10. Selected pill + Change */
const SolutionSelectedPill = ({ remountKey }) => {
  const [dishName, setDishName] = useState(SEED_DISH);
  const [editing, setEditing] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  useEffect(() => {
    setDishName(SEED_DISH);
    setEditing(false);
    setSuggestions([]);
  }, [remountKey]);

  useEffect(() => {
    if (!editing || !debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName, editing]);

  if (!editing) {
    return (
      <FieldShell hint="Chosen dish becomes a pill. Change reopens search.">
        <div className="h-10 px-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-stone-900 truncate">
            {dishName}
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="press-scale h-7 px-2 rounded-lg text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200"
          >
            Change
          </button>
        </div>
      </FieldShell>
    );
  }

  return (
    <FieldShell hint="Pick a dish to return to the pill.">
      <input
        autoFocus
        value={dishName}
        onChange={(e) => setDishName(e.target.value)}
        placeholder="Search or type dish name"
        className={`${inputClass} ${searching ? "pr-8" : ""}`}
      />
      {searching && (
        <Loader2
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
        />
      )}
      {suggestions.length > 0 && !searching && (
        <SuggestionList
          dishes={suggestions}
          onPick={(dish) => {
            setDishName(dish.dish_name);
            setSuggestions([]);
            setEditing(false);
          }}
        />
      )}
    </FieldShell>
  );
};

/** 11. Pill + Change, wait until type, close on outside tap */
const SolutionPillChangeDirtyBlur = ({ remountKey }) => {
  const wrapRef = useRef(null);
  const [committedName, setCommittedName] = useState(SEED_DISH);
  const [dishName, setDishName] = useState(SEED_DISH);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const dishNameRef = useRef(dishName);
  const committedNameRef = useRef(committedName);
  const debouncedDishName = useDebouncedValue(dishName, 350);

  dishNameRef.current = dishName;
  committedNameRef.current = committedName;

  const closeEditing = () => {
    requestIdRef.current += 1;
    const typedName = dishNameRef.current.trim();
    const nextName = typedName || committedNameRef.current;
    setCommittedName(nextName);
    setDishName(nextName);
    setEditing(false);
    setDirty(false);
    setOpen(false);
    setSuggestions([]);
    setSearching(false);
  };

  useEffect(() => {
    setCommittedName(SEED_DISH);
    setDishName(SEED_DISH);
    setEditing(false);
    setDirty(false);
    setOpen(false);
    setSuggestions([]);
    setSearching(false);
  }, [remountKey]);

  useEffect(() => {
    if (!editing || !dirty || !open || !debouncedDishName.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    fetchDishSuggestions(debouncedDishName).then((data) => {
      if (requestId !== requestIdRef.current) return;
      setSuggestions(data || []);
      setSearching(false);
    });
  }, [debouncedDishName, dirty, editing, open]);

  useEffect(() => {
    if (!editing) return undefined;
    const onDoc = (e) => {
      if (!wrapRef.current?.contains(e.target)) closeEditing();
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [editing]);

  if (!editing) {
    return (
      <FieldShell hint="Pill + Change. After Change, suggestions wait until you type. Outside tap saves what you typed.">
        <div className="h-10 px-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-stone-900 truncate">
            {committedName}
          </span>
          <button
            type="button"
            onClick={() => {
              setDishName(committedName);
              setEditing(true);
              setDirty(false);
              setOpen(false);
              setSuggestions([]);
            }}
            className="press-scale h-7 px-2 rounded-lg text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200"
          >
            Change
          </button>
        </div>
      </FieldShell>
    );
  }

  return (
    <FieldShell hint="Type to see suggestions. Pick a dish, or tap outside to keep what you typed.">
      <div ref={wrapRef}>
        <input
          autoFocus
          value={dishName}
          onChange={(e) => {
            setDishName(e.target.value);
            setDirty(true);
            setOpen(true);
          }}
          placeholder="Search or type dish name"
          className={`${inputClass} ${searching ? "pr-8" : ""}`}
        />
        {searching && (
          <Loader2
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-orange-400 animate-spin"
          />
        )}
        {open && dirty && suggestions.length > 0 && !searching && (
          <SuggestionList
            dishes={suggestions}
            onPick={(dish) => {
              requestIdRef.current += 1;
              setCommittedName(dish.dish_name);
              setDishName(dish.dish_name);
              setSuggestions([]);
              setSearching(false);
              setDirty(false);
              setOpen(false);
              setEditing(false);
            }}
          />
        )}
      </div>
    </FieldShell>
  );
};

const SOLUTIONS = [
  {
    id: 1,
    name: "Current logic",
    note: "Same as /orders/standard today.",
    Comp: SolutionCurrent,
  },
  {
    id: 2,
    name: "Lock + Edit",
    note: "Best for mobile: selected dish locks, Edit unlocks.",
    Comp: SolutionLockEdit,
  },
  {
    id: 3,
    name: "Search only when unlocked by typing",
    note: "Keeps dropdown closed while a saved dish_id is set.",
    Comp: SolutionDishIdGuard,
  },
  {
    id: 4,
    name: "Treat loaded name as already selected",
    note: "Fixes edit/remount without changing the input look.",
    Comp: SolutionSeedOnMount,
  },
  {
    id: 5,
    name: "Ignore late search after select",
    note: "Stops an old search response from reopening the list.",
    Comp: SolutionCancelInflight,
  },
  {
    id: 6,
    name: "Close on outside tap",
    note: "Dropdown hides when focus leaves the field.",
    Comp: SolutionCloseOnBlur,
  },
  {
    id: 7,
    name: "Wait until user types",
    note: "No search on load. Suggestions appear only after typing.",
    Comp: SolutionDirtyFlag,
  },
  {
    id: 8,
    name: "Exact match hides list",
    note: "If the name already matches a dish, keep the list closed.",
    Comp: SolutionExactMatch,
  },
  {
    id: 9,
    name: "Bottom sheet picker",
    note: "Search happens in a sheet, so the row dropdown cannot stick.",
    Comp: SolutionBottomSheet,
  },
  {
    id: 10,
    name: "Selected pill + Change",
    note: "After pick, show a compact selected dish with Change.",
    Comp: SolutionSelectedPill,
  },
  {
    id: 11,
    name: "Pill + Change + type + outside tap",
    note: "Combination of 10, 6 and 7: pill, wait until type, close outside.",
    Comp: SolutionPillChangeDirtyBlur,
  },
];

const NewDesignBill = () => {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayInputValue);
  const [remountKey, setRemountKey] = useState(0);

  const simulateEditOrDateChange = () => {
    setRemountKey((prev) => prev + 1);
  };

  const hint = useMemo(
    () =>
      "Type Mutton, pick a dish, then tap Simulate. #1 should reopen the list; #2–#11 should stay closed.",
    []
  );

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#FAF8F5] pb-24">
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/orders/standard")}
            className="press-scale w-9 h-9 rounded-xl bg-white border border-stone-200/80 flex items-center justify-center text-stone-700"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15.5px] font-bold text-stone-900 leading-tight">
              Dish Suggest Designs
            </h1>
            <p className="text-[11px] text-stone-500">
              11 options · #1 is current
            </p>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
          <DateInput
            value={date}
            onChange={(value) => {
              setDate(value);
              simulateEditOrDateChange();
            }}
            placeholder="Select date"
          />
          <button
            type="button"
            onClick={simulateEditOrDateChange}
            className="press-scale h-9 px-3 rounded-xl text-[12px] font-semibold text-white bg-stone-900"
          >
            Simulate
          </button>
        </div>
        <p className="text-[11px] text-stone-500 mt-2 leading-snug">{hint}</p>
      </header>

      <main className="px-3.5 py-4 space-y-5">
        {SOLUTIONS.map(({ id, name, note, Comp }) => (
          <section key={`${id}-${remountKey}`} className="space-y-2">
            <div className="px-0.5">
              <h2 className="text-[12.5px] font-bold text-stone-800">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-stone-900 text-white text-[11px] mr-1.5 tabular-nums">
                  {id}
                </span>
                {name}
              </h2>
              <p className="text-[11px] text-stone-500 mt-0.5 pl-7">{note}</p>
            </div>
            <Comp remountKey={remountKey} />
          </section>
        ))}
      </main>
    </div>
  );
};

export default NewDesignBill;
