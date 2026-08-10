import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

// A text input that debounces keystrokes into `onSearch(query)`, shows the
// results in a dropdown, and reports the chosen item via `onSelect`. Used
// wherever a form needs to link an *existing* record (e.g. picking the User
// account to promote to Staff) rather than typing a raw numeric ID.
export default function EntityPicker({ selectedLabel, onClear, onSearch, onSelect, renderOption, placeholder }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const handle = setTimeout(() => {
      onSearch(query)
        .then((items) => setResults(items))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    function onClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  if (selectedLabel) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-ink-950/10 bg-surface px-3 py-2 text-sm">
        <span>{selectedLabel}</span>
        <button type="button" onClick={onClear} className="text-ink-800/40 hover:text-accent-rose">
          <X size={15} />
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-2 rounded-lg border border-ink-950/10 bg-surface px-3 py-2">
        <Search size={15} className="text-ink-800/40" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-ink-800/40"
        />
      </div>
      {open && query.trim() ? (
        <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-ink-950/10 bg-surface-card shadow-pop">
          {loading ? (
            <p className="px-3 py-2 text-sm text-ink-800/40">Searching…</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-ink-800/40">No matches.</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item);
                  setQuery("");
                  setResults([]);
                  setOpen(false);
                }}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-muted"
              >
                {renderOption(item)}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
