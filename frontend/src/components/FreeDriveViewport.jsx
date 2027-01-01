import React, { useEffect, useRef, useState } from "react";

// Real-world dimensions (mm) & longitudinal road-load specs
const VEHICLE_GEOM = {
  ather_450x_29: { label: "Ather 450X", type: "scooter_sport", length: 1837, height: 1114, wheelbase: 1296, massKg: 180, topKmh: 90, cdA: 0.42, wheelR: 15, color: "#cbd5e1" },
  ather_rizta_29: { label: "Ather Rizta Z", type: "scooter_family", length: 1850, height: 1140, wheelbase: 1285, massKg: 195, topKmh: 80, cdA: 0.48, wheelR: 15, color: "#60a5fa" },
  syros_ev_42:   { label: "Kia Syros EV", type: "suv_boxy", length: 3995, height: 1670, wheelbase: 2550, massKg: 1580, topKmh: 150, cdA: 0.78, wheelR: 22, color: "#e2e8f0" },
  nexon_ev_45:   { label: "Tata Nexon.ev 45", type: "suv_coupe", length: 3995, height: 1625, wheelbase: 2498, massKg: 1460, topKmh: 150, cdA: 0.72, wheelR: 21, color: "#38bdf8" },
  ioniq5_800v:   { label: "Hyundai Ioniq 5", type: "hatch_long", length: 4635, height: 1625, wheelbase: 3000, massKg: 1980, topKmh: 185, cdA: 0.68, wheelR: 24, color: "#94a3b8" },
};

// Map temperature to X-ray thermal glow color
const thermalColor = (temp, warn, crit) => {
  if (temp >= crit) return "#ef4444";
  if (temp >= warn) return "#f59e0b";
  return "#10b981";
};

