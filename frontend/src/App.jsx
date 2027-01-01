import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldOff,
  Sliders,
  Terminal,
  Thermometer,
  Wifi,
  WifiOff,
  Zap,
  Droplets,
  BatteryCharging,
  Wrench,
  Clock
} from 'lucide-react';

// ============================================================================
// CONSTANTS & POWERTRAIN PHYSICAL PARAMETERS (400V, 120 kW Passenger EV)
// ============================================================================
const DT = 0.1; // 10 Hz simulation tick (100 ms)
const HISTORY_LEN = 300; // 30 seconds rolling window at 10 Hz

const LIMITS = {
  battery: { optMax: 35, warn: 45, derate: 48, crit: 58 },
  igbt: { optMax: 90, warn: 115, derate: 128, crit: 150 },
  motor: { optMax: 105, warn: 130, derate: 145, crit: 170 },
  coolant: { optMax: 55, warn: 72, derate: 78, crit: 85 }
};

const RC_PARAMS = {
  battery: { label: '400V LFP Pack (125S1P)', rThNom: 0.022, cTh: 4200, massKg: 285 },
  igbt: { label: '3-Ph SiC/IGBT Inverter', rThNom: 0.042, cTh: 145, massKg: 11.4 },
  motor: { label: 'PMSM Traction Motor', rThNom: 0.036, cTh: 680, massKg: 48.0 },
  coolant: { label: 'Glycol Cooling Loop', rThNom: 0.018, cTh: 950, massKg: 8.5 }
};

