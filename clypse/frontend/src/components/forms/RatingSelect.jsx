import { useEffect, useId, useRef, useState } from 'react';

const RATING_OPTIONS = ['10', '9', '8', '7', '6', '5', '4', '3', '2', '1'];

export default function RatingSelect({
  id,
  labelId,
  value,
  invalid,
  onChange,
  onBlur
}) {
  const listboxId = useId();
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const pendingFocusIndex = useRef(null);
  const selectedIndex = RATING_OPTIONS.indexOf(String(value));
  const [open, setOpen] = useState(false);
  const [renderMenu, setRenderMenu] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, selectedIndex));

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
      const focusIndex = pendingFocusIndex.current ?? Math.max(0, selectedIndex);
      pendingFocusIndex.current = null;
      setActiveIndex(focusIndex);
      optionRefs.current[focusIndex]?.focus();
    }
  }, [open, renderMenu, selectedIndex]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsidePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
        onBlur();
      }
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open, onBlur]);

  const openMenu = (index = Math.max(0, selectedIndex)) => {
    const nextIndex = Math.max(0, Math.min(RATING_OPTIONS.length - 1, index));
    pendingFocusIndex.current = nextIndex;
    setActiveIndex(nextIndex);
    setOpen(true);
  };

  const focusOption = (index) => {
    const nextIndex = (index + RATING_OPTIONS.length) % RATING_OPTIONS.length;
    setActiveIndex(nextIndex);
    optionRefs.current[nextIndex]?.focus();
  };

  const closeMenu = (returnFocus = false) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const selectRating = (rating) => {
    onChange(rating);
    onBlur();
    closeMenu(true);
  };

  const handleFocusOut = (event) => {
    if (!containerRef.current?.contains(event.relatedTarget)) {
      onBlur();
      closeMenu();
    }
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (open) focusOption(activeIndex + 1);
      else openMenu(selectedIndex < 0 ? 0 : selectedIndex);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) focusOption(activeIndex - 1);
      else openMenu(selectedIndex < 0 ? RATING_OPTIONS.length - 1 : selectedIndex);
    } else if (event.key === 'Home') {
      event.preventDefault();
      if (open) focusOption(0);
      else openMenu(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      if (open) focusOption(RATING_OPTIONS.length - 1);
      else openMenu(RATING_OPTIONS.length - 1);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      closeMenu(true);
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
      focusOption(RATING_OPTIONS.length - 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectRating(RATING_OPTIONS[index]);
    }
  };

  return (
    <div className="rating-select" ref={containerRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`rating-select__trigger${value ? ' rating-select__trigger--selected' : ' rating-select__trigger--placeholder'}`}
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-invalid={invalid ? 'true' : 'false'}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        onBlur={handleFocusOut}
      >
        <span>{value ? `${value} / 10` : 'Select a rating…'}</span>
        <svg className="rating-select__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m5 7 5 5 5-5" />
        </svg>
      </button>

      {renderMenu && (
        <div
          id={listboxId}
          className={`rating-select__menu${menuVisible ? ' rating-select__menu--visible' : ''}`}
          role="listbox"
          aria-labelledby={labelId}
          aria-hidden={!open}
        >
          {RATING_OPTIONS.map((rating, index) => (
            <button
              key={rating}
              ref={(element) => { optionRefs.current[index] = element; }}
              type="button"
              role="option"
              aria-selected={String(value) === rating}
              tabIndex={open && activeIndex === index ? 0 : -1}
              className={`rating-select__option${String(value) === rating ? ' rating-select__option--selected' : ''}`}
              onClick={() => selectRating(rating)}
              onKeyDown={(event) => handleOptionKeyDown(event, index)}
              onBlur={handleFocusOut}
            >
              <span>{rating} / 10</span>
              {String(value) === rating && (
                <svg className="rating-select__check" viewBox="0 0 20 20" fill="none" aria-hidden="true">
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
