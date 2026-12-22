"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { DragEvent } from "react";
import ClockCard from "@/components/ClockCard";
import AddClockForm from "@/components/AddClockForm";
import {
  DEFAULT_CLOCKS,
  getClockSnapshot,
  getServerClockSnapshot,
  saveClocks,
  subscribeToClocks,
  updateClocks,
} from "@/lib/clocks.ts";

const subscribeToClient = () => () => {};
const getClientStatus = () => true;
const getServerStatus = () => false;
const subscribeToTime = (listener: () => void) => {
  const interval = window.setInterval(listener, 1000);
  return () => window.clearInterval(interval);
};
const getCurrentTime = () => Math.floor(Date.now() / 1000) * 1000;
const getServerTime = () => 0;

export default function ClockDashboard() {
  const { clocks, error: storageError } = useSyncExternalStore(
    subscribeToClocks,
    getClockSnapshot,
    getServerClockSnapshot,
  );
  const isHydrated = useSyncExternalStore(
    subscribeToClient,
    getClientStatus,
    getServerStatus,
  );
  const timestamp = useSyncExternalStore(
    subscribeToTime,
    getCurrentTime,
    getServerTime,
  );

  const time = isHydrated ? new Date(timestamp) : null;
  const fullscreenContainerRef = useRef<HTMLDivElement>(null);
  const draggedClockIdRef = useRef<string | null>(null);
  const lastDragTargetRef = useRef<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const handleAddClock = (
    name: string,
    timeZone: string,
    color: string,
    weatherLocation: string,
  ) => {
    updateClocks((current) => [
      ...current,
      {
        id: `clock-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        name,
        timeZone,
        weatherLocation,
        color,
        isCustom: true,
        size: "standard",
        position: { x: 0, y: 0 },
      },
    ]);
  };

  const handleRemoveClock = (id: string) => {
    updateClocks((current) => current.filter((clock) => clock.id !== id));
  };

  const handleToggleSize = (id: string) => {
    updateClocks((current) =>
      current.map((clock) =>
        clock.id === id
          ? {
              ...clock,
              size: clock.size === "wide" ? "standard" : "wide",
            }
          : clock,
      ),
    );
  };

  const handleClockDragStart = (
    event: DragEvent<HTMLButtonElement>,
    id: string,
  ) => {
    draggedClockIdRef.current = id;
    lastDragTargetRef.current = null;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  };

  const handleClockDragOver = (
    event: DragEvent<HTMLElement>,
    targetId: string,
  ) => {
    event.preventDefault();
    const sourceId = draggedClockIdRef.current;
    if (!sourceId || sourceId === targetId || lastDragTargetRef.current === targetId) {
      return;
    }

    lastDragTargetRef.current = targetId;
    updateClocks(
      (current) => {
        const sourceIndex = current.findIndex((clock) => clock.id === sourceId);
        const targetIndex = current.findIndex((clock) => clock.id === targetId);
        if (sourceIndex < 0 || targetIndex < 0) return current;
        const reordered = [...current];
        const [movedClock] = reordered.splice(sourceIndex, 1);
        reordered.splice(targetIndex, 0, movedClock);
        return reordered;
      },
      false,
    );
  };

  const handleClockDragEnd = () => {
    draggedClockIdRef.current = null;
    lastDragTargetRef.current = null;
    saveClocks();
  };

  const handleResetDashboard = () => {
    updateClocks(() => DEFAULT_CLOCKS);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await fullscreenContainerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Error toggling fullscreen mode:", err);
    }
  };

  return (
    <main className="dashboard">
      <div className="dashboard__content" ref={fullscreenContainerRef}>
        <header className="dashboard__header">
          <div className="dashboard__brand">
            <span aria-hidden="true" className="dashboard__brand-mark">
              ◷
            </span>
            <span>MERIDIAN</span>
          </div>
          <div className="dashboard__header-actions">
            <span className="dashboard__live-status">
              <span className="dashboard__live-dot" />
              LIVE WORLD TIME
            </span>
            <AddClockForm onAddClock={handleAddClock} />
          </div>
        </header>

        <section aria-labelledby="clocks-title" className="clock-section">
          <div className="clock-section__heading">
            <div>
              <p className="section-kicker">YOUR WORLD, IN SYNC</p>
              <h1 id="clocks-title">
                Time, <span>everywhere.</span>
              </h1>
              <p className="clock-section__intro">
                Keep your favorite places close, wherever the day takes you.
              </p>
            </div>
            <div className="clock-section__actions">
              <span className="clock-section__tip">Drag to rearrange</span>
              <button
                className="utility-button"
                onClick={handleResetDashboard}
                type="button"
              >
                Restore defaults
              </button>
              <button
                className="utility-button utility-button--highlight"
                onClick={toggleFullscreen}
                type="button"
              >
                {isFullscreen ? "Exit full screen" : "Expand view"}
                <span aria-hidden="true">{isFullscreen ? "↙" : "↗"}</span>
              </button>
            </div>
          </div>

          {storageError && (
            <p className="storage-warning" role="status">
              {storageError}
            </p>
          )}

          <div
            aria-label="World clocks"
            className="clock-grid"
            data-fullscreen={isFullscreen}
          >
            {isHydrated && time ? (
              clocks.map((clock) => (
                <ClockCard
                  clock={clock}
                  key={clock.id}
                  onRemove={handleRemoveClock}
                  onToggleSize={handleToggleSize}
                  onDragStart={handleClockDragStart}
                  onDragOver={handleClockDragOver}
                  onDragEnd={handleClockDragEnd}
                  time={time}
                />
              ))
            ) : (
              <p className="clock-grid__loading">Tuning into the world...</p>
            )}
          </div>
        </section>

        <footer className="dashboard__footer">
          <span>ONE WORLD. MANY MOMENTS.</span>
          <span>TIME UPDATES EVERY SECOND</span>
        </footer>
      </div>
    </main>
  );
}