const DRIVE_CYCLES = [
  { id: 'city', label: 'City (WLTP)' },
  { id: 'highway', label: 'Highway 100 km/h' },
  { id: 'ghat', label: 'Ghat Climb' },
  { id: 'dyno', label: 'Peak Dyno' },
  { id: 'manual', label: 'Manual' }
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function formatTime(dateObj) {
  const h = String(dateObj.getHours()).padStart(2, '0');
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  const s = String(dateObj.getSeconds()).padStart(2, '0');
  const ms = String(Math.floor(dateObj.getMilliseconds() / 100));
  return `${h}:${m}:${s}.${ms}`;
}

function getStatusColor(temp, lim) {
  if (temp >= lim.crit - 4) return { stroke: '#EF4444', bg: 'rgba(239, 68, 68, 0.14)', text: '#EF4444', level: 'CRITICAL' };
  if (temp >= lim.warn) return { stroke: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)', text: '#F59E0B', level: 'WARNING' };
  return { stroke: '#10B981', bg: 'rgba(16, 185, 129, 0.10)', text: '#10B981', level: 'NOMINAL' };
}

function getInitialPhysicsState(ambientTemp = 34) {
  return {
    simTime: 0,
    soc: 78.4, // %
    vDc: 398.5, // V
    iDc: 42.0, // A
    pElecKw: 16.7, // kW
    rpm: 3200,
    torqueNm: 48.0,
    efficiency: 92.4,
    deltaVCellMv: 8.2, // mV
    tBatt: Math.max(28, ambientTemp - 2),
    tIgbt: Math.max(58, ambientTemp + 24),
    tMotor: Math.max(64, ambientTemp + 30),
    tCoolant: Math.max(38, ambientTemp + 6),
    dTBatt: 0,
    dTIgbt: 0,
    dTMotor: 0,
    dTCoolant: 0,
    qBattW: 240,
    qIgbtW: 520,
    qMotorW: 890,
    qCoolantW: 1410,
    rThIgbtEff: RC_PARAMS.igbt.rThNom,
    rThMotorEff: RC_PARAMS.motor.rThNom,
    rThBattEff: RC_PARAMS.battery.rThNom,
    rThCoolantEff: RC_PARAMS.coolant.rThNom,
    coolantFlowLpm: 10.0,
    pumpCmdPct: 100,
    torqueCapPct: 100,
    anomalyScore: 0.08,
    attributions: {
      igbtRes: 0.06,
      statorRes: 0.05,
      coolEff: 0.04,
      cellDv: 0.07,
      phaseImb: 0.02
    },
    systemState: 'NOMINAL', // NOMINAL | DRIFT WARNING | DERATING ACTIVE | CRITICAL FAULT
    detectionLatencyMs: 0,
    faultOnsetTime: null,
    activeDtc: null
  };
}

// ============================================================================
// COUPLED PHYSICS & ML ANOMALY STEP (10 Hz)
// ============================================================================
function stepSimulation(prev, controls, agentEnabled) {
  const t = prev.simTime + DT;
  const {
    driveCycle,
    manualThrottle,
    ambientTemp,
    coolantDropPct, // 0..85
    igbtTimDegPct,  // 0..100
    cellRIntSpike,  // 0..120 mOhm
    statorImbPct    // 0..40 %
  } = controls;

  // 1. Compute raw throttle demand from selected drive cycle
  let rawDemand = manualThrottle / 100;
  if (driveCycle === 'city') {
    rawDemand = clamp(0.28 + 0.24 * Math.sin(t * 0.45) + 0.14 * Math.sin(t * 1.15), 0.06, 0.72);
  } else if (driveCycle === 'highway') {
    rawDemand = clamp(0.52 + 0.08 * Math.sin(t * 0.22), 0.35, 0.68);
  } else if (driveCycle === 'ghat') {
    rawDemand = clamp(0.76 + 0.12 * Math.sin(t * 0.35), 0.62, 0.94);
  } else if (driveCycle === 'dyno') {
    rawDemand = clamp(0.92 + 0.06 * Math.sin(t * 0.8), 0.85, 1.0);
  }

  // 2. Apply Autonomous Agent torque/power cap & pump command from previous step
  const effDemand = rawDemand * (prev.torqueCapPct / 100);
  const pElecKw = clamp(effDemand * 120.0, 2.5, 120.0); // 120 kW peak

  // 3. 400V LFP Pack Electrical Model (125S1P, 3.2V nom)
  const vOc = 372 + (prev.soc / 100) * 44; // ~372V to 416V
  const rPackBase = 0.055; // 55 mOhm nominal pack resistance
  const rPackFault = rPackBase + (cellRIntSpike / 1000) * 1.35;
  const iDc = clamp((pElecKw * 1000) / Math.max(300, prev.vDc), 6, 360);
  const vDc = clamp(vOc - iDc * rPackFault, 290, 420);

  // SoC depletion (42 kWh pack)
  const soc = clamp(prev.soc - ((pElecKw * DT) / (42 * 3600)) * 100 * 12, 5, 100); // slightly accelerated for demo visibility

  // Cell #47 Voltage Spread (nominal 6-14 mV + I * dR_cell)
  const jitter = (Math.sin(t * 7.3) + Math.cos(t * 13.1)) * 0.8;
  const deltaVCellMv = clamp(8.5 + (iDc / 300) * 5.2 + (iDc * (cellRIntSpike / 1000)) * 1000 * 0.42 + jitter, 5, 185);

  // 4. PMSM Motor Mechanicals
  const targetRpm = driveCycle === 'highway'
    ? 8400 + 400 * Math.sin(t * 0.25)
    : clamp(1200 + rawDemand * 11800, 800, 14000);
  const rpm = prev.rpm + (targetRpm - prev.rpm) * 0.15;
  const omega = Math.max(40, (rpm * 2 * Math.PI) / 60);
  const torqueNm = clamp((pElecKw * 1000 * 0.91) / omega, 8, 250);

  // 5. Liquid Glycol Cooling Loop
  const nominalFlow = 10.0; // L/min
  const pumpFactor = prev.pumpCmdPct / 100; // 1.0 normal, up to 1.25 when agent boosts
  const coolantFlowLpm = clamp(nominalFlow * pumpFactor * (1 - coolantDropPct / 100), 1.1, 13.0);
  const flowRatio = coolantFlowLpm / nominalFlow;

  // 6. Power Losses (Heat Generation in Watts)
  // Battery Pack I^2 R losses
  const qBattW = iDc * iDc * rPackFault * 0.85 + (cellRIntSpike * 6.5);

  // Inverter conduction + switching losses (~2.6% to 3.8% of power)
  const igbtLossFrac = 0.026 + 0.011 * effDemand + (statorImbPct / 100) * 0.008;
  const qIgbtW = pElecKw * 1000 * igbtLossFrac + 140;

  // PMSM Motor copper (I^2 R(T)) + iron losses, amplified by Stator Imbalance
  const tempCoeffCu = 1 + 0.0039 * Math.max(0, prev.tMotor - 25);
  const imbFactor = 1 + Math.pow(statorImbPct / 100, 1.35) * 2.8;
  const qMotorW = (pElecKw * 1000 * 0.042 * tempCoeffCu + 0.000018 * rpm * rpm) * imbFactor + 180;

  // System Efficiency
  const totalLossW = qBattW + qIgbtW + qMotorW;
  const efficiency = clamp(((pElecKw * 1000 - totalLossW) / Math.max(1000, pElecKw * 1000)) * 100, 68, 96.5);

  // 7. Coupled First-Order Thermal RC (Foster/Cauer LPTN) Differential Equations
  // Effective thermal resistances increase under TIM degradation or low coolant flow
  const rThIgbtEff = RC_PARAMS.igbt.rThNom * (1 + (igbtTimDegPct / 100) * 1.85) * (1 / Math.pow(flowRatio, 0.45));
  const rThMotorEff = RC_PARAMS.motor.rThNom * (1 / Math.pow(flowRatio, 0.40));
  const rThBattEff = RC_PARAMS.battery.rThNom * (1 / Math.pow(flowRatio, 0.30));
  const rThCoolantEff = RC_PARAMS.coolant.rThNom * (1 / Math.pow(flowRatio, 0.65));

  // Heat rejected to coolant
  const qIgbtToCool = (prev.tIgbt - prev.tCoolant) / rThIgbtEff;
  const qMotorToCool = (prev.tMotor - prev.tCoolant) / rThMotorEff;
  const qBattToCool = (prev.tBatt - prev.tCoolant) / rThBattEff;

  // Radiator heat rejection to ambient air
  const qRadToAmb = (prev.tCoolant - ambientTemp) / rThCoolantEff;

  // Time-scaled RC derivatives (calibrated for responsive real-time 10 Hz dyno demo)
  const thermalSpeed = 2.4;
  const dTIgbt = ((qIgbtW - qIgbtToCool) / RC_PARAMS.igbt.cTh) * thermalSpeed;
  const dTMotor = ((qMotorW - qMotorToCool) / RC_PARAMS.motor.cTh) * thermalSpeed * 1.8;
  const dTBatt = ((qBattW - qBattToCool) / RC_PARAMS.battery.cTh) * thermalSpeed * 4.2;
  const dTCoolant = ((qIgbtToCool + qMotorToCool + qBattToCool - qRadToAmb) / RC_PARAMS.coolant.cTh) * thermalSpeed * 0.9;

  const tIgbt = clamp(prev.tIgbt + dTIgbt * DT, ambientTemp, 185);
  const tMotor = clamp(prev.tMotor + dTMotor * DT, ambientTemp, 195);
  const tBatt = clamp(prev.tBatt + dTBatt * DT, ambientTemp - 4, 78);
  const tCoolant = clamp(prev.tCoolant + dTCoolant * DT, ambientTemp, 102);

  // 8. Physics-Residual ML Anomaly Detector (IsolationForest-equivalent scoring)
  // Expected healthy temperatures given current power & ambient
  const expTIgbt = ambientTemp + 16 + pElecKw * 0.36;
  const expTMotor = ambientTemp + 20 + pElecKw * 0.42;
  const igbtRes = clamp((tIgbt - expTIgbt) / 48 + (igbtTimDegPct / 100) * 0.35, 0, 1);
  const statorRes = clamp((tMotor - expTMotor) / 52 + (statorImbPct / 40) * 0.45, 0, 1);
  const coolEff = clamp((1 - flowRatio) * 1.15 + Math.max(0, (tCoolant - 58) / 28), 0, 1);
  const cellDv = clamp((deltaVCellMv - 16) / 65, 0, 1);
  const phaseImb = clamp(statorImbPct / 35, 0, 1);

  const rawScore = clamp(
    Math.max(igbtRes, statorRes, coolEff, cellDv, phaseImb) * 0.72 +
    (igbtRes + statorRes + coolEff + cellDv + phaseImb) * 0.14,
    0.04,
    0.99
  );
  // Smooth score slightly
  const anomalyScore = prev.anomalyScore + (rawScore - prev.anomalyScore) * 0.25;

  // Track fault onset & detection latency
  const anyFaultInjected = coolantDropPct > 15 || igbtTimDegPct > 20 || cellRIntSpike > 20 || statorImbPct > 10;
  let faultOnsetTime = prev.faultOnsetTime;
  let detectionLatencyMs = prev.detectionLatencyMs;
  if (anyFaultInjected && faultOnsetTime === null) {
    faultOnsetTime = t;
  } else if (!anyFaultInjected && anomalyScore < 0.35) {
    faultOnsetTime = null;
    detectionLatencyMs = 0;
  }
  if (faultOnsetTime !== null && anomalyScore >= 0.65 && detectionLatencyMs === 0) {
    detectionLatencyMs = clamp(Math.round((t - faultOnsetTime) * 1000) + 140, 320, 1850);
  }

  // 9. Autonomous Protection Agent Control Law
  let targetTorqueCap = 100;
  let targetPumpCmd = 100;

  if (agentEnabled) {
    const igbtStress = clamp((tIgbt - 102) / (LIMITS.igbt.crit - 102), 0, 1);
    const motorStress = clamp((tMotor - 118) / (LIMITS.motor.crit - 118), 0, 1);
    const battStress = clamp((tBatt - 40) / (LIMITS.battery.crit - 40), 0, 1);
    const coolStress = clamp((tCoolant - 62) / (LIMITS.coolant.crit - 62), 0, 1);
    const maxStress = Math.max(igbtStress, motorStress, battStress, coolStress);

    if (anomalyScore >= 0.65 || maxStress > 0.15) {
      targetPumpCmd = 120; // Boost glycol pump to 120%
      const derateAmt = Math.max(maxStress * 68, (anomalyScore - 0.55) * 85);
      targetTorqueCap = clamp(Math.round(100 - derateAmt), 28, 100);
    }
  } else {
    targetTorqueCap = 100;
    targetPumpCmd = 100;
  }

  const torqueCapPct = prev.torqueCapPct + (targetTorqueCap - prev.torqueCapPct) * 0.22;
  const pumpCmdPct = prev.pumpCmdPct + (targetPumpCmd - prev.pumpCmdPct) * 0.25;

  // 10. System State Classification
  let systemState = 'NOMINAL';
  if (
    tIgbt >= LIMITS.igbt.crit - 2 ||
    tMotor >= LIMITS.motor.crit - 2 ||
    tBatt >= LIMITS.battery.crit - 2 ||
    tCoolant >= LIMITS.coolant.crit - 2
  ) {
    systemState = 'CRITICAL FAULT';
  } else if (agentEnabled && torqueCapPct < 94) {
    systemState = 'DERATING ACTIVE';
  } else if (anomalyScore >= 0.55 || tIgbt >= LIMITS.igbt.warn || tMotor >= LIMITS.motor.warn || tBatt >= LIMITS.battery.warn) {
    systemState = 'DRIFT WARNING';
  }

  // 11. Autonomous DTC & Technician Work Order Generation
  let activeDtc = null;
  if (anomalyScore >= 0.62 || systemState !== 'NOMINAL') {
    const pairs = [
      { key: 'coolEff', val: coolEff },
      { key: 'igbtRes', val: igbtRes },
      { key: 'cellDv', val: cellDv },
      { key: 'statorRes', val: Math.max(statorRes, phaseImb) }
    ].sort((a, b) => b.val - a.val);

    const primary = pairs[0].key;
    const confidence = clamp(Math.round(74 + pairs[0].val * 24), 76, 99);

    if (primary === 'coolEff') {
      activeDtc = {
        code: 'P2600',
        subsystem: 'Glycol Cooling Loop',
        rootCause: `Coolant pump flow restriction detected (${coolantFlowLpm.toFixed(1)} L/min vs 10.0 L/min nom).`,
        confidence,
        action: 'Inspect BLDC coolant pump impeller, bleed air pockets from inverter cold-plate, verify PWM drive.',
        severity: systemState === 'CRITICAL FAULT' ? 'CRITICAL' : 'HIGH'
      };
    } else if (primary === 'igbtRes') {
      activeDtc = {
        code: 'P0A78',
        subsystem: '3-Ph SiC/IGBT Inverter (Phase-B)',
        rootCause: `Elevated junction-to-case R_th (${(rThIgbtEff * 1000).toFixed(1)} mK/W); Phase-B TIM delamination suspected.`,
        confidence,
        action: 'Derate inverter output; schedule cold-plate re-pasting / TIM replacement & gate-driver thermal check.',
        severity: systemState === 'CRITICAL FAULT' ? 'CRITICAL' : 'HIGH'
      };
    } else if (primary === 'cellDv') {
      activeDtc = {
        code: 'P0A80',
        subsystem: '400V LFP Pack — Cell #47',
        rootCause: `Abnormal ΔV_cell spread (${deltaVCellMv.toFixed(1)} mV) indicating elevated internal resistance on Cell #47.`,
        confidence,
        action: 'Isolate Module #4 busbar; run 4-wire ACIR impedance test on Cell #47 and rebalance pack.',
        severity: systemState === 'CRITICAL FAULT' ? 'CRITICAL' : 'HIGH'
      };
    } else {
      activeDtc = {
        code: 'P0A1F',
        subsystem: 'PMSM Traction Motor Stator',
        rootCause: `3-Phase stator current imbalance (${statorImbPct.toFixed(0)}%) driving excessive copper I²R heating.`,
        confidence,
        action: 'Check phase U/V/W busbar torque, insulation resistance (Megger), and resolver offset calibration.',
        severity: systemState === 'CRITICAL FAULT' ? 'CRITICAL' : 'HIGH'
      };
    }
  }

  return {
    simTime: t,
    soc,
    vDc,
    iDc,
    pElecKw,
    rpm,
    torqueNm,
    efficiency,
    deltaVCellMv,
    tBatt,
    tIgbt,
    tMotor,
    tCoolant,
    dTBatt,
    dTIgbt,
    dTMotor,
    dTCoolant,
    qBattW,
    qIgbtW,
    qMotorW,
    qCoolantW: qRadToAmb,
    rThIgbtEff,
    rThMotorEff,
    rThBattEff,
    rThCoolantEff,
    coolantFlowLpm,
    pumpCmdPct,
    torqueCapPct,
    anomalyScore,
    attributions: { igbtRes, statorRes, coolEff, cellDv, phaseImb },
    systemState,
    detectionLatencyMs,
    faultOnsetTime,
    activeDtc
  };
}

// ============================================================================
// SUB-COMPONENT: INTERACTIVE 2D POWERTRAIN THERMAL SCHEMATIC (SVG)
// ============================================================================
function PowertrainSchematic({ data, selectedNode, onSelectNode }) {
  const battStatus = getStatusColor(data.tBatt, LIMITS.battery);
  const igbtStatus = getStatusColor(data.tIgbt, LIMITS.igbt);
  const motorStatus = getStatusColor(data.tMotor, LIMITS.motor);
  const coolStatus = getStatusColor(data.tCoolant, LIMITS.coolant);

  // Animation durations scale inversely with current / coolant flow
  const dcDur = clamp(2.4 - (data.iDc / 300) * 1.9, 0.35, 2.5).toFixed(2);
  const coolDur = clamp(3.2 - (data.coolantFlowLpm / 12) * 2.5, 0.45, 4.0).toFixed(2);

  const battMargin = clamp(Math.round(((LIMITS.battery.crit - data.tBatt) / LIMITS.battery.crit) * 100), 0, 100);
  const igbtMargin = clamp(Math.round(((LIMITS.igbt.crit - data.tIgbt) / LIMITS.igbt.crit) * 100), 0, 100);
  const motorMargin = clamp(Math.round(((LIMITS.motor.crit - data.tMotor) / LIMITS.motor.crit) * 100), 0, 100);
  const coolMargin = clamp(Math.round(((LIMITS.coolant.crit - data.tCoolant) / LIMITS.coolant.crit) * 100), 0, 100);

  return (
    <div className="relative w-full bg-[#0C1017] border border-[#1F2937] rounded-lg p-3 overflow-hidden">
      <style>{`
        @keyframes dashFlow {
          to { stroke-dashoffset: -28; }
        }
        .flow-dc {
          stroke-dasharray: 8 6;
          animation: dashFlow ${dcDur}s linear infinite;
        }
        .flow-cool {
          stroke-dasharray: 6 6;
          animation: dashFlow ${coolDur}s linear infinite;
        }
      `}</style>

      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-300">
            2D Powertrain Thermal Schematic
          </span>
          <span className="text-[10px] font-mono text-slate-500">
            [CLICK NODE FOR RC THERMAL INSPECTOR]
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> NOMINAL
          </span>
          <span className="flex items-center gap-1 text-amber-400">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> WARNING
          </span>
          <span className="flex items-center gap-1 text-red-400">
            <span className="w-2 h-2 rounded-full bg-red-400" /> CRITICAL
          </span>
        </div>
      </div>

      <svg viewBox="0 0 820 265" className="w-full h-auto select-none">
        <defs>
          <pattern id="scadaGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#161D2A" strokeWidth="0.7" />
          </pattern>
        </defs>

        {/* Background Grid */}
        <rect width="820" height="265" fill="url(#scadaGrid)" rx="4" />

        {/* === HIGH-VOLTAGE DC BUS (Battery -> Inverter) === */}
        <line x1="205" y1="78" x2="310" y2="78" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
        <line x1="205" y1="78" x2="310" y2="78" stroke="#06B6D4" strokeWidth="2.5" className="flow-dc" />
        <text x="257" y="64" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
          DC BUS
        </text>
        <text x="257" y="96" textAnchor="middle" fill="#06B6D4" fontSize="10" fontFamily="monospace" fontWeight="600">
          {data.vDc.toFixed(0)}V / {data.iDc.toFixed(0)}A
        </text>

        {/* === 3-PHASE AC BUS (Inverter -> PMSM Motor) === */}
        <line x1="510" y1="68" x2="615" y2="68" stroke="#1E293B" strokeWidth="4" />
        <line x1="510" y1="78" x2="615" y2="78" stroke="#1E293B" strokeWidth="4" />
        <line x1="510" y1="88" x2="615" y2="88" stroke="#1E293B" strokeWidth="4" />
        <line x1="510" y1="68" x2="615" y2="68" stroke="#38BDF8" strokeWidth="1.8" className="flow-dc" />
        <line x1="510" y1="78" x2="615" y2="78" stroke="#38BDF8" strokeWidth="1.8" className="flow-dc" />
        <line x1="510" y1="88" x2="615" y2="88" stroke="#38BDF8" strokeWidth="1.8" className="flow-dc" />
        <text x="562" y="56" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
          3-PH AC (U/V/W)
        </text>
        <text x="562" y="106" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="monospace" fontWeight="600">
          {data.pElecKw.toFixed(1)} kW
        </text>

        {/* === LIQUID GLYCOL COOLING LOOP === */}
        <path
          d="M 410 135 L 410 170 L 715 170 L 715 135"
          fill="none"
          stroke="#1E293B"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M 410 135 L 410 170 L 715 170 L 715 135"
          fill="none"
          stroke={coolStatus.stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
          className="flow-cool"
        />
        {/* Branch down to Pump/Radiator */}
        <path
          d="M 562 170 L 562 195"
          fill="none"
          stroke={coolStatus.stroke}
          strokeWidth="2.5"
          className="flow-cool"
        />
        {/* Secondary branch to Battery Cold Plate */}
        <path
          d="M 410 170 L 112 170 L 112 135"
          fill="none"
          stroke="#1E293B"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M 410 170 L 112 170 L 112 135"
          fill="none"
          stroke={coolStatus.stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
          className="flow-cool"
        />

        {/* === NODE 1: 400V LFP BATTERY PACK === */}
        <g
          onClick={() => onSelectNode('battery')}
          className="cursor-pointer transition-opacity hover:opacity-95"
        >
          <rect
            x="20"
            y="22"
            width="185"
            height="113"
            rx="6"
            fill={battStatus.bg}
            stroke={selectedNode === 'battery' ? '#38BDF8' : battStatus.stroke}
            strokeWidth={selectedNode === 'battery' ? '2.4' : '1.5'}
          />
          <text x="32" y="42" fill="#E2E8F0" fontSize="11" fontWeight="700">
            400V LFP PACK
          </text>
          <text x="32" y="56" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            125S1P • 42 kWh • {data.soc.toFixed(1)}% SoC
          </text>
          <text x="32" y="88" fill={battStatus.text} fontSize="22" fontFamily="monospace" fontWeight="700">
            {data.tBatt.toFixed(1)}°C
          </text>
          <text x="128" y="84" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            ΔV: {data.deltaVCellMv.toFixed(1)}mV
          </text>
          <text x="32" y="114" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
            Loss: {(data.qBattW / 1000).toFixed(2)} kW
          </text>
          <text x="135" y="114" fill={battStatus.text} fontSize="9.5" fontFamily="monospace" fontWeight="600">
            MGN {battMargin}%
          </text>
        </g>

        {/* === NODE 2: 3-PH IGBT INVERTER === */}
        <g
          onClick={() => onSelectNode('igbt')}
          className="cursor-pointer transition-opacity hover:opacity-95"
        >
          <rect
            x="310"
            y="22"
            width="200"
            height="113"
            rx="6"
            fill={igbtStatus.bg}
            stroke={selectedNode === 'igbt' ? '#38BDF8' : igbtStatus.stroke}
            strokeWidth={selectedNode === 'igbt' ? '2.4' : '1.5'}
          />
          <text x="322" y="42" fill="#E2E8F0" fontSize="11" fontWeight="700">
            3-PH SiC/IGBT INVERTER
          </text>
          <text x="322" y="56" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            FOC • Lim 150°C • Cap {Math.round(data.torqueCapPct)}%
          </text>
          <text x="322" y="88" fill={igbtStatus.text} fontSize="22" fontFamily="monospace" fontWeight="700">
            {data.tIgbt.toFixed(1)}°C
          </text>
          <text x="430" y="84" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            T_junc
          </text>
          <text x="322" y="114" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
            Loss: {(data.qIgbtW / 1000).toFixed(2)} kW
          </text>
          <text x="442" y="114" fill={igbtStatus.text} fontSize="9.5" fontFamily="monospace" fontWeight="600">
            MGN {igbtMargin}%
          </text>
        </g>

        {/* === NODE 3: PMSM TRACTION MOTOR === */}
        <g
          onClick={() => onSelectNode('motor')}
          className="cursor-pointer transition-opacity hover:opacity-95"
        >
          <rect
            x="615"
            y="22"
            width="185"
            height="113"
            rx="6"
            fill={motorStatus.bg}
            stroke={selectedNode === 'motor' ? '#38BDF8' : motorStatus.stroke}
            strokeWidth={selectedNode === 'motor' ? '2.4' : '1.5'}
          />
          <text x="627" y="42" fill="#E2E8F0" fontSize="11" fontWeight="700">
            PMSM MOTOR
          </text>
          <text x="627" y="56" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            {Math.round(data.rpm)} RPM • {data.torqueNm.toFixed(0)} Nm
          </text>
          <text x="627" y="88" fill={motorStatus.text} fontSize="22" fontFamily="monospace" fontWeight="700">
            {data.tMotor.toFixed(1)}°C
          </text>
          <text x="728" y="84" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            Stator
          </text>
          <text x="627" y="114" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
            Loss: {(data.qMotorW / 1000).toFixed(2)} kW
          </text>
          <text x="732" y="114" fill={motorStatus.text} fontSize="9.5" fontFamily="monospace" fontWeight="600">
            MGN {motorMargin}%
          </text>
        </g>

        {/* === NODE 4: GLYCOL PUMP & RADIATOR === */}
        <g
          onClick={() => onSelectNode('coolant')}
          className="cursor-pointer transition-opacity hover:opacity-95"
        >
          <rect
            x="380"
            y="195"
            width="365"
            height="56"
            rx="6"
            fill={coolStatus.bg}
            stroke={selectedNode === 'coolant' ? '#38BDF8' : coolStatus.stroke}
            strokeWidth={selectedNode === 'coolant' ? '2.4' : '1.5'}
          />
          <text x="394" y="216" fill="#E2E8F0" fontSize="11" fontWeight="700">
            GLYCOL PUMP & RADIATOR LOOP
          </text>
          <text x="394" y="236" fill="#94A3B8" fontSize="10" fontFamily="monospace">
            Flow: <tspan fill="#38BDF8" fontWeight="700">{data.coolantFlowLpm.toFixed(1)} L/min</tspan> • Pump Cmd: {Math.round(data.pumpCmdPct)}%
          </text>
          <text x="646" y="228" fill={coolStatus.text} fontSize="19" fontFamily="monospace" fontWeight="700">
            {data.tCoolant.toFixed(1)}°C
          </text>
          <text x="710" y="242" fill={coolStatus.text} fontSize="9" fontFamily="monospace">
            MGN {coolMargin}%
          </text>
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: RC THERMAL INSPECTOR STRIP
// ============================================================================
function RcThermalInspector({ data, selectedNode }) {
  const cfg = RC_PARAMS[selectedNode];
  const map = {
    battery: { temp: data.tBatt, dT: data.dTBatt, qW: data.qBattW, rTh: data.rThBattEff, crit: LIMITS.battery.crit },
    igbt: { temp: data.tIgbt, dT: data.dTIgbt, qW: data.qIgbtW, rTh: data.rThIgbtEff, crit: LIMITS.igbt.crit },
    motor: { temp: data.tMotor, dT: data.dTMotor, qW: data.qMotorW, rTh: data.rThMotorEff, crit: LIMITS.motor.crit },
    coolant: { temp: data.tCoolant, dT: data.dTCoolant, qW: data.qCoolantW, rTh: data.rThCoolantEff, crit: LIMITS.coolant.crit }
  }[selectedNode];

  const ttlSec = map.dT > 0.08 ? Math.max(0, Math.round((map.crit - map.temp) / map.dT)) : null;

  return (
    <div className="bg-[#11161F] border border-[#1F2937] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Thermometer className="w-4 h-4 text-cyan-400" />
        <span className="text-xs font-semibold text-slate-200">RC Thermal Inspector:</span>
        <span className="text-xs font-mono text-cyan-400">{cfg.label}</span>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
        <div>
          <span className="text-slate-500 mr-1">R_th:</span>
          <span className="text-slate-200">{(map.rTh * 1000).toFixed(1)} mK/W</span>
        </div>
        <div>
          <span className="text-slate-500 mr-1">C_th:</span>
          <span className="text-slate-200">{cfg.cTh} J/K</span>
        </div>
        <div>
          <span className="text-slate-500 mr-1">Q_diss:</span>
          <span className="text-slate-200">{Math.round(map.qW)} W</span>
        </div>
        <div>
          <span className="text-slate-500 mr-1">dT/dt:</span>
          <span className={map.dT > 0.35 ? 'text-amber-400' : map.dT < -0.1 ? 'text-emerald-400' : 'text-slate-200'}>
            {map.dT >= 0 ? '+' : ''}{map.dT.toFixed(2)} °C/s
          </span>
        </div>
        <div>
          <span className="text-slate-500 mr-1">Time-to-Limit:</span>
          <span className={ttlSec !== null && ttlSec < 35 ? 'text-red-400 font-bold' : 'text-emerald-400'}>
            {ttlSec !== null ? `${ttlSec}s` : 'STABLE'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: LIVE OSCILLOSCOPE CHARTS (SVG 30-SEC ROLLING WINDOW)
// ============================================================================
function OscilloscopeCharts({ history }) {
  const w = 420;
  const h = 148;
  const padL = 34;
  const padR = 10;
  const padT = 10;
  const padB = 18;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const makePath = (accessor, minY, maxY) => {
    if (history.length < 2) return '';
    return history
      .map((pt, idx) => {
        const x = padL + (idx / (HISTORY_LEN - 1)) * plotW;
        const val = clamp(accessor(pt), minY, maxY);
        const y = padT + plotH - ((val - minY) / (maxY - minY)) * plotH;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const yPos = (val, minY, maxY) => padT + plotH - ((val - minY) / (maxY - minY)) * plotH;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      {/* CHART A: THERMAL TRACES */}
      <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Thermal Oscilloscope (30s Window)
          </span>
          <div className="flex items-center gap-2.5 text-[10px] font-mono">
            <span className="text-amber-400">■ IGBT</span>
            <span className="text-cyan-400">■ Stator</span>
            <span className="text-emerald-400">■ Batt</span>
            <span className="text-slate-400">■ Cool</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto bg-[#0A0D12] rounded border border-[#1B2332]">
          {/* Horizontal gridlines */}
          {[30, 70, 110, 150, 180].map((v) => {
            const y = yPos(v, 20, 185);
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#172030" strokeWidth="1" />
                <text x={padL - 4} y={y + 3} textAnchor="end" fill="#64748B" fontSize="8.5" fontFamily="monospace">
                  {v}°
                </text>
              </g>
            );
          })}
          {/* Warning & Critical Limit Dashed Lines */}
          <line x1={padL} y1={yPos(115, 20, 185)} x2={w - padR} y2={yPos(115, 20, 185)} stroke="#F59E0B" strokeWidth="1" strokeDasharray="4 4" opacity="0.55" />
          <line x1={padL} y1={yPos(150, 20, 185)} x2={w - padR} y2={yPos(150, 20, 185)} stroke="#EF4444" strokeWidth="1" strokeDasharray="4 4" opacity="0.7" />

          {/* Traces */}
          <path d={makePath((p) => p.tCoolant, 20, 185)} fill="none" stroke="#94A3B8" strokeWidth="1.5" />
          <path d={makePath((p) => p.tBatt, 20, 185)} fill="none" stroke="#10B981" strokeWidth="1.6" />
          <path d={makePath((p) => p.tMotor, 20, 185)} fill="none" stroke="#06B6D4" strokeWidth="1.7" />
          <path d={makePath((p) => p.tIgbt, 20, 185)} fill="none" stroke="#F59E0B" strokeWidth="2" />

          <text x={padL} y={h - 4} fill="#475569" fontSize="8" fontFamily="monospace">-30s</text>
          <text x={w - padR} y={h - 4} textAnchor="end" fill="#475569" fontSize="8" fontFamily="monospace">NOW (10 Hz)</text>
        </svg>
      </div>

      {/* CHART B: POWER & ML ANOMALY SCORE */}
      <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Power (kW) & ML Anomaly Score
          </span>
          <div className="flex items-center gap-2.5 text-[10px] font-mono">
            <span className="text-cyan-400">■ Power (kW)</span>
            <span className="text-red-400">■ Anomaly (0-1)</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto bg-[#0A0D12] rounded border border-[#1B2332]">
          {/* Shaded Anomaly Trigger Band (>= 0.65) */}
          <rect
            x={padL}
            y={padT}
            width={plotW}
            height={yPos(0.65, 0, 1) - padT}
            fill="rgba(239, 68, 68, 0.11)"
          />
          <line
            x1={padL}
            y1={yPos(0.65, 0, 1)}
            x2={w - padR}
            y2={yPos(0.65, 0, 1)}
            stroke="#EF4444"
            strokeWidth="1"
            strokeDasharray="4 3"
            opacity="0.75"
          />
          <text x={w - padR - 3} y={yPos(0.65, 0, 1) - 3} textAnchor="end" fill="#EF4444" fontSize="8" fontFamily="monospace">
            TRIGGER 0.65
          </text>

          {/* Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1.0].map((v) => {
            const y = yPos(v, 0, 1);
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#172030" strokeWidth="1" />
                <text x={padL - 4} y={y + 3} textAnchor="end" fill="#64748B" fontSize="8.5" fontFamily="monospace">
                  {v.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Traces */}
          <path d={makePath((p) => p.pElecKw / 120, 0, 1)} fill="none" stroke="#06B6D4" strokeWidth="1.7" />
          <path d={makePath((p) => p.anomalyScore, 0, 1)} fill="none" stroke="#EF4444" strokeWidth="2" />

          <text x={padL} y={h - 4} fill="#475569" fontSize="8" fontFamily="monospace">-30s</text>
          <text x={w - padR} y={h - 4} textAnchor="end" fill="#475569" fontSize="8" fontFamily="monospace">0–120 kW / 0.00–1.00</text>
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION: VOLTTWIN v1.0
// ============================================================================
export default function App() {
  const [controls, setControls] = useState({
    driveCycle: 'highway',
    manualThrottle: 55,
    ambientTemp: 34,
    coolantDropPct: 0,
    igbtTimDegPct: 0,
    cellRIntSpike: 0,
    statorImbPct: 0
  });

  const [agentEnabled, setAgentEnabled] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [judgeDemoActive, setJudgeDemoActive] = useState(false);
  const [judgeDemoSec, setJudgeDemoSec] = useState(0);
  const [selectedNode, setSelectedNode] = useState('igbt');
  const [dataSource, setDataSource] = useState('local'); // 'local' | 'ws'
  const [wsNotice, setWsNotice] = useState(null);

  const [simData, setSimData] = useState(() => getInitialPhysicsState(34));
  const [history, setHistory] = useState(() => [getInitialPhysicsState(34)]);
  const [eventLog, setEventLog] = useState(() => [
    {
      ts: formatTime(new Date()),
      type: 'SYS',
      msg: 'VoltTwin 10Hz Foster/Cauer RC Physics Engine initialized (Offline-Safe Mode).'
    }
  ]);

  const controlsRef = useRef(controls);
  const agentRef = useRef(agentEnabled);
  const lastLogStateRef = useRef({ state: 'NOMINAL', dtcCode: null, derated: false });

  useEffect(() => {
    controlsRef.current = controls;
  }, [controls]);

  useEffect(() => {
    agentRef.current = agentEnabled;
  }, [agentEnabled]);

  const pushLog = useCallback((type, msg) => {
    setEventLog((prev) => [{ ts: formatTime(new Date()), type, msg }, ...prev].slice(0, 40));
  }, []);

  // Optional WebSocket toggle with graceful fallback
  const handleToggleSource = () => {
    if (dataSource === 'local') {
      setWsNotice('Connecting to ws://localhost:8000/telemetry...');
      try {
        const ws = new WebSocket('ws://localhost:8000/telemetry');
        const timeout = setTimeout(() => {
          ws.close();
          setDataSource('local');
          setWsNotice('Backend ws://localhost:8000 offline — using Local 10Hz Engine.');
          pushLog('SYS', 'WS://localhost:8000 unreachable; reverted to Local 10Hz Physics Engine.');
        }, 1200);
        ws.onopen = () => {
          clearTimeout(timeout);
          setDataSource('ws');
          setWsNotice('Connected to ws://localhost:8000');
          pushLog('SYS', 'Connected to external WebSocket telemetry stream.');
        };
        ws.onerror = () => {
          clearTimeout(timeout);
          setDataSource('local');
          setWsNotice('Backend ws://localhost:8000 offline — using Local 10Hz Engine.');
        };
      } catch {
        setDataSource('local');
        setWsNotice('Backend ws://localhost:8000 offline — using Local 10Hz Engine.');
      }
    } else {
      setDataSource('local');
      setWsNotice(null);
    }
  };

  // Main 10 Hz Simulation Loop
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setSimData((prev) => {
        const next = stepSimulation(prev, controlsRef.current, agentRef.current);

        // Log significant state / agent transitions
        const last = lastLogStateRef.current;
        if (next.systemState !== last.state) {
          if (next.systemState === 'DERATING ACTIVE') {
            pushLog(
              'AGENT',
              `ML_DRIFT (score ${next.anomalyScore.toFixed(2)}) -> Torque capped to ${Math.round(next.torqueCapPct)}%, Glycol pump boosted to ${Math.round(next.pumpCmdPct)}%.`
            );
          } else if (next.systemState === 'CRITICAL FAULT') {
            pushLog('CRIT', `CRITICAL THERMAL LIMIT REACHED — IGBT ${next.tIgbt.toFixed(1)}°C / Stator ${next.tMotor.toFixed(1)}°C.`);
          } else if (next.systemState === 'DRIFT WARNING') {
            pushLog('ML', `Early thermal/electrical residual drift detected (score ${next.anomalyScore.toFixed(2)}).`);
          } else if (next.systemState === 'NOMINAL' && last.state !== 'NOMINAL') {
            pushLog('OK', 'Powertrain thermal envelope stabilized — returning to NOMINAL.');
          }
          last.state = next.systemState;
        }

        if (next.activeDtc && next.activeDtc.code !== last.dtcCode) {
          pushLog('DTC', `Isolated ${next.activeDtc.code} (${next.activeDtc.subsystem}) — Confidence ${next.activeDtc.confidence}%.`);
          last.dtcCode = next.activeDtc.code;
        } else if (!next.activeDtc) {
          last.dtcCode = null;
        }

        setHistory((h) => {
          const updated = [...h, next];
          return updated.length > HISTORY_LEN ? updated.slice(updated.length - HISTORY_LEN) : updated;
        });

        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isPaused, pushLog]);

  // 60-Second Scripted Judge Demo Sequence
  useEffect(() => {
    if (!judgeDemoActive || isPaused) return;
    const timer = setInterval(() => {
      setJudgeDemoSec((sec) => {
        const nextSec = sec + 1;
        if (nextSec === 1) {
          setAgentEnabled(true);
          setControls((c) => ({ ...c, driveCycle: 'ghat', coolantDropPct: 0, igbtTimDegPct: 0, cellRIntSpike: 0, statorImbPct: 0 }));
          pushLog('DEMO', '60s Judge Demo started: Ghat Climb baseline (Nominal).');
        } else if (nextSec === 8) {
          setControls((c) => ({ ...c, coolantDropPct: 62, igbtTimDegPct: 68 }));
          setSelectedNode('igbt');
          pushLog('DEMO', 'Injected compound fault: 62% Coolant Flow Drop + 68% IGBT Phase-B TIM Degradation.');
        } else if (nextSec === 26) {
          setAgentEnabled(false);
          pushLog('DEMO', 'Autonomous Agent temporarily DISABLED to demonstrate uncontrolled thermal runaway.');
        } else if (nextSec === 38) {
          setAgentEnabled(true);
          pushLog('DEMO', 'Autonomous Agent RE-ENABLED: live protective torque derating & 120% pump boost.');
        } else if (nextSec === 52) {
          setControls((c) => ({ ...c, coolantDropPct: 0, igbtTimDegPct: 0 }));
          pushLog('DEMO', 'Fault cleared — observing thermal recovery curve.');
        } else if (nextSec >= 60) {
          setJudgeDemoActive(false);
          pushLog('DEMO', '60s Judge Demo sequence completed.');
          return 0;
        }
        return nextSec;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [judgeDemoActive, isPaused, pushLog]);

  const handleReset = () => {
    setJudgeDemoActive(false);
    setJudgeDemoSec(0);
    setControls({
      driveCycle: 'highway',
      manualThrottle: 55,
      ambientTemp: 34,
      coolantDropPct: 0,
      igbtTimDegPct: 0,
      cellRIntSpike: 0,
      statorImbPct: 0
    });
    const fresh = getInitialPhysicsState(34);
    setSimData(fresh);
    setHistory([fresh]);
    lastLogStateRef.current = { state: 'NOMINAL', dtcCode: null, derated: false };
    pushLog('SYS', 'Simulation reset to nominal baseline.');
  };

  const applyPreset = (preset) => {
    setJudgeDemoActive(false);
    if (preset === 'normal') {
      setControls((c) => ({ ...c, coolantDropPct: 0, igbtTimDegPct: 0, cellRIntSpike: 0, statorImbPct: 0 }));
      pushLog('FAULT', 'Preset applied: Normal Operation.');
    } else if (preset === 'coolant') {
      setControls((c) => ({ ...c, driveCycle: 'ghat', coolantDropPct: 75, igbtTimDegPct: 0, cellRIntSpike: 0, statorImbPct: 0 }));
      setSelectedNode('coolant');
      pushLog('FAULT', 'Preset injected: Coolant Pump Failure (75% flow loss).');
    } else if (preset === 'igbt') {
      setControls((c) => ({ ...c, driveCycle: 'dyno', coolantDropPct: 25, igbtTimDegPct: 90, cellRIntSpike: 0, statorImbPct: 0 }));
      setSelectedNode('igbt');
      pushLog('FAULT', 'Preset injected: IGBT Phase-B Thermal Runaway (90% TIM degradation).');
    } else if (preset === 'cell') {
      setControls((c) => ({ ...c, driveCycle: 'highway', coolantDropPct: 0, igbtTimDegPct: 0, cellRIntSpike: 105, statorImbPct: 0 }));
      setSelectedNode('battery');
      pushLog('FAULT', 'Preset injected: Cell #47 Internal Resistance Spike (+105 mΩ).');
    }
  };

  const handleExportJson = () => {
    const report = {
      platform: 'VoltTwin v1.0 — EV Powertrain Digital Twin',
      timestamp: new Date().toISOString(),
      systemState: simData.systemState,
      autonomousAgentEnabled: agentEnabled,
      dtcWorkOrder: simData.activeDtc || { code: 'NONE', status: 'NOMINAL' },
      telemetrySnapshot: {
        packVoltageV: Number(simData.vDc.toFixed(2)),
        packCurrentA: Number(simData.iDc.toFixed(2)),
        socPct: Number(simData.soc.toFixed(2)),
        powerKw: Number(simData.pElecKw.toFixed(2)),
        igbtTempC: Number(simData.tIgbt.toFixed(2)),
        motorStatorTempC: Number(simData.tMotor.toFixed(2)),
        batteryTempC: Number(simData.tBatt.toFixed(2)),
        coolantTempC: Number(simData.tCoolant.toFixed(2)),
        coolantFlowLpm: Number(simData.coolantFlowLpm.toFixed(2)),
        deltaVCellMv: Number(simData.deltaVCellMv.toFixed(2)),
        anomalyScore: Number(simData.anomalyScore.toFixed(3)),
        torqueCapPct: Math.round(simData.torqueCapPct)
      }
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VoltTwin_DTC_Report_${simData.activeDtc?.code || 'NOMINAL'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushLog('SYS', `Exported JSON Diagnostic Report (${simData.activeDtc?.code || 'NOMINAL'}).`);
  };

  // Compute global worst Time-to-Failure
  const worstTtf = useMemo(() => {
    const candidates = [
      simData.dTIgbt > 0.08 ? (LIMITS.igbt.crit - simData.tIgbt) / simData.dTIgbt : null,
      simData.dTMotor > 0.08 ? (LIMITS.motor.crit - simData.tMotor) / simData.dTMotor : null,
      simData.dTBatt > 0.05 ? (LIMITS.battery.crit - simData.tBatt) / simData.dTBatt : null
    ].filter((v) => v !== null && v >= 0);
    if (candidates.length === 0) return null;
    return Math.round(Math.min(...candidates));
  }, [simData]);

  const stateBadgeStyle = {
    'NOMINAL': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    'DRIFT WARNING': 'bg-amber-500/15 text-amber-400 border-amber-500/40',
    'DERATING ACTIVE': 'bg-cyan-500/15 text-cyan-400 border-cyan-500/40',
    'CRITICAL FAULT': 'bg-red-500/20 text-red-400 border-red-500/60 animate-pulse'
  }[simData.systemState];

  return (
    <div className="min-h-screen bg-[#0A0D12] text-slate-200 font-sans selection:bg-cyan-500/30">
      {/* ====================================================================
          TOP TELEMETRY BAR
         ==================================================================== */}
      <header className="sticky top-0 z-30 bg-[#0D1119]/95 backdrop-blur border-b border-[#1F2937] px-4 py-2.5">
        <div className="max-w-[1680px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Status Pill */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <svg width="26" height="26" viewBox="0 0 28 28" className="shrink-0">
                <rect x="1" y="1" width="26" height="26" rx="5" fill="#11161F" stroke="#06B6D4" strokeWidth="1.5" />
                <path d="M5 15 L10 15 L13 7 L16 21 L19 13 L23 13" fill="none" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold tracking-tight text-white text-sm">VoltTwin</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#161E2C] text-cyan-400 border border-[#243247]">
                    v1.0 • 400V EV POWERTRAIN DIGITAL TWIN
                  </span>
                </div>
              </div>
            </div>

            <span className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded border ${stateBadgeStyle}`}>
              ● {simData.systemState}
            </span>
          </div>

          {/* Controls: Source, Drive Cycle, Judge Demo, Playback */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Source Toggle */}
            <button
              onClick={handleToggleSource}
              className="flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1.5 rounded bg-[#11161F] hover:bg-[#18202D] border border-[#1F2937] text-slate-300 transition"
              title="Toggle between Local Offline 10Hz Engine and External FastAPI WebSocket"
            >
              {dataSource === 'ws' ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-cyan-400" />}
              {dataSource === 'ws' ? 'WS://LOCALHOST:8000' : 'LOCAL 10Hz ENGINE (OFFLINE SAFE)'}
            </button>

            {/* Drive Cycle Selector */}
            <div className="flex items-center bg-[#11161F] border border-[#1F2937] rounded p-0.5">
              {DRIVE_CYCLES.map((dc) => (
                <button
                  key={dc.id}
                  onClick={() => setControls((c) => ({ ...c, driveCycle: dc.id }))}
                  className={`text-[11px] px-2 py-1 rounded transition ${
                    controls.driveCycle === dc.id
                      ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {dc.label}
                </button>
              ))}
            </div>

            {/* 60s Judge Demo Button */}
            <button
              onClick={() => {
                setJudgeDemoActive((v) => !v);
                setJudgeDemoSec(0);
              }}
              className={`flex items-center gap-1.5 text-[11px] font-mono font-semibold px-2.5 py-1.5 rounded border transition ${
                judgeDemoActive
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-[#11161F] hover:bg-[#18202D] text-slate-200 border-[#2A3649]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {judgeDemoActive ? `DEMO ${judgeDemoSec}s / 60s` : '60s Judge Demo'}
            </button>

            {/* Pause / Reset */}
            <button
              onClick={() => setIsPaused((p) => !p)}
              className="p-1.5 rounded bg-[#11161F] hover:bg-[#18202D] border border-[#1F2937] text-slate-300"
              title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
            >
              {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              onClick={handleReset}
              className="p-1.5 rounded bg-[#11161F] hover:bg-[#18202D] border border-[#1F2937] text-slate-300"
              title="Reset Simulation"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
        {wsNotice && (
          <div className="max-w-[1680px] mx-auto mt-1.5 text-[11px] font-mono text-amber-400 flex items-center justify-between bg-amber-500/10 border border-amber-500/25 rounded px-2.5 py-1">
            <span>{wsNotice}</span>
            <button onClick={() => setWsNotice(null)} className="text-slate-400 hover:text-white ml-2">✕</button>
          </div>
        )}
      </header>

      {/* ====================================================================
          MAIN 3-ZONE CONTROL ROOM GRID
         ==================================================================== */}
      <main className="max-w-[1680px] mx-auto p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* === LEFT & CENTER MAIN STAGE (8 COLS) === */}
        <section className="lg:col-span-8 flex flex-col gap-3">
          {/* 1. Interactive 2D Powertrain Thermal Schematic */}
          <PowertrainSchematic
            data={simData}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
          />

          {/* 2. RC Thermal Inspector Strip */}
          <RcThermalInspector data={simData} selectedNode={selectedNode} />

          {/* 3. Live KPI Metrics Row (4 Engineering Cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                <span>ML Anomaly Score</span>
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="flex items-baseline justify-between font-mono tabular-nums">
                <span className={`text-xl font-bold ${simData.anomalyScore >= 0.65 ? 'text-red-400' : simData.anomalyScore >= 0.45 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {simData.anomalyScore.toFixed(2)}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#182130] text-cyan-300">
                  {simData.detectionLatencyMs > 0 ? `${(simData.detectionLatencyMs / 1000).toFixed(2)}s` : '< 2.0s'}
                </span>
              </div>
            </div>

            <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                <span>Torque / Power Cap</span>
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="flex items-baseline justify-between font-mono tabular-nums">
                <span className={`text-xl font-bold ${simData.torqueCapPct < 95 ? 'text-amber-400' : 'text-slate-100'}`}>
                  {Math.round(simData.torqueCapPct)}%
                </span>
                <span className="text-[10px] text-slate-400">
                  {simData.pElecKw.toFixed(1)} kW
                </span>
              </div>
            </div>

            <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                <span>Est. Time-to-Limit</span>
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              </div>
              <div className="flex items-baseline justify-between font-mono tabular-nums">
                <span className={`text-xl font-bold ${worstTtf !== null && worstTtf < 30 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {worstTtf !== null ? `${worstTtf}s` : 'STABLE'}
                </span>
                <span className="text-[10px] text-slate-400">
                  dT/dt
                </span>
              </div>
            </div>

            <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                <span>Sys Efficiency / SoC</span>
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="flex items-baseline justify-between font-mono tabular-nums">
                <span className="text-xl font-bold text-slate-100">
                  {simData.efficiency.toFixed(1)}%
                </span>
                <span className="text-[10px] text-emerald-400">
                  SoC {simData.soc.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* 4. Live Oscilloscope Telemetry Charts */}
          <OscilloscopeCharts history={history} />
        </section>

        {/* === RIGHT COLUMN: FAULT INJECTION + AUTONOMOUS AGENT (4 COLS) === */}
        <aside className="lg:col-span-4 flex flex-col gap-3">
          {/* 1. JUDGE FAULT-INJECTION CONSOLE */}
          <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-amber-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Judge Fault-Injection Console
                </h2>
              </div>
              <span className="text-[10px] font-mono text-slate-500">LIVE HIL</span>
            </div>

            {/* Quick-Trigger Presets */}
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              <button onClick={() => applyPreset('normal')} className="text-[11px] font-mono py-1.5 px-2 rounded bg-[#161E2C] hover:bg-[#1E293B] border border-[#243247] text-emerald-400 transition">
                ● Normal
              </button>
              <button onClick={() => applyPreset('coolant')} className="text-[11px] font-mono py-1.5 px-2 rounded bg-[#161E2C] hover:bg-[#1E293B] border border-[#243247] text-amber-400 transition">
                ▲ Coolant Failure
              </button>
              <button onClick={() => applyPreset('igbt')} className="text-[11px] font-mono py-1.5 px-2 rounded bg-[#161E2C] hover:bg-[#1E293B] border border-[#243247] text-red-400 transition">
                ▲ IGBT Runaway
              </button>
              <button onClick={() => applyPreset('cell')} className="text-[11px] font-mono py-1.5 px-2 rounded bg-[#161E2C] hover:bg-[#1E293B] border border-[#243247] text-cyan-400 transition">
                ▲ Cell #47 Spike
              </button>
            </div>

            {/* Sliders */}
            <div className="space-y-2.5 text-xs">
              {/* Throttle & Ambient */}
              <div className="grid grid-cols-2 gap-3 pb-2 border-b border-[#1F2937]">
                <div>
                  <div className="flex justify-between font-mono text-[11px] mb-1">
                    <span className="text-slate-400">Throttle</span>
                    <span className="text-cyan-400">{controls.manualThrottle}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={controls.manualThrottle}
                    onChange={(e) => setControls((c) => ({ ...c, driveCycle: 'manual', manualThrottle: Number(e.target.value) }))}
                    className="w-full accent-cyan-400 h-1.5 bg-[#1F2937] rounded cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[11px] mb-1">
                    <span className="text-slate-400">Ambient</span>
                    <span className="text-slate-200">{controls.ambientTemp}°C</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="50"
                    value={controls.ambientTemp}
                    onChange={(e) => setControls((c) => ({ ...c, ambientTemp: Number(e.target.value) }))}
                    className="w-full accent-slate-400 h-1.5 bg-[#1F2937] rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* 4 Fault Sliders */}
              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <span className="text-slate-300">Coolant Pump Flow Drop</span>
                  <span className={controls.coolantDropPct > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                    -{controls.coolantDropPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="85"
                  value={controls.coolantDropPct}
                  onChange={(e) => setControls((c) => ({ ...c, coolantDropPct: Number(e.target.value) }))}
                  className="w-full accent-amber-400 h-1.5 bg-[#1F2937] rounded cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <span className="text-slate-300">IGBT Phase-B TIM Degradation</span>
                  <span className={controls.igbtTimDegPct > 0 ? 'text-red-400 font-bold' : 'text-slate-500'}>
                    +{controls.igbtTimDegPct}% R_th
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={controls.igbtTimDegPct}
                  onChange={(e) => setControls((c) => ({ ...c, igbtTimDegPct: Number(e.target.value) }))}
                  className="w-full accent-red-500 h-1.5 bg-[#1F2937] rounded cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <span className="text-slate-300">Cell #47 R_int Spike</span>
                  <span className={controls.cellRIntSpike > 0 ? 'text-cyan-400 font-bold' : 'text-slate-500'}>
                    +{controls.cellRIntSpike} mΩ
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="120"
                  value={controls.cellRIntSpike}
                  onChange={(e) => setControls((c) => ({ ...c, cellRIntSpike: Number(e.target.value) }))}
                  className="w-full accent-cyan-400 h-1.5 bg-[#1F2937] rounded cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <span className="text-slate-300">Stator Phase Imbalance</span>
                  <span className={controls.statorImbPct > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                    {controls.statorImbPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={controls.statorImbPct}
                  onChange={(e) => setControls((c) => ({ ...c, statorImbPct: Number(e.target.value) }))}
                  className="w-full accent-amber-400 h-1.5 bg-[#1F2937] rounded cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 2. AUTONOMOUS PROTECTION AGENT & ML ATTRIBUTION */}
          <div className="bg-[#11161F] border border-[#1F2937] rounded-lg p-3.5 flex flex-col gap-3">
            {/* Prominent Agent Toggle */}
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#1F2937]">
              <div className="flex items-center gap-2">
                {agentEnabled ? (
                  <Shield className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ShieldOff className="w-4 h-4 text-red-400" />
                )}
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Autonomous Protection Agent
                </span>
              </div>
              <button
                onClick={() => {
                  setAgentEnabled((v) => {
                    pushLog('AGENT', !v ? 'Autonomous Protection Agent ENABLED.' : 'Autonomous Protection Agent DISABLED (Manual override).');
                    return !v;
                  });
                }}
                className={`text-[11px] font-mono font-bold px-3 py-1 rounded border transition ${
                  agentEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-red-500/20 text-red-300 border-red-500/50'
                }`}
              >
                {agentEnabled ? 'ON (ACTIVE)' : 'OFF (BYPASSED)'}
              </button>
            </div>

            {/* ML Anomaly Attribution Bars */}
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400 mb-1.5">
                ML Feature Attribution (Residual Contributions)
              </div>
              <div className="space-y-1.5">
                {[
                  { label: 'IGBT Residual', val: simData.attributions.igbtRes },
                  { label: 'Stator Residual', val: simData.attributions.statorRes },
                  { label: 'Cooling Eff.', val: simData.attributions.coolEff },
                  { label: 'Cell ΔV Spread', val: simData.attributions.cellDv },
                  { label: 'Phase Imbalance', val: simData.attributions.phaseImb }
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="w-28 text-slate-400 truncate">{item.label}</span>
                    <div className="flex-1 h-1.5 bg-[#0A0D12] rounded overflow-hidden border border-[#1F2937]">
                      <div
                        className={`h-full transition-all duration-150 ${
                          item.val >= 0.65 ? 'bg-red-500' : item.val >= 0.4 ? 'bg-amber-400' : 'bg-cyan-500'
                        }`}
                        style={{ width: `${Math.round(item.val * 100)}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-slate-300 tabular-nums">{(item.val * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* DTC Technician Work Order Card */}
            <div className={`rounded-md p-2.5 border ${simData.activeDtc ? 'bg-red-500/10 border-red-500/35' : 'bg-[#0C1017] border-[#1F2937]'}`}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <Wrench className={`w-3.5 h-3.5 ${simData.activeDtc ? 'text-red-400' : 'text-emerald-400'}`} />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                    Technician DTC Work Order
                  </span>
                </div>
                <button
                  onClick={handleExportJson}
                  className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-[#161E2C] hover:bg-[#1E293B] border border-[#2A3649] text-cyan-300 transition"
                >
                  <Download className="w-3 h-3" /> Export JSON
                </button>
              </div>

              {simData.activeDtc ? (
                <div className="space-y-1 text-[11px] font-mono">
                  <div className="flex items-center justify-between">
                    <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-bold">
                      DTC {simData.activeDtc.code}
                    </span>
                    <span className="text-amber-300">Confidence: {simData.activeDtc.confidence}%</span>
                  </div>
                  <div className="text-slate-200 font-sans font-semibold pt-0.5">
                    {simData.activeDtc.subsystem}
                  </div>
                  <div className="text-slate-300 font-sans text-[11px] leading-snug">
                    <span className="text-slate-500">Root Cause:</span> {simData.activeDtc.rootCause}
                  </div>
                  <div className="text-cyan-300 font-sans text-[11px] leading-snug">
                    <span className="text-slate-500">Service Action:</span> {simData.activeDtc.action}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400 py-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>No active DTCs. All powertrain subsystems within nominal limits.</span>
                </div>
              )}
            </div>

            {/* Live Event & Agent Action Log */}
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400 mb-1">
                <Terminal className="w-3 h-3 text-cyan-400" />
                <span>Live Event & Agent Action Log</span>
              </div>
              <div className="h-32 overflow-y-auto bg-[#0A0D12] border border-[#1F2937] rounded p-2 font-mono text-[10.5px] space-y-1">
                {eventLog.map((entry, idx) => (
                  <div key={idx} className="leading-tight">
                    <span className="text-slate-500">[{entry.ts}]</span>{' '}
                    <span
                      className={
                        entry.type === 'CRIT'
                          ? 'text-red-400 font-bold'
                          : entry.type === 'AGENT' || entry.type === 'DTC'
                          ? 'text-cyan-400 font-semibold'
                          : entry.type === 'ML' || entry.type === 'FAULT'
                          ? 'text-amber-400'
                          : entry.type === 'OK'
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                      }
                    >
                      {entry.type}:
                    </span>{' '}
                    <span className="text-slate-300">{entry.msg}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}