"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { DragEvent } from "react";
import {
  formatClockDate,
  formatClockTime,
  type ClockDefinition,
} from "@/lib/clocks.ts";
import AnalogClock from "./AnalogClock";

type ClockCardProps = {
  clock: ClockDefinition;
  time: Date;
  onRemove: (id: string) => void;
  onToggleSize: (id: string) => void;
  onDragStart: (event: DragEvent<HTMLButtonElement>, id: string) => void;
  onDragOver: (event: DragEvent<HTMLElement>, id: string) => void;
  onDragEnd: () => void;
};

export default function ClockCard({
  clock,
  time,
  onRemove,
  onToggleSize,
  onDragStart,
  onDragOver,
  onDragEnd,
}: ClockCardProps) {
  const style = {
    "--clock-accent": clock.color,
  } as CSSProperties & Record<"--clock-accent", string>;
  const weatherLocation =
    clock.weatherLocation ??
    clock.timeZone.split("/").pop()?.replaceAll("_", " ") ??
    "UTC";
  const [weather, setWeather] = useState<{
    temperature: number | null;
    loading: boolean;
    unavailable: boolean;
  }>({ temperature: null, loading: true, unavailable: false });

  useEffect(() => {
    let active = true;
    let loadingRequest = false;
    const controller = new AbortController();

    const loadWeather = async () => {
      if (loadingRequest) return;
      loadingRequest = true;
      setWeather((current) => ({ ...current, loading: true }));
      try {
        const geocodingUrl = new URL(
          "https://geocoding-api.open-meteo.com/v1/search",
        );
        geocodingUrl.search = new URLSearchParams({
          name: weatherLocation,
          count: "1",
          language: "en",
          format: "json",
        }).toString();
        const geocodingResponse = await fetch(geocodingUrl, {
          signal: controller.signal,
        });
        if (!geocodingResponse.ok) {
          throw new Error("Weather location lookup failed.");
        }
        const geocodingData = (await geocodingResponse.json()) as {
          results?: { latitude: number; longitude: number }[];
        };
        const location = geocodingData.results?.[0];
        if (!location) throw new Error("Weather location was not found.");

        const weatherUrl = new URL(
          "https://api.open-meteo.com/v1/forecast",
        );
        weatherUrl.search = new URLSearchParams({
          latitude: String(location.latitude),
          longitude: String(location.longitude),
          current: "temperature_2m",
          temperature_unit: "celsius",
          timezone: "auto",
        }).toString();
        const weatherResponse = await fetch(weatherUrl, {
          signal: controller.signal,
        });
        if (!weatherResponse.ok) {
          throw new Error("Current weather lookup failed.");
        }
        const weatherData = (await weatherResponse.json()) as {
          current?: { temperature_2m?: number };
        };
        const temperature = weatherData.current?.temperature_2m;
        if (typeof temperature !== "number" || !Number.isFinite(temperature)) {
          throw new Error("Current temperature is unavailable.");
        }
        if (active) {
          setWeather({ temperature, loading: false, unavailable: false });
        }
      } catch {
        if (active && !controller.signal.aborted) {
          setWeather({ temperature: null, loading: false, unavailable: true });
        }
      } finally {
        loadingRequest = false;
      }
    };

    void loadWeather();
    const intervalId = window.setInterval(loadWeather, 30 * 60 * 1000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [weatherLocation]);

  const size = clock.size ?? "standard";

  return (
    <article
      className={`clock-card${size === "wide" ? " clock-card--wide" : ""}`}
      style={style}
      onDragOver={(event) => onDragOver(event, clock.id)}
    >
      <div className="clock-card__surface">
        <div className="clock-card__topline">
          <div className="clock-card__controls">
            <button
              aria-label={`Drag ${clock.name} clock to rearrange`}
              className="clock-card__drag"
              draggable
              onDragEnd={onDragEnd}
              onDragStart={(event) => onDragStart(event, clock.id)}
              title="Drag to rearrange"
              type="button"
            >
              <span aria-hidden="true">⠿</span>
            </button>
            <span className="clock-card__zone">
              {clock.timeZone.replaceAll("_", " ")}
            </span>
          </div>
          <button
            aria-label={`Remove ${clock.name} clock`}
            className="clock-card__remove"
            onClick={() => onRemove(clock.id)}
            type="button"
          >
            ×
          </button>
        </div>

        <div className="clock-card__main">
          <div>
            <p className="clock-card__name">{clock.name}</p>
            <p className="clock-card__time">
              {formatClockTime(time, clock.timeZone)}
            </p>
            <p className="clock-card__date">
              {formatClockDate(time, clock.timeZone)}
            </p>
          </div>
          <AnalogClock
            time={time}
            timeZone={clock.timeZone}
            color={clock.color}
            size={size}
          />
        </div>

        <div className="clock-card__footer">
          <div className="clock-card__weather" aria-live="polite">
            <span aria-hidden="true" className="clock-card__weather-icon">
              °
            </span>
            <span className="clock-card__weather-copy">
              <span className="clock-card__weather-label">
                {weatherLocation}
              </span>
              <span className="clock-card__weather-reading">
                {weather.temperature !== null
                  ? `${Math.round(weather.temperature)}°C`
                  : weather.loading
                    ? "Loading"
                    : weather.unavailable
                      ? "Unavailable"
                      : "—"}
              </span>
            </span>
          </div>
          {clock.isCustom && (
            <button
              aria-label={`${size === "wide" ? "Shrink" : "Expand"} ${clock.name} clock`}
              className="clock-card__resize"
              onClick={() => onToggleSize(clock.id)}
              type="button"
            >
              {size === "wide" ? "Shrink" : "Expand"}
              <span aria-hidden="true">{size === "wide" ? "↙" : "↗"}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
