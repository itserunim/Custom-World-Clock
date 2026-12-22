"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { TIME_ZONE_OPTIONS } from "@/lib/clocks";

type AddClockFormProps = {
  onAddClock: (
    name: string,
    timeZone: string,
    color: string,
    weatherLocation: string,
  ) => void;
};

export default function AddClockForm({ onAddClock }: AddClockFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("Tokyo");
  const [nameWasEdited, setNameWasEdited] = useState(false);
  const [timeZone, setTimeZone] = useState("Asia/Tokyo");
  const [weatherLocation, setWeatherLocation] = useState("Tokyo");
  const [search, setSearch] = useState("");
  const [color, setColor] = useState("#23d5d5");
  const searchRef = useRef<HTMLInputElement>(null);

  const filteredTimeZones = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return TIME_ZONE_OPTIONS;
    return TIME_ZONE_OPTIONS.filter(
      ({ label, value }) =>
        label.toLocaleLowerCase().includes(query) ||
        value.toLocaleLowerCase().includes(query),
    );
  }, [search]);

  useEffect(() => {
    if (!isOpen) return;
    searchRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const location = weatherLocation.trim();
    if (!location) return;
    onAddClock(name.trim() || location, timeZone, color, location);
    setIsOpen(false);
    setSearch("");
  };

  return (
    <>
      <button
        className="add-clock-trigger"
        onClick={() => setIsOpen(true)}
        type="button"
      >
        <span aria-hidden="true">＋</span>
        Add a timezone
      </button>
      {isOpen && (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <section
            aria-labelledby="add-clock-title"
            aria-modal="true"
            className="add-clock-dialog"
            role="dialog"
          >
            <div className="add-clock-dialog__heading">
              <div>
                <p className="section-kicker">PERSONALIZE YOUR WORLD</p>
                <h2 id="add-clock-title">Add a place</h2>
                <p>Pick a timezone and a city for local weather.</p>
              </div>
              <button
                aria-label="Close dialog"
                className="dialog-close"
                onClick={() => setIsOpen(false)}
                type="button"
              >
                ×
              </button>
            </div>
            <form className="add-clock__form" onSubmit={handleSubmit}>
              <label className="field">
                <span>Search all time zones</span>
                <input
                  autoComplete="off"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Try Europe, Tokyo, or UTC..."
                  ref={searchRef}
                  type="search"
                  value={search}
                />
              </label>
              <div
                aria-label="Time zones"
                className="timezone-results"
                role="listbox"
              >
                {filteredTimeZones.length ? (
                  filteredTimeZones.map((option) => (
                    <button
                      aria-selected={timeZone === option.value}
                      className={
                        timeZone === option.value
                          ? "timezone-option timezone-option--selected"
                          : "timezone-option"
                      }
                      key={option.value}
                      onClick={() => {
                        setTimeZone(option.value);
                        const city =
                          option.value === "UTC"
                            ? "UTC"
                            : (option.value
                                .split("/")
                                .pop()
                                ?.replaceAll("_", " ") ?? option.value);
                        setWeatherLocation(city);
                        if (!nameWasEdited) setName(city);
                      }}
                      role="option"
                      type="button"
                    >
                      <span>{option.label}</span>
                      <code>{option.value}</code>
                    </button>
                  ))
                ) : (
                  <p className="timezone-empty">No matching time zones.</p>
                )}
              </div>
              <div className="add-clock__details">
                <label className="field">
                  <span>Clock name</span>
                  <input
                    autoComplete="off"
                    maxLength={36}
                    onChange={(event) => {
                      setName(event.target.value);
                      setNameWasEdited(true);
                    }}
                    placeholder="Optional"
                    value={name}
                  />
                </label>
                <label className="field">
                  <span>Weather city</span>
                  <input
                    autoComplete="off"
                    onChange={(event) => setWeatherLocation(event.target.value)}
                    required
                    value={weatherLocation}
                  />
                </label>
                <label className="field field--color">
                  <span>Accent</span>
                  <span className="color-picker">
                    <input
                      aria-label="Choose clock accent color"
                      onChange={(event) => setColor(event.target.value)}
                      type="color"
                      value={color}
                    />
                    <span>{color.toUpperCase()}</span>
                  </span>
                </label>
              </div>
              <div className="add-clock__actions">
                <button
                  className="dialog-cancel"
                  onClick={() => setIsOpen(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button className="add-clock__submit" type="submit">
                  Add clock <span aria-hidden="true">↗</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
