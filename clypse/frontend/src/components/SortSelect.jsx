import { useEffect, useId, useRef, useState } from 'react';

export default function SortSelect({ value, options, onChange, label = 'Sort movies' }) {
  const listboxId = useId();
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const pendingFocusIndex = useRef(null);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [open, setOpen] = useState(false);
  const [renderMenu, setRenderMenu] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    setActiveIndex(selectedIndex);
  }, [selectedIndex]);

  useEffect(() => {
    if (open) {
      setMenuVisible(false);
      setRenderMenu(true);
      const timer = setTimeout(() => setMenuVisible(true), 0);
      return () => clearTimeout(timer);
    }

    setMenuVisible(false);
    const timer = setTimeout(() => setRenderMenu(false), 150);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (open && renderMenu) {
      const focusIndex = pendingFocusIndex.current ?? selectedIndex;
      pendingFocusIndex.current = null;
      optionRefs.current[focusIndex]?.focus();
    }
  }, [open, renderMenu, selectedIndex]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsidePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open, selectedIndex]);

  const focusOption = (index) => {
    const nextIndex = Math.max(0, Math.min(options.length - 1, index));
    setActiveIndex(nextIndex);
    optionRefs.current[nextIndex]?.focus();
  };

  const openMenu = (index = selectedIndex) => {
    pendingFocusIndex.current = index;
    setActiveIndex(index);
    setOpen(true);
  };

  const selectOption = (option) => {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (open) focusOption(activeIndex + 1);
      else openMenu(Math.min(selectedIndex + 1, options.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) focusOption(activeIndex - 1);
      else openMenu(Math.max(selectedIndex - 1, 0));
    } else if (event.key === 'Home') {
      event.preventDefault();
      openMenu(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      openMenu(options.length - 1);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    } else if ((event.key === 'Enter' || event.key === ' ') && !open) {
      event.preventDefault();
      openMenu();
    }
  };

  const handleOptionKeyDown = (event, index) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusOption(index + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusOption(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusOption(options.length - 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectOption(options[index]);
    }
  };

  return (
    <div className="sort-select" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="sort-select__trigger"
        aria-label={`${label}: ${selectedOption.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        <svg className="sort-select__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5 4v12m0 0-3-3m3 3 3-3M15 16V4m0 0-3 3m3-3 3 3" />
        </svg>
        <span className="sort-select__label">{selectedOption.label}</span>
        <svg className="sort-select__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m5 7 5 5 5-5" />
        </svg>
      </button>

      {renderMenu && (
        <div
          id={listboxId}
          className={`sort-select__menu${menuVisible ? ' sort-select__menu--visible' : ''}`}
          role="listbox"
          aria-label={`${label} options`}
          aria-hidden={!open}
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => { optionRefs.current[index] = element; }}
              type="button"
              role="option"
              aria-selected={option.value === value}
              tabIndex={open && activeIndex === index ? 0 : -1}
              className={`sort-select__option${option.value === value ? ' sort-select__option--selected' : ''}`}
              onClick={() => selectOption(option)}
              onKeyDown={(event) => handleOptionKeyDown(event, index)}
            >
              <span>{option.label}</span>
              {option.value === value && (
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="m4 10 4 4 8-8" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
