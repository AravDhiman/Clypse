import { useState } from 'react';

/**
 * Accessible tablist. Panels stay mounted so a form on an inactive tab
 * (the review composer) is not wiped when the reader checks Cast.
 */
export default function Tabs({ tabs, label = 'Sections', initialId }) {
  const [activeId, setActiveId] = useState(initialId || tabs[0]?.id);

  const onKeyDown = (event) => {
    const index = tabs.findIndex((tab) => tab.id === activeId);
    if (index < 0) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;

    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = tabs[(index + direction + tabs.length) % tabs.length];
    setActiveId(next.id);
  };

  return (
    <div className="tabs">
      <div className="tabs__list" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((tab) => {
          const selected = activeId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              className={`tabs__tab${selected ? ' tabs__tab--active' : ''}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`panel-${tab.id}`}
          aria-labelledby={`tab-${tab.id}`}
          hidden={activeId !== tab.id}
          className="tabs__panel"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
