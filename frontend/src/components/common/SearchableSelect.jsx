import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

function normalizeOptions(options) {
  return options.map((option) => {
    if (option && typeof option === "object") {
      return {
        value: String(option.value ?? ""),
        label: String(option.label ?? option.value ?? ""),
      };
    }

    return { value: String(option), label: String(option) };
  });
}

export default function SearchableSelect({
  id,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  disabled = false,
  required = false,
  clearable = true,
  clearValue = "",
  noResultsMessage = "No matching options found.",
  className = "",
  "aria-label": ariaLabel,
}) {
  const generatedId = useId();
  const inputId = id || `searchable-select-${generatedId}`;
  const listboxId = `${inputId}-options`;
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const popupRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [popupStyle, setPopupStyle] = useState({});
  const normalizedOptions = useMemo(() => normalizeOptions(options), [options]);
  const selectedValue = value == null ? "" : String(value);
  const selectedOption = normalizedOptions.find((option) => option.value === selectedValue);
  const filteredOptions = normalizedOptions.filter((option) =>
    option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const selectedLabel = selectedOption?.label ?? selectedValue;

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.setCustomValidity(
        required && !selectedValue ? "Please select an option from the list." : "",
      );
    }
  }, [required, selectedValue]);

  useEffect(() => {
    if (activeIndex >= 0) {
      document.getElementById(`${listboxId}-${activeIndex}`)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeIndex, listboxId]);

  useEffect(() => {
    if (!open) return undefined;

    function updatePosition() {
      const bounds = inputRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const margin = 8;
      const below = window.innerHeight - bounds.bottom - margin;
      const above = bounds.top - margin;
      const opensAbove = below < 180 && above > below;
      const availableSpace = opensAbove ? above : below;
      const maxHeight = Math.max(80, Math.min(240, availableSpace - 4));
      const width = Math.min(bounds.width, window.innerWidth - margin * 2);
      const left = Math.max(margin, Math.min(bounds.left, window.innerWidth - width - margin));
      const top = opensAbove
        ? Math.max(margin, bounds.top - maxHeight - 4)
        : Math.min(bounds.bottom + 4, window.innerHeight - maxHeight - margin);

      setPopupStyle({ left, top, width, maxHeight });
    }

    function handlePointerDown(event) {
      if (
        !rootRef.current?.contains(event.target) &&
        !popupRef.current?.contains(event.target)
      ) {
        setOpen(false);
        setQuery("");
        setActiveIndex(-1);
      }
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  function openDropdown() {
    if (disabled) return;
    setQuery("");
    setActiveIndex(-1);
    setOpen(true);
  }

  function emitChange(nextValue) {
    onChange?.({
      target: { name, value: nextValue },
      currentTarget: { name, value: nextValue },
    });
  }

  function chooseOption(option) {
    emitChange(option.value);
    setQuery("");
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.setCustomValidity("");
  }

  function clearSelection() {
    emitChange(clearValue);
    setQuery("");
    setActiveIndex(-1);
    setOpen(true);
    inputRef.current?.focus();
    inputRef.current?.setCustomValidity(
      required && !clearValue ? "Please select an option from the list." : "",
    );
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openDropdown();
        setActiveIndex(event.key === "ArrowDown" ? 0 : filteredOptions.length - 1);
        return;
      }

      if (filteredOptions.length === 0) return;
      setActiveIndex((current) => {
        if (event.key === "ArrowDown") {
          return current < 0 ? 0 : (current + 1) % filteredOptions.length;
        }
        return current < 0
          ? filteredOptions.length - 1
          : (current - 1 + filteredOptions.length) % filteredOptions.length;
      });
      return;
    }

    if (event.key === "Enter" && open && filteredOptions.length > 0) {
      event.preventDefault();
      chooseOption(filteredOptions[activeIndex >= 0 ? activeIndex : 0]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setQuery("");
      setActiveIndex(-1);
    } else if (event.key === "Tab") {
      setOpen(false);
      setQuery("");
      setActiveIndex(-1);
    }
  }

  const inputClassNames = [
    "searchable-select-input",
    clearable && selectedValue ? "searchable-select-input-clearable" : "",
    className,
  ].filter(Boolean).join(" ");

  const dropdown = open && typeof document !== "undefined" ? createPortal(
    <div
      className="searchable-select-dropdown"
      id={listboxId}
      role="listbox"
      ref={popupRef}
      style={popupStyle}
    >
      {filteredOptions.length > 0 ? filteredOptions.map((option, index) => (
        <div
          className={`searchable-select-option ${index === activeIndex ? "active" : ""}`}
          id={`${listboxId}-${index}`}
          key={`${option.value}-${index}`}
          role="option"
          aria-selected={option.value === selectedValue}
          onMouseDown={(event) => event.preventDefault()}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => chooseOption(option)}
        >
          {option.label}
        </div>
      )) : (
        <div className="searchable-select-no-results" role="status">
          {noResultsMessage}
        </div>
      )}
    </div>,
    document.body,
  ) : null;

  return (
    <div className="searchable-select" ref={rootRef}>
      {name && <input type="hidden" name={name} value={selectedValue} disabled={disabled} />}
      <div className="searchable-select-control">
        <input
          id={inputId}
          ref={inputRef}
          className={inputClassNames}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
          autoComplete="off"
          disabled={disabled}
          required={required && !selectedValue}
          placeholder={open ? "Type to search..." : placeholder}
          value={open ? query : selectedLabel}
          onFocus={openDropdown}
          onClick={() => { if (!open) openDropdown(); }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
            inputRef.current?.setCustomValidity(
              required && !selectedValue ? "Please select an option from the list." : "",
            );
          }}
          onKeyDown={handleKeyDown}
          onInvalid={() => {
            inputRef.current?.setCustomValidity("Please select an option from the list.");
          }}
        />
        {clearable && selectedValue && (
          <button
            className="searchable-select-clear"
            type="button"
            aria-label="Clear selection"
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={clearSelection}
          >
            ×
          </button>
        )}
        <button
          className="searchable-select-toggle"
          type="button"
          tabIndex={-1}
          aria-label={open ? "Hide options" : "Show options"}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (open) {
              setOpen(false);
              setQuery("");
              setActiveIndex(-1);
            } else {
              inputRef.current?.focus();
            }
          }}
        />
      </div>
      {dropdown}
    </div>
  );
}