export default function FreeDriveViewport({ presetId = "syros_ev_42", telemetry, onControlChange }) {
  const geom = VEHICLE_GEOM[presetId] || VEHICLE_GEOM.syros_ev_42;

  const [accelHeld, setAccelHeld] = useState(false);
  const [brakeHeld, setBrakeHeld] = useState(false);
  const [gradePct, setGradePct] = useState(0); // -6% downhill to +12% ghat climb
  const [speedKmh, setSpeedKmh] = useState(0);
  const [roadOffset, setRoadOffset] = useState(0);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);

  const stateRef = useRef({ speedMs: 0, roadPx: 0, wheelDeg: 0, distM: 0, lastPush: 0 });
  const inputRef = useRef({ accel: false, brake: false, grade: 0 });

  useEffect(() => {
    inputRef.current = { accel: accelHeld, brake: brakeHeld, grade: gradePct };
  }, [accelHeld, brakeHeld, gradePct]);

  // 1. Keyboard listeners: W / ArrowUp = Accelerator, S / ArrowDown / Space = Brake/Regen
  useEffect(() => {
    const onDown = (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") { e.preventDefault(); setAccelHeld(true); }
      if (e.key === "s" || e.key === "S" || e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); setBrakeHeld(true); }
    };
    const onUp = (e) => {
      if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") setAccelHeld(false);
      if (e.key === "s" || e.key === "S" || e.key === "ArrowDown" || e.key === " ") setBrakeHeld(false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  // 2. Smooth 60 FPS Longitudinal Vehicle Dynamics + 10 Hz Backend Sync
  useEffect(() => {
    let rafId;
    let lastTs = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const { accel, brake, grade } = inputRef.current;
      const derateMult = 1 - ((telemetry?.ml_agent?.derate_pct || 0) / 100);
      const v = stateRef.current.speedMs;

      // Longitudinal forces: F_net = F_drive - F_brake - F_aero - F_roll - F_grade
      const maxAccelMs2 = geom.type.startsWith("scooter") ? 3.8 : (presetId === "ioniq5_800v" ? 5.6 : 4.1);
      const aDrive = accel ? maxAccelMs2 * derateMult : 0;
      const aBrake = brake && v > 0.1 ? 6.5 : 0;
      const aAero = (0.5 * 1.225 * geom.cdA * v * v) / geom.massKg;
      const aRoll = v > 0.05 ? 0.012 * 9.81 : 0;
      const aGrade = 9.81 * (grade / 100);

      let nextV = v + (aDrive - aBrake - aAero - aRoll - aGrade) * dt;
      const maxV = (geom.topKmh / 3.6) * Math.max(0.55, derateMult);
      nextV = Math.max(0, Math.min(maxV, nextV));

      stateRef.current.speedMs = nextV;
      stateRef.current.roadPx = (stateRef.current.roadPx + nextV * dt * 26) % 120;
      stateRef.current.wheelDeg = (stateRef.current.wheelDeg + nextV * dt * 165) % 360;
      stateRef.current.distM += nextV * dt;

      setSpeedKmh(Math.round(nextV * 3.6));
      setRoadOffset(stateRef.current.roadPx);
      setWheelAngle(stateRef.current.wheelDeg);
      setDistanceKm((stateRef.current.distM / 1000).toFixed(2));

      // Sync pedal & road-grade load into VoltTwin's 10 Hz physics engine
      if (now - stateRef.current.lastPush > 100 && onControlChange) {
        stateRef.current.lastPush = now;
        const gradeBoost = Math.max(0, grade * 3.5);
        const throttle_pct = accel ? Math.min(100, 72 + gradeBoost) : (nextV > 1 ? Math.min(35, gradeBoost) : 0);
        const regen_pct = brake && nextV > 1.5 ? 78 : (!accel && nextV > 4 && grade < 0 ? 35 : 0);
        onControlChange({ throttle_pct, regen_pct });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [presetId, geom, telemetry?.ml_agent?.derate_pct, onControlChange]);

  // Visual scaling: normalize width relative to 4635mm Ioniq 5 (~260px max)
  const pxScale = 260 / 4635;
  const bodyW = Math.round(geom.length * pxScale);
  const bodyH = Math.round(geom.height * pxScale);
  const pitchDeg = accelHeld ? -1.8 : (brakeHeld && speedKmh > 2 ? 2.4 : 0);

  const tPack = telemetry?.thermal?.t_pack_c ?? 36;
  const tInv = telemetry?.thermal?.t_inv_c ?? 44;
  const limits = telemetry?.thermal?.limits ?? { pack_warn: 46, pack_crit: 55, inv_warn: 90, inv_crit: 115 };
  const packGlow = thermalColor(tPack, limits.pack_warn, limits.pack_crit);
  const invGlow = thermalColor(tInv, limits.inv_warn, limits.inv_crit);
  const isRegen = brakeHeld && speedKmh > 2;

  // Render distinct SVG side profile per vehicle body class
  const renderSilhouette = () => {
    const w = bodyW;
    const h = bodyH;
    const wheelY = h - geom.wheelR;
    const frontX = w * 0.78;
    const rearX = w * 0.22;

    if (geom.type.startsWith("scooter")) {
      const isSport = geom.type === "scooter_sport";
      return (
        <g>
          {/* Scooter body shell: sharp wedge for 450X vs upright box for Rizta */}
          <path
            d={isSport
              ? `M ${w * 0.12} ${h * 0.42} L ${w * 0.50} ${h * 0.46} L ${w * 0.64} ${h * 0.72} L ${w * 0.72} ${h * 0.18} L ${w * 0.88} ${h * 0.36} L ${w * 0.80} ${h * 0.78} L ${w * 0.22} ${h * 0.74} Z`
              : `M ${w * 0.08} ${h * 0.38} L ${w * 0.56} ${h * 0.40} L ${w * 0.64} ${h * 0.74} L ${w * 0.74} ${h * 0.14} L ${w * 0.90} ${h * 0.24} L ${w * 0.86} ${h * 0.78} L ${w * 0.14} ${h * 0.76} Z`}
            fill="#1e293b"
            stroke={geom.color}
            strokeWidth="2.5"
          />
          {/* Under-floor battery X-ray glow */}
          <rect x={w * 0.36} y={h * 0.66} width={w * 0.30} height={8} rx="3" fill={packGlow} opacity="0.85" />
          {/* Rear hub/motor thermal node */}
          <circle cx={rearX} cy={wheelY} r={8} fill={invGlow} opacity="0.7" />
        </g>
      );
    }

    // 4-Wheeler silhouettes: tall boxy Syros vs sloping Nexon vs stretched fastback Ioniq 5
    const bodyPath =
      geom.type === "suv_boxy"
        ? `M 8 ${h * 0.78} L 8 ${h * 0.34} L ${w * 0.20} ${h * 0.12} L ${w * 0.68} ${h * 0.12} L ${w * 0.80} ${h * 0.38} L ${w - 6} ${h * 0.44} L ${w - 6} ${h * 0.78} Z`
        : geom.type === "hatch_long"
        ? `M 8 ${h * 0.78} L ${w * 0.12} ${h * 0.34} L ${w * 0.30} ${h * 0.14} L ${w * 0.66} ${h * 0.16} L ${w * 0.82} ${h * 0.42} L ${w - 4} ${h * 0.50} L ${w - 4} ${h * 0.78} Z`
        : `M 8 ${h * 0.78} L ${w * 0.10} ${h * 0.38} L ${w * 0.28} ${h * 0.15} L ${w * 0.64} ${h * 0.15} L ${w * 0.78} ${h * 0.40} L ${w - 6} ${h * 0.48} L ${w - 6} ${h * 0.78} Z`;

    return (
      <g>
        <path d={bodyPath} fill="#1e293b" stroke={geom.color} strokeWidth="2.5" />
        {/* Underfloor HV Battery X-Ray */}
        <rect x={w * 0.26} y={h * 0.66} width={w * 0.48} height={9} rx="3" fill={packGlow} opacity="0.85" />
        {/* Front/Rear Inverter + Motor Thermal Block */}
        <rect x={geom.type === "hatch_long" ? w * 0.16 : w * 0.72} y={h * 0.52} width={22} height={14} rx="3" fill={invGlow} opacity="0.9" />
        {/* Brake / Regen Tail Lamp */}
        <rect x={4} y={h * 0.42} width={6} height={12} rx="2" fill={brakeHeld ? "#ef4444" : "#7f1d1d"} />
        {/* Headlamp Beam */}
        <polygon points={`${w - 4},${h * 0.50} ${w + 75},${h * 0.36} ${w + 75},${h * 0.78}`} fill="#fef08a" opacity={speedKmh > 0 ? "0.14" : "0.06"} />
      </g>
    );
  };

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900/90 p-4 text-slate-100">
      {/* Header Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold tracking-wide text-teal-400">
            FREE-DRIVE SIL ROAD BENCH — {geom.label.toUpperCase()}
          </h3>
          <p className="text-xs text-slate-400">
            Scale: {geom.length} mm L × {geom.height} mm H • WB {geom.wheelbase} mm • Hold W/↑ to Drive, S/↓ to Brake/Regen
          </p>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs">
          <span className="text-lg font-bold text-white">{speedKmh} km/h</span>
          <span className="text-slate-400">ODO {distanceKm} km</span>
          {isRegen && <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-cyan-300">REGEN ACTIVE</span>}
        </div>
      </div>

      {/* Animated Road Viewport */}
      <div className="relative h-56 w-full overflow-hidden rounded-lg border border-slate-800 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800">
        {/* Tilted Road & Vehicle Stage (responds to road grade slider) */}
        <svg viewBox="0 0 800 220" className="h-full w-full">
          <g transform={`rotate(${-gradePct * 0.65}, 400, 170)`}>
            {/* Horizon Grid & Scrolling Speed Lines */}
            <rect x="-50" y="168" width="900" height="80" fill="#0f172a" />
            <line x1="-50" y1="168" x2="850" y2="168" stroke="#334155" strokeWidth="2" />
            {Array.from({ length: 10 }).map((_, idx) => (
              <rect
                key={idx}
                x={idx * 120 - roadOffset}
                y="188"
                width="56"
                height="5"
                rx="2"
                fill={isRegen ? "#22d3ee" : "#475569"}
              />
            ))}

            {/* Scaled Vehicle with Suspension Pitch/Squat */}
            <g transform={`translate(${380 - bodyW / 2}, ${168 - bodyH}) rotate(${pitchDeg}, ${bodyW / 2}, ${bodyH})`}>
              {renderSilhouette()}
              {/* Rotating Wheels */}
              {[bodyW * 0.22, bodyW * 0.78].map((wx, idx) => (
                <g key={idx} transform={`translate(${wx}, ${bodyH - geom.wheelR}) rotate(${wheelAngle})`}>
                  <circle r={geom.wheelR} fill="#020617" stroke="#94a3b8" strokeWidth="3" />
                  <line x1={-geom.wheelR + 4} y1="0" x2={geom.wheelR - 4} y2="0" stroke="#64748b" strokeWidth="2" />
                  <line x1="0" y1={-geom.wheelR + 4} x2="0" y2={geom.wheelR - 4} stroke="#64748b" strokeWidth="2" />
                </g>
              ))}
            </g>
          </g>
        </svg>
      </div>

      {/* Interactive Pedals + Road Grade Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => setBrakeHeld(true)}
            onMouseUp={() => setBrakeHeld(false)}
            onMouseLeave={() => setBrakeHeld(false)}
            onTouchStart={() => setBrakeHeld(true)}
            onTouchEnd={() => setBrakeHeld(false)}
            className={`rounded-lg border px-5 py-2.5 font-mono text-xs font-bold transition ${
              brakeHeld ? "border-cyan-400 bg-cyan-500/30 text-cyan-200 scale-95" : "border-slate-600 bg-slate-800 text-slate-200 hover:border-cyan-500"
            }`}
          >
            BRAKE / REGEN [S]
          </button>
          <button
            onMouseDown={() => setAccelHeld(true)}
            onMouseUp={() => setAccelHeld(false)}
            onMouseLeave={() => setAccelHeld(false)}
            onTouchStart={() => setAccelHeld(true)}
            onTouchEnd={() => setAccelHeld(false)}
            className={`rounded-lg border px-6 py-2.5 font-mono text-xs font-bold transition ${
              accelHeld ? "border-emerald-400 bg-emerald-500/30 text-emerald-200 scale-95" : "border-slate-600 bg-slate-800 text-slate-200 hover:border-emerald-500"
            }`}
          >
            ACCELERATOR [W]
          </button>
        </div>

        <label className="flex items-center gap-2 font-mono text-xs text-slate-300">
          <span>ROAD GRADE: {gradePct > 0 ? `+${gradePct}%` : `${gradePct}%`}</span>
          <input
            type="range"
            min="-6"
            max="12"
            step="1"
            value={gradePct}
            onChange={(e) => setGradePct(Number(e.target.value))}
            className="w-32 accent-teal-400"
          />
        </label>
      </div>
    </div>
  );
}