export type ClockPosition = {
  x: number;
  y: number;
};

export type ClockDefinition = {
  id: string;
  name: string;
  timeZone: string;
  weatherLocation?: string;
  color: string;
  isCustom: boolean;
  size?: "standard" | "wide";
  position: ClockPosition;
};

export const CLOCK_STORAGE_KEY = "custom-world-clock.clocks";

export type TimeZoneOption = {
  label: string;
  value: string;
};

const timezoneCity = (timeZone: string) =>
  timeZone.split("/").pop()?.replaceAll("_", " ") ?? timeZone;

const formatTimeZoneLabel = (timeZone: string) => {
  if (timeZone === "UTC") return "UTC";
  const parts = timeZone.split("/");
  return `${timezoneCity(timeZone)}, ${parts[0].replaceAll("_", " ")}`;
};

export const TIME_ZONE_OPTIONS: TimeZoneOption[] = [
  ...new Set([...Intl.supportedValuesOf("timeZone"), "UTC"]),
]
  .sort((left, right) => left.localeCompare(right))
  .map((value) => ({ value, label: formatTimeZoneLabel(value) }));

export const DEFAULT_CLOCKS: ClockDefinition[] = [
  {
    id: "manila",
    name: "PH / SG / MY / CN / TW",
    timeZone: "Asia/Manila",
    weatherLocation: "Manila",
    color: "#23d5d5",
    isCustom: false,
    position: { x: 0, y: 0 },
  },
  {
    id: "tokyo",
    name: "Korea / Japan",
    timeZone: "Asia/Tokyo",
    weatherLocation: "Tokyo",
    color: "#a78bfa",
    isCustom: false,
    position: { x: 374, y: 0 },
  },
  {
    id: "vietnam",
    name: "Vietnam",
    timeZone: "Asia/Ho_Chi_Minh",
    weatherLocation: "Ho Chi Minh City",
    color: "#fbbf24",
    isCustom: false,
    position: { x: 748, y: 0 },
  },
  {
    id: "portugal",
    name: "Portugal",
    timeZone: "Europe/Lisbon",
    weatherLocation: "Lisbon",
    color: "#fb7185",
    isCustom: false,
    position: { x: 0, y: 224 },
  },
  {
    id: "arizona",
    name: "Arizona (USA)",
    timeZone: "America/Phoenix",
    weatherLocation: "Phoenix",
    color: "#60a5fa",
    isCustom: false,
    position: { x: 374, y: 224 },
  },
];

export type ClockStoreSnapshot = {
  clocks: ClockDefinition[];
  error: string;
};

const serverSnapshot: ClockStoreSnapshot = {
  clocks: DEFAULT_CLOCKS,
  error: "",
};
let clientSnapshot = serverSnapshot;
let hasLoaded = false;
const clockListeners = new Set<() => void>();

const isClockDefinition = (value: unknown): value is ClockDefinition => {
  if (typeof value !== "object" || value === null) return false;

  const clock = value as Record<string, unknown>;
  const position = clock.position;

  if (
    typeof clock.id !== "string" ||
    typeof clock.name !== "string" ||
    typeof clock.timeZone !== "string" ||
    (clock.weatherLocation !== undefined &&
      typeof clock.weatherLocation !== "string") ||
    (clock.size !== undefined &&
      clock.size !== "standard" &&
      clock.size !== "wide") ||
    typeof clock.color !== "string" ||
    !/^#[\da-f]{6}$/i.test(clock.color) ||
    typeof clock.isCustom !== "boolean" ||
    typeof position !== "object" ||
    position === null
  ) {
    return false;
  }

  const coordinates = position as Record<string, unknown>;
  if (
    typeof coordinates.x !== "number" ||
    !Number.isFinite(coordinates.x) ||
    coordinates.x < 0 ||
    typeof coordinates.y !== "number" ||
    !Number.isFinite(coordinates.y) ||
    coordinates.y < 0
  ) {
    return false;
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: clock.timeZone });
    return true;
  } catch {
    return false;
  }
};

export const parseStoredClocks = (value: string): ClockDefinition[] => {
  const parsed: unknown = JSON.parse(value);

  if (!Array.isArray(parsed) || !parsed.every(isClockDefinition)) {
    throw new Error("Saved clocks have an invalid format.");
  }

  return parsed;
};

const loadClientSnapshot = () => {
  if (hasLoaded || typeof window === "undefined") return clientSnapshot;

  hasLoaded = true;
  try {
    const savedClocks = window.localStorage.getItem(CLOCK_STORAGE_KEY);
    if (savedClocks !== null) {
      clientSnapshot = { clocks: parseStoredClocks(savedClocks), error: "" };
    } else {
      const width = window.innerWidth - 64;
      const columns = Math.max(1, Math.min(3, Math.floor((width + 24) / 374)));
      clientSnapshot = {
        clocks: DEFAULT_CLOCKS.map((clock, index) => ({
          ...clock,
          position: {
            x: (index % columns) * 374,
            y: Math.floor(index / columns) * 224,
          },
        })),
        error: "",
      };
    }
  } catch (error) {
    console.error("Unable to load saved world clocks.", error);
    clientSnapshot = {
      clocks: DEFAULT_CLOCKS,
      error: "Your saved clocks could not be loaded. Changes may not persist.",
    };
  }

  return clientSnapshot;
};

export const getClockSnapshot = () =>
  typeof window === "undefined" ? serverSnapshot : loadClientSnapshot();

export const getServerClockSnapshot = () => serverSnapshot;

export const subscribeToClocks = (listener: () => void) => {
  clockListeners.add(listener);
  loadClientSnapshot();
  return () => {
    clockListeners.delete(listener);
  };
};

const notifyClockListeners = () => {
  clockListeners.forEach((listener) => listener());
};

const persistClockSnapshot = (clocks: ClockDefinition[]) => {
  try {
    window.localStorage.setItem(CLOCK_STORAGE_KEY, JSON.stringify(clocks));
    clientSnapshot = { clocks, error: "" };
  } catch (error) {
    console.error("Unable to save world clocks.", error);
    clientSnapshot = {
      clocks,
      error: "Your clocks could not be saved in this browser.",
    };
  }
};

export const updateClocks = (
  update: (clocks: ClockDefinition[]) => ClockDefinition[],
  persist = true,
) => {
  const current = loadClientSnapshot();
  const clocks = update(current.clocks);
  clientSnapshot = { ...current, clocks };
  if (persist && typeof window !== "undefined") {
    persistClockSnapshot(clocks);
  }
  notifyClockListeners();
};

export const saveClocks = () => {
  const { clocks } = loadClientSnapshot();
  if (typeof window !== "undefined") {
    persistClockSnapshot(clocks);
    notifyClockListeners();
  }
};

export const formatClockTime = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);

export const formatClockDate = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
