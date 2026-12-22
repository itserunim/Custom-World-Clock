"use client";

export default function AnalogClock({
  time,
  timeZone,
  color,
  size = "standard",
}: {
  time: Date;
  timeZone: string;
  color: string;
  size?: "standard" | "wide";
}) {
  // Extract exact regional time variables
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false,
  });

  const parts = formatter.formatToParts(time);
  const hours = parseInt(
    parts.find((p) => p.type === "hour")?.value || "0",
    10,
  );
  const minutes = parseInt(
    parts.find((p) => p.type === "minute")?.value || "0",
    10,
  );
  const seconds = parseInt(
    parts.find((p) => p.type === "second")?.value || "0",
    10,
  );

  // Calculate rotation angles
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const secondAngle = seconds * 6;
  const clockSize = size === "wide" ? 72 : 48;

  return (
    <div
      className="analog-clock"
      style={{ width: clockSize, height: clockSize }}
    >
      {/* 12, 3, 6, 9 markers */}
      <div className="analog-clock__marker analog-clock__marker--top" />
      <div className="analog-clock__marker analog-clock__marker--bottom" />
      <div className="analog-clock__marker analog-clock__marker--left" />
      <div className="analog-clock__marker analog-clock__marker--right" />

      {/* Hour Hand */}
      <div
        className="analog-clock__hand analog-clock__hand--hour"
        style={{
          bottom: "50%",
          left: "calc(50% - 1px)",
          transform: `rotate(${hourAngle}deg)`,
        }}
      />
      {/* Minute Hand */}
      <div
        className="analog-clock__hand analog-clock__hand--minute"
        style={{
          bottom: "50%",
          left: "calc(50% - 0.75px)",
          transform: `rotate(${minuteAngle}deg)`,
        }}
      />
      {/* Second Hand */}
      <div
        className="analog-clock__hand analog-clock__hand--second"
        style={{
          bottom: "50%",
          left: "calc(50% - 0.5px)",
          backgroundColor: color,
          transform: `rotate(${secondAngle}deg)`,
        }}
      />

      {/* Center Pin */}
      <div className="analog-clock__pin" />
    </div>
  );
}
