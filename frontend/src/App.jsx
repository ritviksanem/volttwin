import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FreeDriveViewport from './components/FreeDriveViewport';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  Gauge,
  Layers,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sliders,
  Thermometer,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// 1. OEM-Grounded Vehicle Presets (Exact parity with backend/main.py)
// ---------------------------------------------------------------------------
const INITIAL_PRESETS = {
  syros_ev_42: {
    id: 'syros_ev_42',
    name: 'Kia Syros EV (42 kWh)',
    category: 'Compact Electric SUV',
    chemistry: 'NMC',
    cooling_type: 'liquid',
    capacity_kwh: 42.0,
    v_nom: 360.0,
    v_max: 408.0,
    v_min: 300.0,
    peak_power_kw: 99.3,
    peak_torque_nm: 255.0,
    max_rpm: 12000.0,
    base_dcir_ohm: 0.068,
    dc_link_cap_uf: 900.0,
    inv_r_on_ohm: 0.0042,
    inv_e_sw_mj: 2.4,
    motor_r_stator_ohm: 0.018,
    r_th_pack: 0.028,
    c_th_pack: 22000.0,
    r_th_inv: 0.022,
    c_th_inv: 650.0,
    r_th_motor: 0.024,
    c_th_motor: 4200.0,
    nom_flow_lpm: 11.5,
    limits: { pack_warn: 46, pack_crit: 55, inv_warn: 90, inv_crit: 115, motor_warn: 115, motor_crit: 145 },
  },
  ather_450x_29: {
    id: 'ather_450x_29',
    name: 'Ather 450X (2.9 kWh)',
    category: 'Performance 2W Scooter',
    chemistry: '21700 Li-ion',
    cooling_type: 'air',
    capacity_kwh: 2.9,
    v_nom: 51.1,
    v_max: 58.8,
    v_min: 42.0,
    peak_power_kw: 6.4,
    peak_torque_nm: 26.0,
    max_rpm: 6500.0,
    base_dcir_ohm: 0.032,
    dc_link_cap_uf: 2200.0,
    inv_r_on_ohm: 0.0028,
    inv_e_sw_mj: 0.45,
    motor_r_stator_ohm: 0.012,
    r_th_pack: 0.14,
    c_th_pack: 3400.0,
    r_th_inv: 0.11,
    c_th_inv: 220.0,
    r_th_motor: 0.095,
    c_th_motor: 1100.0,
    nom_flow_lpm: 0.0,
    limits: { pack_warn: 45, pack_crit: 54, inv_warn: 82, inv_crit: 102, motor_warn: 100, motor_crit: 125 },
  },
  ather_rizta_29: {
    id: 'ather_rizta_29',
    name: 'Ather Rizta Z (2.9 kWh)',
    category: 'Family 2W Scooter',
    chemistry: '21700 Li-ion',
    cooling_type: 'air',
    capacity_kwh: 2.9,
    v_nom: 51.1,
    v_max: 58.8,
    v_min: 42.0,
    peak_power_kw: 4.3,
    peak_torque_nm: 22.0,
    max_rpm: 5800.0,
    base_dcir_ohm: 0.034,
    dc_link_cap_uf: 2000.0,
    inv_r_on_ohm: 0.0031,
    inv_e_sw_mj: 0.38,
    motor_r_stator_ohm: 0.014,
    r_th_pack: 0.145,
    c_th_pack: 3500.0,
    r_th_inv: 0.115,
    c_th_inv: 230.0,
    r_th_motor: 0.10,
    c_th_motor: 1150.0,
    nom_flow_lpm: 0.0,
    limits: { pack_warn: 45, pack_crit: 54, inv_warn: 80, inv_crit: 100, motor_warn: 98, motor_crit: 122 },
  },
  nexon_ev_45: {
    id: 'nexon_ev_45',
    name: 'Tata Nexon.ev 45 (45 kWh LFP)',
    category: '400V-Class LFP SUV',
    chemistry: 'LFP',
    cooling_type: 'liquid',
    capacity_kwh: 45.0,
    v_nom: 400.0,
    v_max: 456.0,
    v_min: 330.0,
    peak_power_kw: 106.0,
    peak_torque_nm: 215.0,
    max_rpm: 12500.0,
    base_dcir_ohm: 0.072,
    dc_link_cap_uf: 950.0,
    inv_r_on_ohm: 0.004,
    inv_e_sw_mj: 2.3,
    motor_r_stator_ohm: 0.017,
    r_th_pack: 0.026,
    c_th_pack: 24000.0,
    r_th_inv: 0.021,
    c_th_inv: 680.0,
    r_th_motor: 0.023,
    c_th_motor: 4400.0,
    nom_flow_lpm: 12.0,
    limits: { pack_warn: 48, pack_crit: 58, inv_warn: 92, inv_crit: 118, motor_warn: 118, motor_crit: 148 },
  },
  ioniq5_800v: {
    id: 'ioniq5_800v',
    name: 'Hyundai Ioniq 5 (800V SiC)',
    category: '800V Performance EV',
    chemistry: 'NMC',
    cooling_type: 'liquid',
    capacity_kwh: 72.6,
    v_nom: 700.0,
    v_max: 800.0,
    v_min: 580.0,
    peak_power_kw: 160.0,
    peak_torque_nm: 350.0,
    max_rpm: 15000.0,
    base_dcir_ohm: 0.085,
    dc_link_cap_uf: 700.0,
    inv_r_on_ohm: 0.0029,
    inv_e_sw_mj: 1.35,
    motor_r_stator_ohm: 0.015,
    r_th_pack: 0.022,
    c_th_pack: 32000.0,
    r_th_inv: 0.018,
    c_th_inv: 750.0,
    r_th_motor: 0.02,
    c_th_motor: 5200.0,
    nom_flow_lpm: 14.5,
    limits: { pack_warn: 47, pack_crit: 56, inv_warn: 100, inv_crit: 130, motor_warn: 122, motor_crit: 155 },
  },
};

const DEFAULT_CONTROLS = {
  preset_id: 'syros_ev_42',
  throttle_pct: 42,
  regen_pct: 0,
  f_sw_khz: 12,
  ambient_c: 34,
  coolant_flow_pct: 100,
  fault_inverter_short: false,
  fault_cell_imbalance: false,
  fault_coolant_block: false,
  agent_enabled: true,
};

// ---------------------------------------------------------------------------
// 2. Local Offline 10 Hz SIL Physics Engine (Seamless WebSocket Fallback)
// ---------------------------------------------------------------------------
function createLocalSimState(ambient = 34) {
  return {
    soc_pct: 82.0,
    soh_pct: 98.4,
    t_pack: ambient + 3.0,
    t_inv: ambient + 8.0,
    t_motor: ambient + 10.0,
    t_coolant_in: ambient + 2.0,
    t_coolant_out: ambient + 4.0,
    rpm: 3200.0,
    derate_factor: 1.0,
    pump_boost_pct: 100.0,
    tick: 0,
  };
}

function stepLocalPhysics(state, preset, controls, dt = 0.1) {
  state.tick += 1;
  const p = preset;
  const c = controls;
  const limits = p.limits;

  let effFlow = c.fault_coolant_block ? 15.0 : c.coolant_flow_pct;
  if (c.agent_enabled && state.pump_boost_pct > 100 && !c.fault_coolant_block) {
    effFlow = Math.min(120, effFlow * 1.2);
  }
  const flowRatio = Math.max(0.08, effFlow / 100);

  const isRegen = c.regen_pct > 0.5;
  let powerCmdKw = 0;
  let targetRpm = 600;
  if (isRegen) {
    powerCmdKw = -(c.regen_pct / 100) * (p.peak_power_kw * 0.42) * state.derate_factor;
    targetRpm = Math.max(800, p.max_rpm * (0.55 - 0.3 * (c.regen_pct / 100)));
  } else {
    powerCmdKw = (c.throttle_pct / 100) * p.peak_power_kw * state.derate_factor;
    targetRpm = 600 + (c.throttle_pct / 100) * (p.max_rpm - 600) * state.derate_factor;
  }

  state.rpm += (targetRpm - state.rpm) * 0.18;
  const omega = Math.max(1, (state.rpm * 2 * Math.PI) / 60);

  const frac = Math.max(0, Math.min(1, state.soc_pct / 100));
  const curve =
    p.chemistry === 'LFP'
      ? Math.max(0, Math.min(1, 0.08 * Math.tanh(12 * (frac - 0.1)) + 0.08 * Math.tanh(12 * (frac - 0.9)) + 0.5 + 0.18 * (frac - 0.5)))
      : 0.12 + 0.88 * Math.pow(frac, 0.85);
  const vOcv = p.v_min + (p.v_max - p.v_min) * curve;

  const tempDcirMult = 1 + 0.015 * Math.max(0, 25 - state.t_pack) + 0.008 * Math.max(0, state.t_pack - 45);
  const dcirOhm = p.base_dcir_ohm * tempDcirMult * (c.fault_cell_imbalance ? 1.25 : 1);

  const iPack = (powerCmdKw * 1000) / Math.max(1, vOcv);
  const vPack = vOcv - iPack * dcirOhm;
  const powerActualKw = (vPack * iPack) / 1000;

  const ahCap = (p.capacity_kwh * 1000) / p.v_nom;
  state.soc_pct = Math.max(2, Math.min(100, state.soc_pct - ((iPack * dt * 15) / (ahCap * 3600)) * 100));

  const torqueNm = Math.max(-p.peak_torque_nm * 0.4, Math.min(p.peak_torque_nm, (powerActualKw * 1000) / omega));
  const fieldWeakening = state.rpm > p.max_rpm * 0.62;
  const backEmfV = Math.min(vPack * 0.92, (state.rpm / p.max_rpm) * vPack * (fieldWeakening ? 0.78 : 0.95));
  const iRmsPhase = Math.abs(iPack) * 0.82 * (fieldWeakening ? 1.12 : 1);

  const fSwHz = c.f_sw_khz * 1000;
  const pCondInv = iRmsPhase * iRmsPhase * p.inv_r_on_ohm * 3;
  const pSwInv = p.inv_e_sw_mj * 1e-3 * fSwHz * (Math.abs(iRmsPhase) / 180) * (vPack / p.v_nom);
  const faultInvExtra = c.fault_inverter_short ? (p.v_nom > 200 ? 2200 : 480) : 0;
  const qInvW = pCondInv + pSwInv + faultInvExtra;

  const cDcF = p.dc_link_cap_uf * 1e-6;
  let vRippleV = (Math.abs(iPack) * 0.25) / Math.max(1e-6, fSwHz * cDcF);
  if (c.fault_inverter_short) vRippleV *= 2.4;

  const qPackW = iPack * iPack * dcirOhm * (c.fault_cell_imbalance ? 1.55 : 1);
  const qMotorW = 3 * iRmsPhase * iRmsPhase * p.motor_r_stator_ohm + 0.015 * Math.abs(powerActualKw * 1000);

  const timeAccel = 8.0;
  const tSink = p.cooling_type === 'liquid' ? state.t_coolant_in : c.ambient_c;
  const rPackEff = p.r_th_pack / Math.pow(flowRatio, 0.6);
  const rInvEff = p.r_th_inv / Math.pow(flowRatio, 0.75);
  const rMotorEff = p.r_th_motor / Math.pow(flowRatio, 0.65);

  state.t_pack = Math.max(c.ambient_c, state.t_pack + ((qPackW - (state.t_pack - tSink) / rPackEff) / p.c_th_pack) * dt * timeAccel);
  state.t_inv = Math.max(c.ambient_c, state.t_inv + ((qInvW - (state.t_inv - tSink) / rInvEff) / p.c_th_inv) * dt * timeAccel);
  state.t_motor = Math.max(c.ambient_c, state.t_motor + ((qMotorW - (state.t_motor - tSink) / rMotorEff) / p.c_th_motor) * dt * timeAccel);

  const qTotalRejected = Math.max(
    0,
    (state.t_pack - tSink) / rPackEff + (state.t_inv - tSink) / rInvEff + (state.t_motor - tSink) / rMotorEff
  );

  let flowLpm = 0;
  let coolantDeltaT = 1.0;
  let auxCoolingW = 12;
  if (p.cooling_type === 'liquid') {
    flowLpm = p.nom_flow_lpm * flowRatio;
    const mDot = Math.max(0.02, (flowLpm / 60) * 1.06);
    coolantDeltaT = Math.min(22, qTotalRejected / (mDot * 3400));
    state.t_coolant_in = c.ambient_c + 2 + 0.35 * coolantDeltaT;
    state.t_coolant_out = state.t_coolant_in + coolantDeltaT;
    auxCoolingW = +(45 * Math.pow(flowRatio, 2.4) + (state.t_inv > limits.inv_warn - 10 ? 180 : 35)).toFixed(1);
  } else {
    coolantDeltaT = Math.max(1.0, (state.t_inv - c.ambient_c) * 0.14);
    state.t_coolant_in = c.ambient_c;
    state.t_coolant_out = c.ambient_c + coolantDeltaT;
    auxCoolingW = +(12 * flowRatio).toFixed(1);
  }

  const deltaVMv = Math.max(4, 12 + Math.abs(iPack) * 0.04 + (c.fault_cell_imbalance ? 78 : 0) + (Math.random() - 0.5) * 3.6);

  // Offline multi-feature anomaly score approximating IsolationForest decision boundary
  const zPack = Math.max(0, (state.t_pack - (limits.pack_warn - 6)) / 10);
  const zInv = Math.max(0, (state.t_inv - (limits.inv_warn - 12)) / 18);
  const zMotor = Math.max(0, (state.t_motor - (limits.motor_warn - 14)) / 20);
  const zCell = Math.max(0, (deltaVMv - 32) / 38);
  const zCool = Math.max(0, (coolantDeltaT - 7.5) / 8);
  const zRip = Math.max(0, (vRippleV - (p.v_nom > 200 ? 4.5 : 1.5)) / 4);
  const rawStress = zPack * 0.75 + zInv * 0.85 + zMotor * 0.65 + zCell * 0.95 + zCool * 0.7 + zRip * 0.55;
  const anomalyScore = +Math.min(0.99, Math.max(0.08, 1 / (1 + Math.exp(-2.4 * (rawStress - 0.85))))).toFixed(3);

  const dtcs = [];
  if (c.fault_coolant_block || effFlow < 35) {
    dtcs.push({ code: 'P2600', subsystem: 'Cooling Loop', severity: 'CRITICAL', action: 'Pump Boost 120% + Thermal Derate' });
  }
  if (state.t_inv >= limits.inv_warn || c.fault_inverter_short) {
    dtcs.push({ code: 'P0A78', subsystem: 'Traction Inverter', severity: 'CRITICAL', action: 'Reduce f_sw + Clamp Phase Current' });
  }
  if (deltaVMv > 48 || c.fault_cell_imbalance) {
    dtcs.push({ code: 'P0A80', subsystem: 'HV Battery Cell #47', severity: 'WARNING', action: 'Active Cell Balancing + Cap Peak C-Rate' });
  }
  if (state.t_pack >= limits.pack_warn || state.t_motor >= limits.motor_warn) {
    dtcs.push({ code: 'P0A1F', subsystem: 'Powertrain Thermal', severity: 'CRITICAL', action: 'Limit Torque to 50% + Dispatch Work Order' });
  }

  const faultActive = anomalyScore > 0.65 || dtcs.length > 0;
  let agentState = c.agent_enabled ? 'MONITORING' : 'BYPASSED (MANUAL)';
  if (c.agent_enabled && faultActive) {
    state.derate_factor = Math.max(0.45, state.derate_factor - 0.06);
    state.pump_boost_pct = 120;
    agentState = 'INTERVENING (DERATING ACTIVE)';
  } else {
    state.derate_factor = Math.min(1.0, state.derate_factor + 0.05);
    state.pump_boost_pct = 100;
  }

  return {
    ts: +(Date.now() / 1000).toFixed(2),
    tick: state.tick,
    source_mode: 'LOCAL_SIL_FALLBACK',
    preset_id: p.id,
    vehicle_name: p.name,
    cooling_type: p.cooling_type,
    electrical: {
      soc_pct: +state.soc_pct.toFixed(2),
      soh_pct: state.soh_pct,
      v_pack_v: +vPack.toFixed(2),
      v_ocv_v: +vOcv.toFixed(2),
      i_pack_a: +iPack.toFixed(2),
      power_kw: +powerActualKw.toFixed(2),
      is_regen: isRegen,
      dcir_mohm: +(dcirOhm * 1000).toFixed(2),
      cell_delta_v_mv: +deltaVMv.toFixed(1),
      f_sw_khz: c.f_sw_khz,
      dc_link_ripple_v: +vRippleV.toFixed(2),
    },
    motor: {
      rpm: Math.round(state.rpm),
      torque_nm: +torqueNm.toFixed(1),
      i_rms_a: +iRmsPhase.toFixed(1),
      back_emf_v: +backEmfV.toFixed(1),
      field_weakening: fieldWeakening,
    },
    thermal: {
      t_pack_c: +state.t_pack.toFixed(2),
      t_inv_c: +state.t_inv.toFixed(2),
      t_motor_c: +state.t_motor.toFixed(2),
      t_coolant_in_c: +state.t_coolant_in.toFixed(2),
      t_coolant_out_c: +state.t_coolant_out.toFixed(2),
      coolant_delta_t_c: +coolantDeltaT.toFixed(2),
      flow_lpm: +flowLpm.toFixed(2),
      aux_cooling_w: auxCoolingW,
      q_pack_w: +qPackW.toFixed(1),
      q_inv_w: +qInvW.toFixed(1),
      q_motor_w: +qMotorW.toFixed(1),
      limits,
    },
    ml_agent: {
      engine: 'Local SIL Fallback (Offline Safe)',
      anomaly_score: anomalyScore,
      threshold: 0.65,
      agent_enabled: c.agent_enabled,
      agent_state: agentState,
      derate_pct: +((1 - state.derate_factor) * 100).toFixed(1),
      active_dtcs: dtcs,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. ANSI/ISA-101 Color & Thermal Helpers
// ---------------------------------------------------------------------------
function thermalSeverity(temp, warn, crit) {
  if (temp >= crit) return 'crit';
  if (temp >= warn) return 'warn';
  return 'nom';
}

function thermalColor(temp, warn, crit) {
  const sev = thermalSeverity(temp, warn, crit);
  if (sev === 'crit') return '#EF4444';
  if (sev === 'warn') return '#F59E0B';
  return '#CBD5E1';
}

function heatIntensity(temp, ambient, crit) {
  return Math.max(0, Math.min(1, (temp - ambient) / Math.max(12, crit - ambient)));
}

// ANSI/ISA-101 Calibrated Deviation Bar (shows normal operating zone vs warn/crit)
function IsaDeviationBar({ value, min, warn, crit, max, unit = '°C' }) {
  const clamp = (v) => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
  const valPct = clamp(value);
  const warnPct = clamp(warn);
  const critPct = clamp(crit);
  const sev = thermalSeverity(value, warn, crit);
  const markerColor = sev === 'crit' ? '#EF4444' : sev === 'warn' ? '#F59E0B' : '#E4E7EC';

  return (
    <div className="w-full">
      <div className="relative h-2 w-full bg-[#151820] border border-[#252A34] rounded-[1px] overflow-hidden">
        {/* Normal band */}
        <div className="absolute top-0 bottom-0 left-0 bg-[#232834]" style={{ width: `${warnPct}%` }} />
        {/* Warning band */}
        <div
          className="absolute top-0 bottom-0 bg-[#F59E0B]/25 border-l border-[#F59E0B]/70"
          style={{ left: `${warnPct}%`, width: `${Math.max(0, critPct - warnPct)}%` }}
        />
        {/* Critical band */}
        <div
          className="absolute top-0 bottom-0 right-0 bg-[#EF4444]/30 border-l border-[#EF4444]/80"
          style={{ left: `${critPct}%` }}
        />
        {/* Active live fill */}
        <div
          className="absolute top-0 bottom-0 left-0 transition-all duration-100"
          style={{
            width: `${valPct}%`,
            backgroundColor: sev === 'crit' ? '#EF4444' : sev === 'warn' ? '#F59E0B' : '#64748B',
            opacity: sev === 'nom' ? 0.55 : 0.85,
          }}
        />
        {/* Calibrated needle indicator */}
        <div
          className="absolute -top-[1px] -bottom-[1px] w-[2px] transition-all duration-100"
          style={{ left: `calc(${valPct}% - 1px)`, backgroundColor: markerColor }}
        />
      </div>
      <div className="flex justify-between mt-1 text-[9px] font-mono text-[#6B7280] tabular-nums">
        <span>{min}{unit}</span>
        <span>WARN {warn}</span>
        <span>CRIT {crit}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Hyper-Realistic 60fps CAD-Cutaway Hardware Schematic SVG
// ---------------------------------------------------------------------------
function PowertrainCutaway({ frame, preset, controls, selectedNode, onSelectNode }) {
  const rotorRef = useRef(null);
  const impellerRef = useRef(null);
  const dcBusPosRef = useRef(null);
  const dcBusNegRef = useRef(null);
  const acUref = useRef(null);
  const acVref = useRef(null);
  const acWref = useRef(null);
  const coolPipeRef = useRef(null);
  const airStreamRef = useRef(null);
  const latestRef = useRef({ frame, controls, preset });

  useEffect(() => {
    latestRef.current = { frame, controls, preset };
  }, [frame, controls, preset]);

  // Smooth 60 fps hardware animation loop (zero React re-renders)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let rotorAngle = 0;
    let impellerAngle = 0;
    let dcOffset = 0;
    let acOffset = 0;
    let coolOffset = 0;
    let airOffset = 0;

    const animate = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const { frame: f, controls: c } = latestRef.current;

      const rpm = f.motor.rpm || 0;
      const pwrAbs = Math.abs(f.electrical.power_kw || 0);
      const dir = f.electrical.is_regen ? -1 : 1;
      const flowLpm = f.thermal.flow_lpm || 0;

      // Motor rotor rotation proportional to RPM (dir stays forward vehicle travel)
      const degPerSecRotor = Math.min(720, (rpm / 60) * 6.5);
      rotorAngle = (rotorAngle + degPerSecRotor * dt) % 360;
      if (rotorRef.current) {
        rotorRef.current.setAttribute('transform', `rotate(${rotorAngle.toFixed(1)} 920 176)`);
      }

      // Centrifugal pump impeller rotation (stalls on blockage)
      const pumpSpeed = c.fault_coolant_block ? 0 : Math.min(540, flowLpm * 28);
      impellerAngle = (impellerAngle + pumpSpeed * dt) % 360;
      if (impellerRef.current) {
        impellerRef.current.setAttribute('transform', `rotate(${impellerAngle.toFixed(1)} 365 392)`);
      }

      // Bidirectional HV DC & 3-phase AC packet velocity scaled to live kW
      const cableSpeed = pwrAbs > 0.15 ? Math.min(260, 22 + pwrAbs * 2.4) : 0;
      dcOffset = (dcOffset - dir * cableSpeed * dt) % 48;
      acOffset = (acOffset - dir * cableSpeed * 1.15 * dt) % 36;

      if (dcBusPosRef.current) dcBusPosRef.current.setAttribute('stroke-dashoffset', dcOffset.toFixed(1));
      if (dcBusNegRef.current) dcBusNegRef.current.setAttribute('stroke-dashoffset', (dcOffset + 12).toFixed(1));
      if (acUref.current) acUref.current.setAttribute('stroke-dashoffset', acOffset.toFixed(1));
      if (acVref.current) acVref.current.setAttribute('stroke-dashoffset', (acOffset + 12).toFixed(1));
      if (acWref.current) acWref.current.setAttribute('stroke-dashoffset', (acOffset + 24).toFixed(1));

      // Coolant / Airflow movement
      const coolSpeed = c.fault_coolant_block ? 0 : Math.min(180, flowLpm * 10);
      coolOffset = (coolOffset - coolSpeed * dt) % 32;
      if (coolPipeRef.current) coolPipeRef.current.setAttribute('stroke-dashoffset', coolOffset.toFixed(1));

      const airSpeed = 24 + (c.coolant_flow_pct / 100) * 65 + (rpm / 120);
      airOffset = (airOffset - airSpeed * dt) % 44;
      if (airStreamRef.current) airStreamRef.current.setAttribute('stroke-dashoffset', airOffset.toFixed(1));

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const { electrical, motor, thermal, ml_agent } = frame;
  const limits = thermal.limits;
  const isRegen = electrical.is_regen;
  const flowColor = isRegen ? '#38BDF8' : '#FF5C00'; // ISO 6469 HV Orange vs Regen Ice Cyan
  const busGlow = isRegen ? 'url(#regenGlow)' : 'url(#hvOrangeGlow)';

  const packHeat = heatIntensity(thermal.t_pack_c, controls.ambient_c, limits.pack_crit);
  const invHeat = heatIntensity(thermal.t_inv_c, controls.ambient_c, limits.inv_crit);
  const motorHeat = heatIntensity(thermal.t_motor_c, controls.ambient_c, limits.motor_crit);

  const packCol = thermalColor(thermal.t_pack_c, limits.pack_warn, limits.pack_crit);
  const invCol = thermalColor(thermal.t_inv_c, limits.inv_warn, limits.inv_crit);
  const motorCol = thermalColor(thermal.t_motor_c, limits.motor_warn, limits.motor_crit);
  const cellHot = electrical.cell_delta_v_mv > 48 || controls.fault_cell_imbalance;
  const isLiquid = preset.cooling_type === 'liquid';
  const rippleAmp = Math.min(1, electrical.dc_link_ripple_v / (preset.v_nom > 200 ? 6.5 : 2.0));

  // Precompute 12 stator copper coils around (920, 176)
  const statorCoils = useMemo(() => Array.from({ length: 12 }, (_, i) => i * 30), []);

  // Precompute 21700 honeycomb cells for Ather scooters
  const honeycomb21700 = useMemo(() => {
    const pts = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 10; c++) {
        pts.push({
          cx: 66 + c * 20 + (r % 2 === 1 ? 10 : 0),
          cy: 112 + r * 19,
          idx: r * 10 + c + 1,
        });
      }
    }
    return pts;
  }, []);

  return (
    <div className="relative w-full bg-[#0C0E13] border border-[#22262E] rounded-[3px] overflow-hidden">
      {/* Top Bench Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[#1E222A] bg-[#101217]">
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#CBD5E1] font-semibold">
            CAD POWERTRAIN CUTAWAY • SIL BENCH
          </span>
          <span className="text-[10px] font-mono text-[#6B7280] hidden sm:inline">
            [CLICK HARDWARE UNIT FOR FOSTER/CAUER RC INSPECTOR]
          </span>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-mono uppercase tracking-wider">
          <span className="flex items-center gap-1.5 text-[#FF5C00]">
            <span className="w-2.5 h-[2px] bg-[#FF5C00]" /> ISO HV DRIVE
          </span>
          <span className="flex items-center gap-1.5 text-[#38BDF8]">
            <span className="w-2.5 h-[2px] bg-[#38BDF8]" /> REGEN HARVEST
          </span>
          <span className="flex items-center gap-1.5 text-[#F59E0B]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" /> WARN
          </span>
          <span className="flex items-center gap-1.5 text-[#EF4444]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" /> CRIT
          </span>
        </div>
      </div>

      {/* Main Vector Hardware Stage */}
      <div className="w-full overflow-x-auto">
        <svg viewBox="0 0 1120 460" className="w-full min-w-[780px] h-auto block select-none">
          <defs>
            {/* Brushed anodized aluminum casing */}
            <linearGradient id="metalCase" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B1F27" />
              <stop offset="50%" stopColor="#13161C" />
              <stop offset="100%" stopColor="#0E1015" />
            </linearGradient>

            {/* Steel machined rim */}
            <linearGradient id="machinedSteel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3B4252" />
              <stop offset="50%" stopColor="#1F242D" />
              <stop offset="100%" stopColor="#2D3340" />
            </linearGradient>

            {/* Copper winding metallic sheen */}
            <linearGradient id="copperWinding" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D97736" />
              <stop offset="55%" stopColor="#9A4E1F" />
              <stop offset="100%" stopColor="#6E3412" />
            </linearGradient>

            {/* DC-Link cylindrical capacitor aluminum can */}
            <linearGradient id="capCan" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="35%" stopColor="#475569" />
              <stop offset="70%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>

            {/* Thermal IR radial glow */}
            <radialGradient id="irBloom" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.85" />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            {/* Liquid coolant temperature gradient (Inlet Cool -> Return Warm) */}
            <linearGradient id="coolantLoopGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor={thermal.coolant_delta_t_c > 8 ? '#F59E0B' : '#0EA5E9'} />
              <stop offset="100%" stopColor={thermal.coolant_delta_t_c > 10 ? '#EF4444' : '#F59E0B'} />
            </linearGradient>

            <filter id="hvOrangeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="regenGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle blueprint registration grid */}
          <g stroke="#181C24" strokeWidth="1">
            {[140, 280, 420, 560, 700, 840, 980].map((x) => (
              <line key={x} x1={x} y1="12" x2={x} y2="448" strokeDasharray="2 6" />
            ))}
            {[115, 230, 345].map((y) => (
              <line key={y} x1="16" y1={y} x2="1104" y2={y} strokeDasharray="2 6" />
            ))}
          </g>

          {/* =================================================================
              COOLANT / AIRFLOW MANIFOLD PIPING (Routed behind hardware units)
             ================================================================= */}
          {isLiquid ? (
            <g>
              {/* Pipe Outer Sheath */}
              <path
                d="M 175 292 L 175 392 L 325 392 M 405 392 L 560 392 L 560 292 M 560 392 L 920 392 L 920 292"
                fill="none"
                stroke="#1C222D"
                strokeWidth="10"
                strokeLinejoin="round"
              />
              {/* Live fluid core */}
              <path
                d="M 175 292 L 175 392 L 325 392 M 405 392 L 560 392 L 560 292 M 560 392 L 920 392 L 920 292"
                fill="none"
                stroke={controls.fault_coolant_block ? '#7F1D1D' : 'url(#coolantLoopGrad)'}
                strokeWidth="4"
                strokeLinejoin="round"
                opacity="0.7"
              />
              {/* Moving glycol droplets */}
              <path
                ref={coolPipeRef}
                d="M 175 292 L 175 392 L 325 392 M 405 392 L 560 392 L 560 292 M 560 392 L 920 392 L 920 292"
                fill="none"
                stroke={controls.fault_coolant_block ? '#EF4444' : '#BAE6FD'}
                strokeWidth="2.5"
                strokeDasharray="6 26"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ) : (
            /* Air-Cooled Convective Streamlines for 2W Ather Scooters */
            <g opacity="0.65">
              <path
                ref={airStreamRef}
                d="M 40 375 C 240 365, 360 395, 560 375 C 740 355, 880 390, 1080 372 M 40 398 C 260 388, 390 412, 580 395 C 760 378, 900 410, 1080 392"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.8"
                strokeDasharray="18 26"
              />
            </g>
          )}

          {/* =================================================================
              HV DC BUS CABLES (Battery <-> Inverter, ISO 6469 Orange / Cyan)
             ================================================================= */}
          <g>
            {/* Armored outer conduit */}
            <path d="M 304 148 L 418 148" stroke="#1E222B" strokeWidth="12" strokeLinecap="round" />
            <path d="M 304 198 L 418 198" stroke="#1E222B" strokeWidth="12" strokeLinecap="round" />

            {/* Base HV Jacket */}
            <path
              d="M 304 148 L 418 148"
              stroke={isRegen ? '#0C4A6E' : '#7C2D12'}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 304 198 L 418 198"
              stroke={isRegen ? '#0C4A6E' : '#431407'}
              strokeWidth="6"
              strokeLinecap="round"
            />

            {/* Animated Current Packets */}
            <path
              ref={dcBusPosRef}
              d="M 304 148 L 418 148"
              stroke={flowColor}
              strokeWidth="3.5"
              strokeDasharray="14 34"
              strokeLinecap="round"
              filter={busGlow}
            />
            <path
              ref={dcBusNegRef}
              d="M 304 198 L 418 198"
              stroke={flowColor}
              strokeWidth="2.5"
              strokeDasharray="10 38"
              strokeLinecap="round"
              opacity="0.75"
            />

            {/* Bus Telemetry Tag */}
            <rect x="315" y="102" width="94" height="34" rx="2" fill="#0E1015" stroke="#252A34" />
            <text x="362" y="116" textAnchor="middle" fill={flowColor} fontSize="9.5" fontFamily="IBM Plex Mono" fontWeight="600">
              {isRegen ? '← REGEN DC' : 'HV DC BUS →'}
            </text>
            <text x="362" y="129" textAnchor="middle" fill="#E4E7EC" fontSize="10" fontFamily="IBM Plex Mono">
              {electrical.v_pack_v.toFixed(0)}V • {Math.abs(electrical.i_pack_a).toFixed(0)}A
            </text>

            {/* Polarity Markers */}
            <text x="314" y="143" fill="#FF5C00" fontSize="9" fontFamily="IBM Plex Mono" fontWeight="700">HV+</text>
            <text x="314" y="213" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono" fontWeight="700">HV−</text>
          </g>

          {/* =================================================================
              3-PHASE AC CONDUCTORS (Inverter <-> PMSM Motor: U, V, W)
             ================================================================= */}
          <g>
            {[
              { y: 144, label: 'U', ref: acUref },
              { y: 176, label: 'V', ref: acVref },
              { y: 208, label: 'W', ref: acWref },
            ].map((ph) => (
              <g key={ph.label}>
                <path d={`M 696 ${ph.y} L 806 ${ph.y}`} stroke="#1E222B" strokeWidth="9" />
                <path
                  d={`M 696 ${ph.y} L 806 ${ph.y}`}
                  stroke={isRegen ? '#075985' : '#7C2D12'}
                  strokeWidth="4.5"
                />
                <path
                  ref={ph.ref}
                  d={`M 696 ${ph.y} L 806 ${ph.y}`}
                  stroke={flowColor}
                  strokeWidth="3"
                  strokeDasharray="10 26"
                  strokeLinecap="round"
                  filter={busGlow}
                />
                <circle cx="712" cy={ph.y} r="7" fill="#101217" stroke="#2D3340" strokeWidth="1" />
                <text x="712" y={ph.y + 3} textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontFamily="IBM Plex Mono" fontWeight="600">
                  {ph.label}
                </text>
              </g>
            ))}

            {/* 3-Phase Power Readout */}
            <rect x="706" y="102" width="90" height="32" rx="2" fill="#0E1015" stroke="#252A34" />
            <text x="751" y="115" textAnchor="middle" fill={flowColor} fontSize="9" fontFamily="IBM Plex Mono" fontWeight="600">
              {isRegen ? '← 3Φ GEN' : '3Φ AC →'}
            </text>
            <text x="751" y="128" textAnchor="middle" fill="#E4E7EC" fontSize="10" fontFamily="IBM Plex Mono">
              {Math.abs(electrical.power_kw).toFixed(1)} kW
            </text>
          </g>

          {/* =================================================================
              UNIT 1: HV BATTERY PACK (Chemistry-Accurate Cell Array Cutaway)
             ================================================================= */}
          <g onClick={() => onSelectNode('pack')} className="cursor-pointer">
            {/* Outer Crash Enclosure */}
            <rect
              x="34"
              y="48"
              width="270"
              height="244"
              rx="4"
              fill="url(#metalCase)"
              stroke={selectedNode === 'pack' ? '#E4E7EC' : packCol === '#CBD5E1' ? '#2B303B' : packCol}
              strokeWidth={selectedNode === 'pack' ? '2' : '1.5'}
            />

            {/* Corner Structural Hex Bolts */}
            {[
              [44, 58],
              [294, 58],
              [44, 282],
              [294, 282],
            ].map(([bx, by], idx) => (
              <g key={idx}>
                <circle cx={bx} cy={by} r="3.5" fill="#252B36" stroke="#3F4756" strokeWidth="1" />
                <circle cx={bx} cy={by} r="1.2" fill="#0E1015" />
              </g>
            ))}

            {/* HV Orange Terminal Lugs on Right Wall */}
            <rect x="298" y="138" width="10" height="20" rx="1" fill="#FF5C00" stroke="#431407" />
            <rect x="298" y="188" width="10" height="20" rx="1" fill="#94A3B8" stroke="#1E293B" />

            {/* Header Strip */}
            <text x="56" y="70" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="600" letterSpacing="0.08em">
              HV BATTERY PACK
            </text>
            <text x="284" y="70" textAnchor="end" fill="#6B7280" fontSize="9.5" fontFamily="IBM Plex Mono">
              {preset.chemistry} • {preset.capacity_kwh}kWh
            </text>

            {/* Recessed Cell Bay Cavity */}
            <rect x="52" y="84" width="234" height="122" rx="2" fill="#080A0E" stroke="#1F242E" />

            {/* Thermal IR Overlay inside Pack */}
            <rect
              x="53"
              y="85"
              width="232"
              height="120"
              fill="url(#irBloom)"
              opacity={(packHeat * 0.45).toFixed(2)}
            />

            {/* Dynamic Chemistry Geometry */}
            {preset.chemistry === '21700 Li-ion' ? (
              /* 21700 Cylindrical Cell Honeycomb (Ather 450X / Rizta Z) */
              <g>
                {honeycomb21700.map((cell) => {
                  const isCell47 = cell.idx === 47;
                  const filled = cell.idx / 50 <= electrical.soc_pct / 100;
                  return (
                    <g key={cell.idx}>
                      <circle
                        cx={cell.cx}
                        cy={cell.cy}
                        r="7.2"
                        fill={
                          isCell47 && cellHot
                            ? '#EF4444'
                            : filled
                              ? isRegen
                                ? '#0EA5E9'
                                : '#2B3340'
                              : '#12151C'
                        }
                        stroke={isCell47 && cellHot ? '#FCA5A5' : filled ? '#4B5563' : '#1E232D'}
                        strokeWidth={isCell47 && cellHot ? '1.8' : '1'}
                      />
                      <circle cx={cell.cx} cy={cell.cy} r="2.2" fill="#9CA3AF" opacity="0.6" />
                    </g>
                  );
                })}
                {cellHot && (
                  <circle cx="196" cy="188" r="15" fill="url(#irBloom)" opacity="0.9" />
                )}
              </g>
            ) : preset.chemistry === 'LFP' ? (
              /* Horizontal Prismatic Blade Stack (Tata Nexon.ev LFP) */
              <g>
                {Array.from({ length: 8 }, (_, idx) => {
                  const y = 92 + idx * 13.5;
                  const isFaultBlade = idx === 5 && cellHot;
                  const socWidth = Math.max(4, (216 * electrical.soc_pct) / 100);
                  return (
                    <g key={idx}>
                      <rect
                        x="60"
                        y={y}
                        width="218"
                        height="10.5"
                        rx="1"
                        fill="#131720"
                        stroke={isFaultBlade ? '#EF4444' : '#262C38'}
                        strokeWidth={isFaultBlade ? '1.5' : '1'}
                      />
                      <rect
                        x="61"
                        y={y + 1}
                        width={socWidth}
                        height="8.5"
                        rx="0.5"
                        fill={isFaultBlade ? '#EF4444' : isRegen ? '#0284C7' : '#334155'}
                        opacity={isFaultBlade ? '0.85' : '0.75'}
                      />
                      {/* Copper weld tabs */}
                      <rect x="57" y={y + 2} width="3" height="6" fill="#B45309" />
                      <rect x="278" y={y + 2} width="3" height="6" fill="#B45309" />
                    </g>
                  );
                })}
              </g>
            ) : (
              /* Stacked NMC Pouch Module Banks (Kia Syros EV / Hyundai Ioniq 5) */
              <g>
                {Array.from({ length: 8 }, (_, idx) => {
                  const col = idx % 4;
                  const row = Math.floor(idx / 4);
                  const x = 60 + col * 56;
                  const y = 92 + row * 54;
                  const isFaultMod = idx === 6 && cellHot;
                  const fillH = Math.max(4, (44 * electrical.soc_pct) / 100);
                  return (
                    <g key={idx}>
                      <rect
                        x={x}
                        y={y}
                        width="48"
                        height="46"
                        rx="2"
                        fill="#141821"
                        stroke={isFaultMod ? '#EF4444' : '#2A303D'}
                        strokeWidth={isFaultMod ? '1.6' : '1'}
                      />
                      {/* Live SoC Fill Level inside Module */}
                      <rect
                        x={x + 2}
                        y={y + 44 - fillH}
                        width="44"
                        height={fillH}
                        fill={isFaultMod ? '#EF4444' : isRegen ? '#0EA5E9' : '#334155'}
                        opacity={isFaultMod ? '0.75' : '0.65'}
                      />
                      {/* Copper Interconnect Bar */}
                      <rect x={x + 12} y={y - 2} width="24" height="3" fill="#B45309" />
                      <text x={x + 24} y={y + 26} textAnchor="middle" fill="#9CA3AF" fontSize="8" fontFamily="IBM Plex Mono">
                        {isFaultMod ? 'C#47' : `M0${idx + 1}`}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Cell #47 Imbalance Callout */}
            {cellHot && (
              <g>
                <rect x="172" y="183" width="110" height="19" rx="1" fill="#450A0A" stroke="#EF4444" />
                <text x="227" y="196" textAnchor="middle" fill="#FCA5A5" fontSize="8.5" fontFamily="IBM Plex Mono" fontWeight="600">
                  CELL #47 ΔV {electrical.cell_delta_v_mv}mV
                </text>
              </g>
            )}

            {/* Live Numeric Readout Footer */}
            <text x="54" y="236" fill={packCol} fontSize="24" fontFamily="IBM Plex Mono" fontWeight="700">
              {thermal.t_pack_c.toFixed(1)}°C
            </text>
            <text x="284" y="228" textAnchor="end" fill="#E4E7EC" fontSize="12" fontFamily="IBM Plex Mono" fontWeight="600">
              SoC {electrical.soc_pct.toFixed(1)}%
            </text>
            <text x="284" y="242" textAnchor="end" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono">
              DCIR {electrical.dcir_mohm.toFixed(1)}mΩ • Q {(thermal.q_pack_w / 1000).toFixed(2)}kW
            </text>

            {/* Mini Thermal Margin Bar */}
            <rect x="54" y="256" width="230" height="6" rx="1" fill="#181C24" />
            <rect
              x="54"
              y="256"
              width={Math.min(230, Math.max(8, (thermal.t_pack_c / limits.pack_crit) * 230))}
              height="6"
              rx="1"
              fill={packCol === '#CBD5E1' ? '#475569' : packCol}
            />
            <text x="54" y="274" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              ΔV: {electrical.cell_delta_v_mv.toFixed(1)}mV
            </text>
            <text x="284" y="274" textAnchor="end" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              LIM {limits.pack_crit}°C
            </text>
          </g>

          {/* =================================================================
              UNIT 2: 3-PHASE SiC / IGBT TRACTION INVERTER (Open Power Module)
             ================================================================= */}
          <g onClick={() => onSelectNode('inverter')} className="cursor-pointer">
            {/* Machined Cast Aluminum Frame */}
            <rect
              x="418"
              y="48"
              width="278"
              height="244"
              rx="4"
              fill="url(#metalCase)"
              stroke={selectedNode === 'inverter' ? '#E4E7EC' : invCol === '#CBD5E1' ? '#2B303B' : invCol}
              strokeWidth={selectedNode === 'inverter' ? '2' : '1.5'}
            />

            {/* Header */}
            <text x="434" y="70" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="600" letterSpacing="0.08em">
              3-PHASE {preset.v_nom >= 600 ? 'SiC MOSFET' : 'IGBT'} INVERTER
            </text>
            <text x="682" y="70" textAnchor="end" fill="#6B7280" fontSize="9.5" fontFamily="IBM Plex Mono">
              f_sw {electrical.f_sw_khz}kHz
            </text>

            {/* Open-Lid Cavity */}
            <rect x="434" y="84" width="246" height="122" rx="2" fill="#0A0C10" stroke="#1F242E" />

            {/* Left Inside: Twin Cylindrical DC-Link Film Capacitors */}
            <g>
              <rect x="444" y="96" width="46" height="44" rx="4" fill="url(#capCan)" stroke="#475569" strokeWidth="1" />
              <rect x="444" y="150" width="46" height="44" rx="4" fill="url(#capCan)" stroke="#475569" strokeWidth="1" />
              <text x="467" y="114" textAnchor="middle" fill="#CBD5E1" fontSize="7.5" fontFamily="IBM Plex Mono">DC-CAP</text>
              <text x="467" y="126" textAnchor="middle" fill="#94A3B8" fontSize="7.5" fontFamily="IBM Plex Mono">{preset.dc_link_cap_uf}µF</text>
              {/* Live Voltage Ripple Waveform across Capacitor */}
              <path
                d={`M 448 172 Q 454 ${172 - 11 * rippleAmp} 460 172 T 472 172 T 484 172`}
                fill="none"
                stroke={rippleAmp > 0.6 ? '#F59E0B' : '#38BDF8'}
                strokeWidth="1.6"
              />
              <text x="467" y="188" textAnchor="middle" fill="#94A3B8" fontSize="7.5" fontFamily="IBM Plex Mono">
                {electrical.dc_link_ripple_v.toFixed(1)}Vpp
              </text>
            </g>

            {/* Right Inside: AlN Ceramic Substrate + 6 Semiconductor Dies (3 Half-Bridges) */}
            <g>
              {/* Ceramic DBC plate */}
              <rect x="504" y="94" width="166" height="102" rx="2" fill="#181C24" stroke="#2D3442" />

              {/* Radial IR Thermal Bloom from Silicon Dies */}
              <ellipse
                cx="587"
                cy="145"
                rx="78"
                ry="46"
                fill="url(#irBloom)"
                opacity={(invHeat * 0.85 + (controls.fault_inverter_short ? 0.35 : 0)).toFixed(2)}
              />

              {/* 3 Half-Bridge Phase Legs (U, V, W) */}
              {['U', 'V', 'W'].map((leg, i) => {
                const lx = 516 + i * 52;
                const faultShort = controls.fault_inverter_short && i === 1;
                return (
                  <g key={leg}>
                    {/* Copper DBC traces */}
                    <line x1={lx + 18} y1="98" x2={lx + 18} y2="192" stroke="#9A4E1F" strokeWidth="4" opacity="0.7" />
                    {/* High-Side Die */}
                    <rect
                      x={lx + 4}
                      y="106"
                      width="28"
                      height="28"
                      rx="1.5"
                      fill={faultShort ? '#7F1D1D' : '#1E293B'}
                      stroke={faultShort ? '#EF4444' : invHeat > 0.65 ? '#F59E0B' : '#64748B'}
                      strokeWidth="1.4"
                    />
                    {/* Silicon bond wires */}
                    <line x1={lx + 10} y1="112" x2={lx + 26} y2="112" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.7" />
                    <line x1={lx + 10} y1="120" x2={lx + 26} y2="120" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.7" />
                    <line x1={lx + 10} y1="128" x2={lx + 26} y2="128" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.7" />

                    {/* Low-Side Die */}
                    <rect
                      x={lx + 4}
                      y="154"
                      width="28"
                      height="28"
                      rx="1.5"
                      fill={faultShort ? '#7F1D1D' : '#1E293B'}
                      stroke={faultShort ? '#EF4444' : invHeat > 0.65 ? '#F59E0B' : '#64748B'}
                      strokeWidth="1.4"
                    />
                    <line x1={lx + 10} y1="162" x2={lx + 26} y2="162" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.7" />
                    <line x1={lx + 10} y1="170" x2={lx + 26} y2="170" stroke="#CBD5E1" strokeWidth="0.8" opacity="0.7" />

                    <text x={lx + 18} y="148" textAnchor="middle" fill="#E4E7EC" fontSize="8" fontFamily="IBM Plex Mono" fontWeight="700">
                      LEG {leg}
                    </text>
                  </g>
                );
              })}

              {controls.fault_inverter_short && (
                <g>
                  <rect x="526" y="135" width="122" height="20" rx="1" fill="#450A0A" stroke="#EF4444" />
                  <text x="587" y="148" textAnchor="middle" fill="#FCA5A5" fontSize="8.5" fontFamily="IBM Plex Mono" fontWeight="700">
                    P0A78 GATE SHORT
                  </text>
                </g>
              )}
            </g>

            {/* Numeric Footer */}
            <text x="434" y="236" fill={invCol} fontSize="24" fontFamily="IBM Plex Mono" fontWeight="700">
              {thermal.t_inv_c.toFixed(1)}°C
            </text>
            <text x="680" y="228" textAnchor="end" fill={ml_agent.derate_pct > 0 ? '#F59E0B' : '#E4E7EC'} fontSize="11.5" fontFamily="IBM Plex Mono" fontWeight="600">
              DERATE {ml_agent.derate_pct.toFixed(0)}%
            </text>
            <text x="680" y="242" textAnchor="end" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono">
              LOSS {(thermal.q_inv_w / 1000).toFixed(2)}kW • T_junc
            </text>

            {/* Thermal Margin Bar */}
            <rect x="434" y="256" width="246" height="6" rx="1" fill="#181C24" />
            <rect
              x="434"
              y="256"
              width={Math.min(246, Math.max(8, (thermal.t_inv_c / limits.inv_crit) * 246))}
              height="6"
              rx="1"
              fill={invCol === '#CBD5E1' ? '#475569' : invCol}
            />
            <text x="434" y="274" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              RIPPLE: {electrical.dc_link_ripple_v.toFixed(2)}V
            </text>
            <text x="680" y="274" textAnchor="end" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              LIM {limits.inv_crit}°C
            </text>
          </g>

          {/* =================================================================
              UNIT 3: PMSM TRACTION MOTOR (Axial Cutaway + Live Spinning Rotor)
             ================================================================= */}
          <g onClick={() => onSelectNode('motor')} className="cursor-pointer">
            {/* Rectangular Instrument Frame holding Motor Cutaway */}
            <rect
              x="806"
              y="48"
              width="280"
              height="244"
              rx="4"
              fill="url(#metalCase)"
              stroke={selectedNode === 'motor' ? '#E4E7EC' : motorCol === '#CBD5E1' ? '#2B303B' : motorCol}
              strokeWidth={selectedNode === 'motor' ? '2' : '1.5'}
            />

            <text x="822" y="70" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="600" letterSpacing="0.08em">
              PMSM TRACTION MOTOR
            </text>
            <text x="1072" y="70" textAnchor="end" fill={motor.field_weakening ? '#F59E0B' : '#6B7280'} fontSize="9.5" fontFamily="IBM Plex Mono">
              {motor.field_weakening ? 'FIELD WEAKEN' : 'MTPA SYNC'}
            </text>

            {/* Motor Axial Cross-Section Centered at (920, 176) */}
            <g>
              {/* Thermal Stator Halo */}
              <circle cx="920" cy="176" r="88" fill="url(#irBloom)" opacity={(motorHeat * 0.65).toFixed(2)} />

              {/* Outer Ribbed Cast-Aluminum Stator Housing (24 radial cooling fins) */}
              {Array.from({ length: 24 }, (_, idx) => (
                <rect
                  key={idx}
                  x="917"
                  y="94"
                  width="6"
                  height="12"
                  rx="1"
                  fill="#2C3340"
                  transform={`rotate(${idx * 15} 920 176)`}
                />
              ))}
              <circle cx="920" cy="176" r="76" fill="url(#machinedSteel)" stroke="#3F4756" strokeWidth="1.5" />
              {/* Inner Stator Laminations Ring */}
              <circle cx="920" cy="176" r="66" fill="#0C0F14" stroke="#262C38" strokeWidth="1" />

              {/* 12 Copper Stator Windings / Teeth */}
              {statorCoils.map((deg, idx) => (
                <g key={deg} transform={`rotate(${deg} 920 176)`}>
                  <rect
                    x="912"
                    y="112"
                    width="16"
                    height="15"
                    rx="2"
                    fill="url(#copperWinding)"
                    stroke={motorHeat > 0.7 ? '#F59E0B' : '#431407'}
                    strokeWidth="0.9"
                  />
                  {/* Live electromagnetic energization glint */}
                  <rect
                    x="915"
                    y="125"
                    width="10"
                    height="3"
                    fill={flowColor}
                    opacity={Math.abs(electrical.power_kw) > 0.2 ? (idx % 3 === frame.tick % 3 ? '0.95' : '0.25') : '0.08'}
                  />
                </g>
              ))}

              {/* Air Gap Ring */}
              <circle cx="920" cy="176" r="44" fill="#07080B" stroke="#1E242E" strokeWidth="1" />

              {/* LIVE SPINNING PERMANENT-MAGNET ROTOR (60fps ref-driven) */}
              <g ref={rotorRef} transform="rotate(0 920 176)">
                {/* Laminated Silicon-Steel Rotor Core */}
                <circle cx="920" cy="176" r="40" fill="#1F2530" stroke="#475569" strokeWidth="1.5" />
                {/* 6 V-Shaped Interior Permanent Magnets (N / S alternating) */}
                {[0, 60, 120, 180, 240, 300].map((deg, idx) => (
                  <g key={deg} transform={`rotate(${deg} 920 176)`}>
                    <rect
                      x="911"
                      y="141"
                      width="18"
                      height="6"
                      rx="1"
                      fill={idx % 2 === 0 ? '#FF5C00' : '#38BDF8'}
                      opacity="0.82"
                    />
                    <line x1="920" y1="150" x2="920" y2="162" stroke="#334155" strokeWidth="1.2" />
                  </g>
                ))}
                {/* Splined Output Drive Shaft + Keyway */}
                <circle cx="920" cy="176" r="14" fill="#334155" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="917" y="162" width="6" height="7" fill="#090A0D" />
                <circle cx="920" cy="176" r="5" fill="#090A0D" stroke="#64748B" strokeWidth="1" />
              </g>

              {/* Curving Torque / Regen Vector Arc */}
              {Math.abs(motor.torque_nm) > 1 && (
                <path
                  d={isRegen ? 'M 862 118 A 82 82 0 0 0 842 182' : 'M 842 170 A 82 82 0 0 1 866 112'}
                  fill="none"
                  stroke={flowColor}
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  filter={busGlow}
                />
              )}
            </g>

            {/* Right-Side Compact Readouts inside Motor Card */}
            <text x="1072" y="114" textAnchor="end" fill={motorCol} fontSize="22" fontFamily="IBM Plex Mono" fontWeight="700">
              {thermal.t_motor_c.toFixed(0)}°C
            </text>
            <text x="1072" y="130" textAnchor="end" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              STATOR TEMP
            </text>

            <text x="1072" y="162" textAnchor="end" fill="#E4E7EC" fontSize="15" fontFamily="IBM Plex Mono" fontWeight="700">
              {motor.rpm}
            </text>
            <text x="1072" y="174" textAnchor="end" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              RPM
            </text>

            <text x="1072" y="204" textAnchor="end" fill={flowColor} fontSize="15" fontFamily="IBM Plex Mono" fontWeight="700">
              {motor.torque_nm > 0 ? '+' : ''}{motor.torque_nm.toFixed(0)} Nm
            </text>
            <text x="1072" y="216" textAnchor="end" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              {isRegen ? 'REGEN BRK' : 'SHAFT TRQ'}
            </text>

            <text x="1072" y="242" textAnchor="end" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono">
              I_rms {motor.i_rms_a.toFixed(0)}A
            </text>
            <text x="1072" y="256" textAnchor="end" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono">
              EMF {motor.back_emf_v.toFixed(0)}V
            </text>
            <text x="1072" y="274" textAnchor="end" fill="#6B7280" fontSize="8.5" fontFamily="IBM Plex Mono">
              LIM {limits.motor_crit}°C
            </text>
          </g>

          {/* =================================================================
              UNIT 4: ADAPTIVE THERMAL LOOP (Centrifugal Impeller OR Air Duct)
             ================================================================= */}
          <g onClick={() => onSelectNode('cooling')} className="cursor-pointer">
            <rect
              x="275"
              y="338"
              width="570"
              height="104"
              rx="4"
              fill="url(#metalCase)"
              stroke={
                controls.fault_coolant_block
                  ? '#EF4444'
                  : selectedNode === 'cooling'
                    ? '#E4E7EC'
                    : '#2B303B'
              }
              strokeWidth={selectedNode === 'cooling' || controls.fault_coolant_block ? '2' : '1.5'}
            />

            {isLiquid ? (
              <g>
                {/* Spinning Centrifugal Glycol Impeller Pump at (365, 392) */}
                <circle
                  cx="365"
                  cy="392"
                  r="34"
                  fill="#0B0D12"
                  stroke={controls.fault_coolant_block ? '#EF4444' : '#38BDF8'}
                  strokeWidth="1.8"
                />
                <g ref={impellerRef} transform="rotate(0 365 392)">
                  {[0, 60, 120, 180, 240, 300].map((deg) => (
                    <path
                      key={deg}
                      d="M 365 392 Q 373 376 388 370"
                      fill="none"
                      stroke={controls.fault_coolant_block ? '#EF4444' : '#7DD3FC'}
                      strokeWidth="3"
                      strokeLinecap="round"
                      transform={`rotate(${deg} 365 392)`}
                    />
                  ))}
                  <circle cx="365" cy="392" r="7" fill="#334155" stroke="#94A3B8" strokeWidth="1" />
                </g>

                {controls.fault_coolant_block && (
                  <g>
                    <rect x="331" y="383" width="68" height="18" rx="1" fill="#450A0A" stroke="#EF4444" />
                    <text x="365" y="395" textAnchor="middle" fill="#FCA5A5" fontSize="8.5" fontFamily="IBM Plex Mono" fontWeight="700">
                      STALLED
                    </text>
                  </g>
                )}

                {/* Finned Aluminum Radiator Core */}
                <g>
                  <rect x="424" y="358" width="166" height="66" rx="2" fill="#0B0E14" stroke="#2D3442" />
                  {Array.from({ length: 14 }, (_, i) => (
                    <line
                      key={i}
                      x1={434 + i * 11.2}
                      y1="361"
                      x2={434 + i * 11.2}
                      y2="421"
                      stroke={i < 5 ? '#38BDF8' : i < 10 ? '#64748B' : '#F59E0B'}
                      strokeWidth="2"
                      opacity="0.45"
                    />
                  ))}
                  {/* Cross tubes */}
                  {[372, 391, 410].map((ry) => (
                    <line key={ry} x1="426" y1={ry} x2="588" y2={ry} stroke="#334155" strokeWidth="2.5" />
                  ))}
                  <rect x="434" y="381" width="146" height="18" rx="1" fill="#0B0E14" fillOpacity="0.92" stroke="#2D3442" strokeWidth="0.8" />
                  <text x="507" y="394" textAnchor="middle" fill="#E4E7EC" fontSize="9.5" fontFamily="IBM Plex Mono" fontWeight="600">
                    RADIATOR CORE • 50:50 GLYCOL
                  </text>
                </g>

                {/* Cooling Readouts */}
                <text x="614" y="366" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono" fontWeight="600">
                  LIQUID THERMAL LOOP
                </text>
                <text x="614" y="392" fill={thermal.coolant_delta_t_c > 9 ? '#F59E0B' : '#38BDF8'} fontSize="20" fontFamily="IBM Plex Mono" fontWeight="700">
                  ΔT {thermal.coolant_delta_t_c.toFixed(1)}°C
                </text>
                <text x="614" y="410" fill="#CBD5E1" fontSize="10" fontFamily="IBM Plex Mono">
                  {thermal.flow_lpm.toFixed(1)} L/min • Aux {thermal.aux_cooling_w.toFixed(0)}W
                </text>
                <text x="614" y="426" fill="#6B7280" fontSize="9" fontFamily="IBM Plex Mono">
                  IN {thermal.t_coolant_in_c.toFixed(1)}°C → OUT {thermal.t_coolant_out_c.toFixed(1)}°C
                </text>
              </g>
            ) : (
              /* Air-Cooled Finned Casing (Ather 450X / Rizta Z) */
              <g>
                <g>
                  <rect x="302" y="358" width="278" height="66" rx="2" fill="#0B0E14" stroke="#2D3442" />
                  {Array.from({ length: 18 }, (_, i) => (
                    <rect
                      key={i}
                      x={314 + i * 14.5}
                      y="364"
                      width="5"
                      height="54"
                      rx="1"
                      fill="#2B3240"
                    />
                  ))}
                  <text x="441" y="395" textAnchor="middle" fill="#E4E7EC" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="600">
                    FINNED ALUMINUM AIR-COOLED CHASSIS
                  </text>
                </g>
                <text x="606" y="366" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono" fontWeight="600">
                  2W FORCED / RAM AIR COOLING
                </text>
                <text x="606" y="392" fill="#38BDF8" fontSize="20" fontFamily="IBM Plex Mono" fontWeight="700">
                  ΔT {thermal.coolant_delta_t_c.toFixed(1)}°C
                </text>
                <text x="606" y="410" fill="#CBD5E1" fontSize="10" fontFamily="IBM Plex Mono">
                  AIRFLOW {controls.coolant_flow_pct}% • AMB {controls.ambient_c}°C
                </text>
                <text x="606" y="426" fill="#6B7280" fontSize="9" fontFamily="IBM Plex Mono">
                  NO LIQUID PUMP • IP67 DIE-CAST ENCLOSURE
                </text>
              </g>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Precision Tektronix-Style SVG Oscilloscope
// ---------------------------------------------------------------------------
function BenchOscilloscope({ title, unit, history, series, yMin, yMax, threshold }) {
  const W = 520;
  const H = 152;
  const padL = 36;
  const padR = 10;
  const padT = 10;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (idx, len) => padL + (len <= 1 ? plotW : (idx / (len - 1)) * plotW);
  const toY = (val) => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    return padT + plotH - ((clamped - yMin) / (yMax - yMin)) * plotH;
  };

  return (
    <div className="bg-[#101217] border border-[#22262E] rounded-[3px] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#CBD5E1] font-semibold">
          {title}
        </span>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5 text-[#94A3B8]">
              <span className="w-2.5 h-[2px]" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto bg-[#090B0E] border border-[#1B1F27] rounded-[2px]">
        {/* Calibrated Graticule */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + f * plotH;
          const val = yMax - f * (yMax - yMin);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#171B22" strokeWidth="1" />
              <text x={padL - 4} y={y + 3} textAnchor="end" fill="#525B6B" fontSize="8.5" fontFamily="IBM Plex Mono">
                {val.toFixed(yMax <= 2 ? 2 : 0)}
              </text>
            </g>
          );
        })}

        {/* Trip Threshold Reference Line */}
        {threshold !== undefined && (
          <g>
            <line
              x1={padL}
              y1={toY(threshold)}
              x2={W - padR}
              y2={toY(threshold)}
              stroke="#EF4444"
              strokeWidth="1"
              strokeDasharray="4 4"
              opacity="0.8"
            />
            <text
              x={W - padR - 4}
              y={toY(threshold) - 3}
              textAnchor="end"
              fill="#EF4444"
              fontSize="8"
              fontFamily="IBM Plex Mono"
            >
              TRIP {threshold}
              {unit}
            </text>
          </g>
        )}

        {/* Live Traces */}
        {series.map((s) => {
          if (history.length < 2) return null;
          const d = history
            .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(idx, history.length).toFixed(1)} ${toY(s.get(pt)).toFixed(1)}`)
            .join(' ');
          return <path key={s.key} d={d} fill="none" stroke={s.color} strokeWidth="1.8" />;
        })}

        <text x={W - padR} y={H - 5} textAnchor="end" fill="#525B6B" fontSize="8" fontFamily="IBM Plex Mono">
          30s ROLLING WINDOW • 10 Hz ({unit})
        </text>
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Custom EV Spec Builder Modal (v4/v5/v6)
// ---------------------------------------------------------------------------
function CustomEvModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    name: 'Custom EV Prototype',
    chemistry: 'NMC',
    cooling_type: 'liquid',
    capacity_kwh: 50,
    v_nom: 400,
    peak_power_kw: 120,
    peak_torque_nm: 280,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const id = `custom_${Date.now().toString().slice(-4)}`;
    const vNom = Number(form.v_nom);
    const cap = Number(form.capacity_kwh);
    const pwr = Number(form.peak_power_kw);
    const isAir = form.cooling_type === 'air';

    const customPreset = {
      id,
      name: `${form.name} (${cap} kWh)`,
      category: 'User-Defined Architecture',
      chemistry: form.chemistry,
      cooling_type: form.cooling_type,
      capacity_kwh: cap,
      v_nom: vNom,
      v_max: +(vNom * 1.14).toFixed(1),
      v_min: +(vNom * 0.82).toFixed(1),
      peak_power_kw: pwr,
      peak_torque_nm: Number(form.peak_torque_nm),
      max_rpm: isAir ? 7000 : 13000,
      base_dcir_ohm: isAir ? 0.032 : 0.068,
      dc_link_cap_uf: vNom > 500 ? 720 : 950,
      inv_r_on_ohm: vNom > 500 ? 0.003 : 0.004,
      inv_e_sw_mj: vNom > 500 ? 1.4 : 2.2,
      motor_r_stator_ohm: isAir ? 0.013 : 0.017,
      r_th_pack: isAir ? 0.13 : 0.026,
      c_th_pack: Math.max(3000, cap * 520),
      r_th_inv: isAir ? 0.1 : 0.021,
      c_th_inv: isAir ? 240 : 680,
      r_th_motor: isAir ? 0.09 : 0.023,
      c_th_motor: isAir ? 1200 : 4400,
      nom_flow_lpm: isAir ? 0 : 12.0,
      limits: {
        pack_warn: form.chemistry === 'LFP' ? 48 : 46,
        pack_crit: form.chemistry === 'LFP' ? 58 : 55,
        inv_warn: vNom > 500 ? 100 : 90,
        inv_crit: vNom > 500 ? 130 : 115,
        motor_warn: isAir ? 100 : 115,
        motor_crit: isAir ? 125 : 145,
      },
    };
    onSave(customPreset);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#101217] border border-[#2B303B] rounded-[3px] p-5">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#22262E]">
          <div>
            <h3 className="text-sm font-mono uppercase tracking-wider text-white font-semibold">
              Custom EV Architecture Builder
            </h3>
            <p className="text-[11px] text-[#94A3B8] mt-0.5">
              Auto-computes Foster/Cauer R_th, C_th, DCIR &amp; thermal limits
            </p>
          </div>
          <button onClick={onClose} className="text-[#94A3B8] hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs font-mono">
          <div>
            <label className="block text-[#94A3B8] mb-1 uppercase text-[10px]">Vehicle Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-[#090A0D] border border-[#2B303B] rounded-[2px] px-2.5 py-2 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#94A3B8] mb-1 uppercase text-[10px]">Chemistry</label>
              <select
                value={form.chemistry}
                onChange={(e) => setForm({ ...form, chemistry: e.target.value })}
                className="w-full bg-[#090A0D] border border-[#2B303B] rounded-[2px] px-2 py-2 text-white"
              >
                <option value="NMC">NMC (Pouch)</option>
                <option value="LFP">LFP (Prismatic Blade)</option>
                <option value="21700 Li-ion">21700 Li-ion (Cylindrical)</option>
              </select>
            </div>
            <div>
              <label className="block text-[#94A3B8] mb-1 uppercase text-[10px]">Cooling Architecture</label>
              <select
                value={form.cooling_type}
                onChange={(e) => setForm({ ...form, cooling_type: e.target.value })}
                className="w-full bg-[#090A0D] border border-[#2B303B] rounded-[2px] px-2 py-2 text-white"
              >
                <option value="liquid">Liquid Glycol Loop</option>
                <option value="air">Air-Cooled (2W/Micro)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#94A3B8] mb-1 uppercase text-[10px]">Pack Capacity (kWh)</label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="200"
                value={form.capacity_kwh}
                onChange={(e) => setForm({ ...form, capacity_kwh: e.target.value })}
                className="w-full bg-[#090A0D] border border-[#2B303B] rounded-[2px] px-2.5 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-[#94A3B8] mb-1 uppercase text-[10px]">Nominal Bus (V)</label>
              <input
                type="number"
                min="48"
                max="900"
                value={form.v_nom}
                onChange={(e) => setForm({ ...form, v_nom: e.target.value })}
                className="w-full bg-[#090A0D] border border-[#2B303B] rounded-[2px] px-2.5 py-2 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#94A3B8] mb-1 uppercase text-[10px]">Peak Power (kW)</label>
              <input
                type="number"
                min="2"
                max="600"
                value={form.peak_power_kw}
                onChange={(e) => setForm({ ...form, peak_power_kw: e.target.value })}
                className="w-full bg-[#090A0D] border border-[#2B303B] rounded-[2px] px-2.5 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-[#94A3B8] mb-1 uppercase text-[10px]">Peak Torque (Nm)</label>
              <input
                type="number"
                min="10"
                max="1000"
                value={form.peak_torque_nm}
                onChange={(e) => setForm({ ...form, peak_torque_nm: e.target.value })}
                className="w-full bg-[#090A0D] border border-[#2B303B] rounded-[2px] px-2.5 py-2 text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#22262E]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-[#2B303B] text-[#94A3B8] hover:text-white rounded-[2px]"
            >
              CANCEL
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#FF5C00] hover:bg-[#EA580C] text-black font-bold rounded-[2px]"
            >
              DEPLOY TO TWIN
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Main VoltTwin v6.0 Engineering Bench Application
// ---------------------------------------------------------------------------
export default function App() {
  const [presets, setPresets] = useState(INITIAL_PRESETS);
  const [controls, setControls] = useState(DEFAULT_CONTROLS);
  const [wsConnected, setWsConnected] = useState(false);
  const [paused, setPaused] = useState(false);
  const [selectedNode, setSelectedNode] = useState('inverter');
  const [showLabDrawer, setShowLabDrawer] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showFreeDrive, setShowFreeDrive] = useState(true);
  const [demoStep, setDemoStep] = useState(0); // 0 = off, 1..4 active chapters
  const [demoProgress, setDemoProgress] = useState(0);

  const localSimRef = useRef(createLocalSimState(DEFAULT_CONTROLS.ambient_c));
  const wsRef = useRef(null);
  const controlsRef = useRef(controls);
  const presetsRef = useRef(presets);
  const pausedRef = useRef(paused);
  const demoStepRef = useRef(demoStep);
  const lastFreeDriveRef = useRef({ throttle_pct: 0, regen_pct: 0 });

  const [frame, setFrame] = useState(() =>
    stepLocalPhysics(createLocalSimState(34), INITIAL_PRESETS.syros_ev_42, DEFAULT_CONTROLS, 0.1)
  );
  const [history, setHistory] = useState([]);

  useEffect(() => {
    controlsRef.current = controls;
  }, [controls]);

  useEffect(() => {
    presetsRef.current = presets;
  }, [presets]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    demoStepRef.current = demoStep;
  }, [demoStep]);

  // Stable helper to push control updates to FastAPI WS + local state
  const updateControls = useCallback((patch) => {
    setControls((prev) => {
      const next = { ...prev, ...patch };
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'control', payload: patch }));
      }
      return next;
    });
  }, []);

  // Conflict-free bridge for FreeDriveViewport pedals (never fights manual sliders or 60s Demo)
  const handleFreeDriveControl = useCallback(
    (patch) => {
      if (demoStepRef.current > 0) return;
      const last = lastFreeDriveRef.current;
      if (patch.throttle_pct === last.throttle_pct && patch.regen_pct === last.regen_pct) {
        return;
      }
      lastFreeDriveRef.current = {
        throttle_pct: patch.throttle_pct,
        regen_pct: patch.regen_pct,
      };
      updateControls(patch);
    },
    [updateControls]
  );

  const selectPreset = (presetId) => {
    setControls((prev) => ({
      ...prev,
      preset_id: presetId,
      fault_inverter_short: false,
      fault_cell_imbalance: false,
      fault_coolant_block: false,
      regen_pct: 0,
    }));
    localSimRef.current = createLocalSimState(controlsRef.current.ambient_c);
    setHistory([]);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'preset', preset_id: presetId }));
    }
  };

  const addCustomPreset = (customPreset) => {
    setPresets((prev) => ({ ...prev, [customPreset.id]: customPreset }));
    setControls((prev) => ({
      ...prev,
      preset_id: customPreset.id,
      fault_inverter_short: false,
      fault_cell_imbalance: false,
      fault_coolant_block: false,
      regen_pct: 0,
    }));
    localSimRef.current = createLocalSimState(controlsRef.current.ambient_c);
    setHistory([]);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'custom_preset', preset: customPreset }));
    }
  };

  const handleReset = () => {
    const resetCtrl = {
      ...DEFAULT_CONTROLS,
      preset_id: controlsRef.current.preset_id,
    };
    setControls(resetCtrl);
    setDemoStep(0);
    setDemoProgress(0);
    lastFreeDriveRef.current = { throttle_pct: 0, regen_pct: 0 };
    localSimRef.current = createLocalSimState(resetCtrl.ambient_c);
    setHistory([]);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'control', payload: resetCtrl }));
      wsRef.current.send(JSON.stringify({ type: 'reset' }));
    }
  };

  // WebSocket Connection to FastAPI IsolationForest Backend (with auto-reconnect)
  useEffect(() => {
    let reconnectTimer = null;
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      try {
        const ws = new WebSocket('ws://127.0.0.1:8000/ws/telemetry');
        wsRef.current = ws;

        ws.onopen = () => {
          if (unmounted) return;
          setWsConnected(true);
          ws.send(JSON.stringify({ type: 'preset', preset_id: controlsRef.current.preset_id }));
          ws.send(JSON.stringify({ type: 'control', payload: controlsRef.current }));
        };

        ws.onmessage = (evt) => {
          if (pausedRef.current) return;
          const incoming = JSON.parse(evt.data);
          setFrame(incoming);
          setHistory((prev) => {
            const next = [...prev, incoming];
            return next.length > 300 ? next.slice(next.length - 300) : next;
          });
        };

        ws.onclose = () => {
          if (unmounted) return;
          setWsConnected(false);
          reconnectTimer = setTimeout(connect, 2500);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        setWsConnected(false);
        reconnectTimer = setTimeout(connect, 2500);
      }
    };

    connect();
    return () => {
      unmounted = true;
      clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // Offline Local 10 Hz SIL Fallback Loop (only ticks if WebSocket is offline)
  useEffect(() => {
    if (wsConnected) return;
    const timer = setInterval(() => {
      if (pausedRef.current) return;
      const activePreset = presetsRef.current[controlsRef.current.preset_id] || INITIAL_PRESETS.syros_ev_42;
      const nextFrame = stepLocalPhysics(localSimRef.current, activePreset, controlsRef.current, 0.1);
      setFrame(nextFrame);
      setHistory((prev) => {
        const next = [...prev, nextFrame];
        return next.length > 300 ? next.slice(next.length - 300) : next;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [wsConnected]);

  // 60-Second Automated Judge Demo Choreography
  useEffect(() => {
    if (demoStep === 0) return;
    const startTs = Date.now();
    const totalMs = 60000;

    const runStage = (sec) => {
      if (sec < 12) {
        setDemoStep(1);
        updateControls({
          throttle_pct: 68,
          regen_pct: 0,
          fault_inverter_short: false,
          fault_coolant_block: false,
          fault_cell_imbalance: false,
          agent_enabled: true,
        });
      } else if (sec < 24) {
        setDemoStep(2);
        updateControls({ throttle_pct: 0, regen_pct: 82 });
      } else if (sec < 40) {
        setDemoStep(3);
        updateControls({
          throttle_pct: 84,
          regen_pct: 0,
          fault_inverter_short: true,
          fault_coolant_block: true,
          agent_enabled: false,
        });
      } else if (sec < 60) {
        setDemoStep(4);
        updateControls({ agent_enabled: true });
      } else {
        setDemoStep(0);
        setDemoProgress(0);
      }
    };

    runStage(0);
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTs;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setDemoProgress(pct);
      runStage(elapsed / 1000);
      if (elapsed >= totalMs) clearInterval(interval);
    }, 500);

    return () => clearInterval(interval);
  }, [demoStep > 0, updateControls]);

  const activePreset = presets[controls.preset_id] || INITIAL_PRESETS.syros_ev_42;
  const { electrical, motor, thermal, ml_agent } = frame;
  const anomalyTriggered = ml_agent.anomaly_score >= ml_agent.threshold;

  // Export JSON Maintenance Work Order
  const exportWorkOrder = () => {
    const workOrder = {
      work_order_id: `VT-WO-${Date.now().toString().slice(-6)}`,
      generated_at: new Date().toISOString(),
      platform: 'VoltTwin v6.0 EV Powertrain Digital Twin',
      telemetry_engine: wsConnected ? 'Python FastAPI + Scikit-Learn IsolationForest' : 'Local Offline SIL Engine',
      vehicle_profile: {
        id: activePreset.id,
        name: activePreset.name,
        chemistry: activePreset.chemistry,
        cooling_type: activePreset.cooling_type,
        nominal_voltage_v: activePreset.v_nom,
      },
      ml_assessment: ml_agent,
      live_snapshot: { electrical, motor, thermal },
      recommended_service:
        ml_agent.active_dtcs.length > 0
          ? ml_agent.active_dtcs.map((d) => `${d.code} (${d.subsystem}): ${d.action}`)
          : ['All nodes nominal. No unscheduled maintenance required.'],
    };

    const blob = new Blob([JSON.stringify(workOrder, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workOrder.work_order_id}_${activePreset.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // RC Inspector Data for Clicked Node
  const rcInspector = useMemo(() => {
    if (selectedNode === 'pack') {
      return {
        title: 'HV BATTERY PACK — FOSTER/CAUER NODE',
        rth: `${activePreset.r_th_pack} K/W`,
        cth: `${activePreset.c_th_pack.toLocaleString()} J/K`,
        tau: `${(activePreset.r_th_pack * activePreset.c_th_pack).toFixed(0)} s`,
        qgen: `${thermal.q_pack_w.toFixed(0)} W`,
        temp: thermal.t_pack_c,
        warn: thermal.limits.pack_warn,
        crit: thermal.limits.pack_crit,
        max: thermal.limits.pack_crit + 15,
      };
    }
    if (selectedNode === 'motor') {
      return {
        title: 'PMSM STATOR — FOSTER/CAUER NODE',
        rth: `${activePreset.r_th_motor} K/W`,
        cth: `${activePreset.c_th_motor.toLocaleString()} J/K`,
        tau: `${(activePreset.r_th_motor * activePreset.c_th_motor).toFixed(0)} s`,
        qgen: `${thermal.q_motor_w.toFixed(0)} W`,
        temp: thermal.t_motor_c,
        warn: thermal.limits.motor_warn,
        crit: thermal.limits.motor_crit,
        max: thermal.limits.motor_crit + 20,
      };
    }
    if (selectedNode === 'cooling') {
      return {
        title: activePreset.cooling_type === 'liquid' ? 'GLYCOL COOLING LOOP — ENERGY BALANCE' : '2W AIR-COOLED CONVECTIVE ENCLOSURE',
        rth: activePreset.cooling_type === 'liquid' ? '50:50 H2O/Glycol' : 'Forced Air Duct',
        cth: activePreset.cooling_type === 'liquid' ? 'c_p = 3400 J/kg·K' : 'Ambient Sink',
        tau: `Flow ${thermal.flow_lpm.toFixed(1)} L/m`,
        qgen: `Aux ${thermal.aux_cooling_w.toFixed(0)} W`,
        temp: thermal.coolant_delta_t_c,
        warn: 9,
        crit: 14,
        max: 22,
      };
    }
    return {
      title: '3-PHASE INVERTER JUNCTION — FOSTER/CAUER NODE',
      rth: `${activePreset.r_th_inv} K/W`,
      cth: `${activePreset.c_th_inv.toLocaleString()} J/K`,
      tau: `${(activePreset.r_th_inv * activePreset.c_th_inv).toFixed(1)} s`,
      qgen: `${thermal.q_inv_w.toFixed(0)} W`,
      temp: thermal.t_inv_c,
      warn: thermal.limits.inv_warn,
      crit: thermal.limits.inv_crit,
      max: thermal.limits.inv_crit + 20,
    };
  }, [selectedNode, activePreset, thermal]);

  const demoLabels = {
    1: 'CH 1/4: Nominal High-Load Highway Pull (ISO HV Orange Flow)',
    2: 'CH 2/4: Heavy Regenerative Braking Harvest (Reverse Ice-Cyan Energy)',
    3: 'CH 3/4: Dual Fault Injected (Agent BYPASSED) — IsolationForest Spikes',
    4: 'CH 4/4: Autonomous Agent ENGAGED — Torque Derate + 120% Cooling Recovery',
  };

  return (
    <div className="min-h-screen bg-[#090A0D] bench-grid text-[#E4E7EC] flex flex-col">
      {/* =================================================================
          TOP INSTRUMENTATION HEADER (Matte Carbon + Anodized Controls)
         ================================================================= */}
      <header className="sticky top-0 z-30 bg-[#0B0D11]/95 backdrop-blur border-b border-[#22262E] px-4 py-2.5">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand & Engine Status */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[2px] bg-[#14171F] border border-[#2C3240] flex items-center justify-center">
              <Zap className="w-4 h-4 text-[#FF5C00]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">VOLTTWIN</h1>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#161A22] border border-[#2A303C] text-[#94A3B8] rounded-[2px]">
                  v6.0 BENCH
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-[2px] border ${
                    wsConnected
                      ? 'bg-[#052E16]/70 border-[#166534] text-[#4ADE80]'
                      : 'bg-[#1C1917] border-[#78350F] text-[#FBBF24]'
                  }`}
                >
                  {wsConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  {wsConnected ? 'PYTHON ML LIVE (IsolationForest)' : 'LOCAL SIL ENGINE (OFFLINE SAFE)'}
                </span>
              </div>
              <p className="text-[10px] font-mono text-[#6B7280] uppercase tracking-wider">
                ANSI/ISA-101 HMI • FOSTER/CAUER 10 Hz DIGITAL TWIN • ISO 6469 HV TELEMETRY
              </p>
            </div>
          </div>

          {/* Right Controls: EV Garage Switcher + Custom EV + Free-Drive + Judge Demo + Playback */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={controls.preset_id}
              onChange={(e) => selectPreset(e.target.value)}
              className="bg-[#12151C] border border-[#2B303B] text-xs font-mono text-white px-2.5 py-1.5 rounded-[2px] focus:outline-none focus:border-[#FF5C00]"
            >
              {Object.values(presets).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.cooling_type.toUpperCase()}
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowCustomModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#14171F] hover:bg-[#1C212C] border border-[#2B303B] text-[11px] font-mono text-[#CBD5E1] rounded-[2px]"
            >
              <Plus className="w-3.5 h-3.5 text-[#FF5C00]" /> CUSTOM EV
            </button>

            <button
              onClick={() => {
                lastFreeDriveRef.current = { throttle_pct: 0, regen_pct: 0 };
                setShowFreeDrive((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-semibold rounded-[2px] border transition-colors ${
                showFreeDrive
                  ? 'bg-[#0C4A6E]/50 border-[#38BDF8] text-[#7DD3FC]'
                  : 'bg-[#14171F] hover:bg-[#1C212C] border-[#2B303B] text-[#CBD5E1]'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              {showFreeDrive ? 'FREE-DRIVE ON' : 'FREE-DRIVE'}
            </button>

            <button
              onClick={() => setDemoStep((s) => (s > 0 ? 0 : 1))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono font-semibold rounded-[2px] border transition-colors ${
                demoStep > 0
                  ? 'bg-[#FF5C00] border-[#FF5C00] text-black'
                  : 'bg-[#14171F] hover:bg-[#1D222D] border-[#FF5C00]/60 text-[#FF5C00]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {demoStep > 0 ? 'STOP 60s DEMO' : '60s JUDGE DEMO'}
            </button>

            <button
              onClick={() => setPaused((p) => !p)}
              title={paused ? 'Resume Simulation' : 'Freeze Frame'}
              className="p-1.5 bg-[#14171F] hover:bg-[#1C212C] border border-[#2B303B] rounded-[2px] text-[#CBD5E1]"
            >
              {paused ? <Play className="w-4 h-4 text-[#4ADE80]" /> : <Pause className="w-4 h-4" />}
            </button>

            <button
              onClick={handleReset}
              title="Reset All Nodes to Nominal"
              className="p-1.5 bg-[#14171F] hover:bg-[#1C212C] border border-[#2B303B] rounded-[2px] text-[#CBD5E1]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 60s Demo Progress Ribbon */}
        {demoStep > 0 && (
          <div className="max-w-[1600px] mx-auto mt-2 bg-[#14171F] border border-[#FF5C00]/40 px-3 py-1.5 rounded-[2px]">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#FF853D] mb-1">
              <span>{demoLabels[demoStep]}</span>
              <span className="tabular-nums">{demoProgress.toFixed(0)}%</span>
            </div>
            <div className="h-1 w-full bg-[#1E222B] overflow-hidden">
              <div className="h-full bg-[#FF5C00] transition-all duration-300" style={{ width: `${demoProgress}%` }} />
            </div>
          </div>
        )}
      </header>

      {/* =================================================================
          PRIMARY KPI INSTRUMENT STRIP (Monochrome Steel + Color on Exception)
         ================================================================= */}
      <main className="max-w-[1600px] w-full mx-auto px-4 py-3 space-y-3 flex-1">
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* SoC & Bus Voltage */}
          <div className="bg-[#101217] border border-[#22262E] rounded-[3px] px-3 py-2">
            <div className="flex justify-between text-[10px] font-mono text-[#6B7280] uppercase">
              <span>PACK STATE</span>
              <span>{activePreset.chemistry}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1 font-mono tabular-nums">
              <span className="text-xl font-bold text-white">{electrical.soc_pct.toFixed(1)}%</span>
              <span className="text-xs text-[#94A3B8]">{electrical.v_pack_v.toFixed(1)} V</span>
            </div>
          </div>

          {/* Instantaneous Power & Mode */}
          <div className="bg-[#101217] border border-[#22262E] rounded-[3px] px-3 py-2">
            <div className="flex justify-between text-[10px] font-mono text-[#6B7280] uppercase">
              <span>BUS POWER</span>
              <span className={electrical.is_regen ? 'text-[#38BDF8]' : 'text-[#FF5C00]'}>
                {electrical.is_regen ? 'REGEN' : 'DRIVE'}
              </span>
            </div>
            <div className="flex items-baseline justify-between mt-1 font-mono tabular-nums">
              <span className={`text-xl font-bold ${electrical.is_regen ? 'text-[#38BDF8]' : 'text-white'}`}>
                {electrical.power_kw > 0 ? '+' : ''}{electrical.power_kw.toFixed(1)} kW
              </span>
              <span className="text-xs text-[#94A3B8]">{Math.abs(electrical.i_pack_a).toFixed(0)} A</span>
            </div>
          </div>

          {/* Motor Speed & Torque */}
          <div className="bg-[#101217] border border-[#22262E] rounded-[3px] px-3 py-2">
            <div className="flex justify-between text-[10px] font-mono text-[#6B7280] uppercase">
              <span>MOTOR SHAFT</span>
              <span>{motor.field_weakening ? 'FW' : 'SYNC'}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1 font-mono tabular-nums">
              <span className="text-xl font-bold text-white">{motor.rpm}</span>
              <span className="text-xs text-[#94A3B8]">{motor.torque_nm.toFixed(0)} Nm</span>
            </div>
          </div>

          {/* IsolationForest Anomaly Index */}
          <div
            className={`border rounded-[3px] px-3 py-2 ${
              anomalyTriggered
                ? 'bg-[#2A0E12] border-[#EF4444]'
                : 'bg-[#101217] border-[#22262E]'
            }`}
          >
            <div className="flex justify-between text-[10px] font-mono text-[#6B7280] uppercase">
              <span>ML ANOMALY</span>
              <span>THR {ml_agent.threshold}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1 font-mono tabular-nums">
              <span className={`text-xl font-bold ${anomalyTriggered ? 'text-[#EF4444]' : 'text-white'}`}>
                {ml_agent.anomaly_score.toFixed(2)}
              </span>
              <span className="text-[10px] text-[#94A3B8]">IsoForest</span>
            </div>
          </div>

          {/* Autonomous Protection Agent State */}
          <div
            className={`border rounded-[3px] px-3 py-2 ${
              ml_agent.agent_state.includes('INTERVENING')
                ? 'bg-[#271C09] border-[#F59E0B]'
                : ml_agent.agent_state.includes('BYPASSED')
                  ? 'bg-[#2A0E12] border-[#EF4444]/70'
                  : 'bg-[#101217] border-[#22262E]'
            }`}
          >
            <div className="flex justify-between text-[10px] font-mono text-[#6B7280] uppercase">
              <span>SAFETY AGENT</span>
              <span>{ml_agent.active_dtcs.length} DTC</span>
            </div>
            <div className="mt-1 font-mono text-xs font-bold tracking-wide truncate text-white">
              {ml_agent.agent_state}
            </div>
          </div>

          {/* Torque Derating & Cooling Delta */}
          <div className="bg-[#101217] border border-[#22262E] rounded-[3px] px-3 py-2">
            <div className="flex justify-between text-[10px] font-mono text-[#6B7280] uppercase">
              <span>PROTECTION</span>
              <span>ΔT {thermal.coolant_delta_t_c.toFixed(1)}°C</span>
            </div>
            <div className="flex items-baseline justify-between mt-1 font-mono tabular-nums">
              <span className={`text-xl font-bold ${ml_agent.derate_pct > 0 ? 'text-[#F59E0B]' : 'text-white'}`}>
                {ml_agent.derate_pct.toFixed(0)}%
              </span>
              <span className="text-[10px] text-[#94A3B8]">DERATE</span>
            </div>
          </div>
        </section>

        {/* =================================================================
            v6 FREE-DRIVE SIL ROAD-LOAD VIEWPORT (Pedals + Scaled Multi-EV)
           ================================================================= */}
        {showFreeDrive && (
          <section>
            <FreeDriveViewport
              presetId={controls.preset_id}
              telemetry={frame}
              onControlChange={handleFreeDriveControl}
            />
          </section>
        )}

        {/* =================================================================
            MAIN STAGE: CAD CUTAWAY (LEFT 8 COLS) + DYNO CONSOLE (RIGHT 4 COLS)
           ================================================================= */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
          {/* Left 8 Cols: CAD Hardware Cutaway + Interactive RC Thermal Inspector */}
          <div className="xl:col-span-8 flex flex-col gap-3">
            <PowertrainCutaway
              frame={frame}
              preset={activePreset}
              controls={controls}
              selectedNode={selectedNode}
              onSelectNode={setSelectedNode}
            />

            {/* Interactive Foster/Cauer RC Thermal Inspector Strip */}
            <div className="bg-[#101217] border border-[#22262E] rounded-[3px] p-3 flex-1 flex flex-col justify-center">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-[#FF5C00]" />
                  <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white">
                    {rcInspector.title}
                  </span>
                </div>
                <div className="flex gap-1.5 text-[10px] font-mono">
                  {['pack', 'inverter', 'motor', 'cooling'].map((id) => (
                    <button
                      key={id}
                      onClick={() => setSelectedNode(id)}
                      className={`px-2 py-0.5 uppercase rounded-[2px] border ${
                        selectedNode === id
                          ? 'bg-[#1F242E] border-[#E4E7EC] text-white'
                          : 'bg-[#0C0E13] border-[#22262E] text-[#6B7280] hover:text-[#CBD5E1]'
                      }`}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-7 grid grid-cols-4 gap-2 font-mono">
                  <div className="bg-[#0A0C10] border border-[#1E222B] p-2 rounded-[2px]">
                    <div className="text-[9px] text-[#6B7280] uppercase">R_th</div>
                    <div className="text-xs font-semibold text-[#E4E7EC] mt-0.5 tabular-nums">{rcInspector.rth}</div>
                  </div>
                  <div className="bg-[#0A0C10] border border-[#1E222B] p-2 rounded-[2px]">
                    <div className="text-[9px] text-[#6B7280] uppercase">C_th</div>
                    <div className="text-xs font-semibold text-[#E4E7EC] mt-0.5 tabular-nums">{rcInspector.cth}</div>
                  </div>
                  <div className="bg-[#0A0C10] border border-[#1E222B] p-2 rounded-[2px]">
                    <div className="text-[9px] text-[#6B7280] uppercase">τ = R·C</div>
                    <div className="text-xs font-semibold text-[#E4E7EC] mt-0.5 tabular-nums">{rcInspector.tau}</div>
                  </div>
                  <div className="bg-[#0A0C10] border border-[#1E222B] p-2 rounded-[2px]">
                    <div className="text-[9px] text-[#6B7280] uppercase">Q_gen</div>
                    <div className="text-xs font-semibold text-[#FF5C00] mt-0.5 tabular-nums">{rcInspector.qgen}</div>
                  </div>
                </div>
                <div className="md:col-span-5">
                  <div className="flex justify-between text-[10px] font-mono mb-1">
                    <span className="text-[#94A3B8]">ISA-101 THERMAL MARGIN</span>
                    <span className="text-white font-semibold tabular-nums">{rcInspector.temp.toFixed(1)}°C</span>
                  </div>
                  <IsaDeviationBar
                    value={rcInspector.temp}
                    min={selectedNode === 'cooling' ? 0 : 20}
                    warn={rcInspector.warn}
                    crit={rcInspector.crit}
                    max={rcInspector.max}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Calibrated Dyno Faders + Guarded Fault Switches + DTC Log */}
          <div className="xl:col-span-4 flex flex-col gap-3">
            {/* Dyno Control Bench */}
            <div className="bg-[#101217] border border-[#22262E] rounded-[3px] p-3.5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#1E222A] pb-2">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#FF5C00]" />
                  <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white">
                    DYNO &amp; FAULT-INJECTION BENCH
                  </span>
                </div>
                <button
                  onClick={handleReset}
                  className="text-[10px] font-mono text-[#94A3B8] hover:text-white border border-[#262B36] px-2 py-0.5 rounded-[2px]"
                >
                  NOMINAL
                </button>
              </div>

              {/* Calibrated Fader 1: Throttle */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-0.5">
                  <span className="text-[#CBD5E1]">THROTTLE DEMAND</span>
                  <span className="text-[#FF5C00] font-semibold tabular-nums">{controls.throttle_pct}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={controls.throttle_pct}
                  onChange={(e) => updateControls({ throttle_pct: Number(e.target.value), regen_pct: 0 })}
                  className="dyno-fader fader-orange"
                />
              </div>

              {/* Calibrated Fader 2: Regenerative Braking */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-0.5">
                  <span className="text-[#CBD5E1]">REGENERATIVE BRAKING</span>
                  <span className="text-[#38BDF8] font-semibold tabular-nums">{controls.regen_pct}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={controls.regen_pct}
                  onChange={(e) => updateControls({ regen_pct: Number(e.target.value) })}
                  className="dyno-fader fader-cyan"
                />
              </div>

              {/* Calibrated Fader 3: PWM Switching Frequency */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-0.5">
                  <span className="text-[#CBD5E1]">PWM SWITCHING (f_sw)</span>
                  <span className="text-[#F59E0B] font-semibold tabular-nums">{controls.f_sw_khz} kHz</span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="24"
                  step="1"
                  value={controls.f_sw_khz}
                  onChange={(e) => updateControls({ f_sw_khz: Number(e.target.value) })}
                  className="dyno-fader fader-amber"
                />
                <div className="flex justify-between text-[9px] font-mono text-[#6B7280]">
                  <span>8 kHz (↑ Ripple)</span>
                  <span>24 kHz (↑ Switching Heat)</span>
                </div>
              </div>

              {/* Ambient & Cooling Flow */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-[#94A3B8]">AMBIENT</span>
                    <span className="text-white tabular-nums">{controls.ambient_c}°C</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="50"
                    value={controls.ambient_c}
                    onChange={(e) => updateControls({ ambient_c: Number(e.target.value) })}
                    className="dyno-fader"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-[#94A3B8]">{activePreset.cooling_type === 'liquid' ? 'COOLANT' : 'AIRFLOW'}</span>
                    <span className="text-white tabular-nums">{controls.coolant_flow_pct}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={controls.coolant_flow_pct}
                    onChange={(e) => updateControls({ coolant_flow_pct: Number(e.target.value) })}
                    className="dyno-fader"
                  />
                </div>
              </div>

              {/* Guarded Hardware Fault-Injection Switches */}
              <div className="pt-2 border-t border-[#1E222A] space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#6B7280]">
                  HARDWARE FAULT INJECTION (GUARDED)
                </div>

                {[
                  { key: 'fault_inverter_short', code: 'P0A78', label: 'Inverter IGBT/SiC Gate Short' },
                  { key: 'fault_cell_imbalance', code: 'P0A80', label: 'Battery Cell #47 High DCIR' },
                  { key: 'fault_coolant_block', code: 'P2600', label: 'Coolant Impeller Stall / Block' },
                ].map((f) => {
                  const armed = controls[f.key];
                  return (
                    <button
                      key={f.key}
                      onClick={() => updateControls({ [f.key]: !armed })}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[2px] border text-left font-mono transition-colors ${
                        armed
                          ? 'hazard-stripe border-[#EF4444] text-white'
                          : 'bg-[#0C0E13] border-[#22262E] text-[#94A3B8] hover:border-[#3A4150]'
                      }`}
                    >
                      <div>
                        <span className={`text-[10px] font-bold mr-2 ${armed ? 'text-[#FCA5A5]' : 'text-[#6B7280]'}`}>
                          {f.code}
                        </span>
                        <span className="text-[11px]">{f.label}</span>
                      </div>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded-[1px] font-bold ${
                          armed ? 'bg-[#EF4444] text-white' : 'bg-[#1A1E27] text-[#6B7280]'
                        }`}
                      >
                        {armed ? 'INJECTED' : 'SAFE'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Autonomous Protection Master Switch */}
              <div className="pt-2 border-t border-[#1E222A]">
                <button
                  onClick={() => updateControls({ agent_enabled: !controls.agent_enabled })}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-[2px] border font-mono text-xs font-semibold ${
                    controls.agent_enabled
                      ? 'bg-[#0D1E17] border-[#15803D] text-[#4ADE80]'
                      : 'bg-[#2A0E12] border-[#EF4444] text-[#FCA5A5]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {controls.agent_enabled ? <Shield className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                    AUTONOMOUS PROTECTION AGENT
                  </span>
                  <span>{controls.agent_enabled ? 'ARMED' : 'BYPASSED'}</span>
                </button>
              </div>
            </div>

            {/* Active SAE DTC Diagnostics & Work Order Export */}
            <div className="bg-[#101217] border border-[#22262E] rounded-[3px] p-3 flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#CBD5E1] font-semibold">
                  OBD-II / SAE J2012 FAULT LOG
                </span>
                <button
                  onClick={exportWorkOrder}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#161A22] hover:bg-[#202633] border border-[#2D3442] text-[10px] font-mono text-white rounded-[2px]"
                >
                  <Download className="w-3 h-3 text-[#FF5C00]" /> WORK ORDER JSON
                </button>
              </div>

              {ml_agent.active_dtcs.length === 0 ? (
                <div className="flex items-center gap-2 px-2.5 py-2 bg-[#0A0C10] border border-[#1E222B] rounded-[2px] text-[11px] font-mono text-[#6B7280]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
                  No active faults. All 6 IsolationForest features within envelope.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {ml_agent.active_dtcs.map((d) => (
                    <div
                      key={d.code}
                      className="px-2.5 py-1.5 bg-[#1B0D10] border border-[#7F1D1D] rounded-[2px] font-mono"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#FCA5A5] font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-[#EF4444]" /> {d.code} — {d.subsystem}
                        </span>
                        <span className="text-[#EF4444]">{d.severity}</span>
                      </div>
                      <div className="text-[10px] text-[#CBD5E1] mt-0.5">{d.action}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* =================================================================
            DUAL BENCH OSCILLOSCOPES (30s Rolling Traces)
           ================================================================= */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <BenchOscilloscope
            title="CH1 — POWERTRAIN THERMAL TRANSIENTS"
            unit="°C"
            history={history}
            yMin={20}
            yMax={160}
            threshold={thermal.limits.inv_warn}
            series={[
              { key: 'pack', label: 'Pack', color: '#38BDF8', get: (p) => p.thermal.t_pack_c },
              { key: 'inv', label: 'Inverter', color: '#FF5C00', get: (p) => p.thermal.t_inv_c },
              { key: 'motor', label: 'Motor', color: '#F59E0B', get: (p) => p.thermal.t_motor_c },
            ]}
          />
          <BenchOscilloscope
            title="CH2 — ISOLATIONFOREST ANOMALY SCORE & DERATE"
            unit=""
            history={history}
            yMin={0}
            yMax={1.0}
            threshold={0.65}
            series={[
              { key: 'ml', label: 'Anomaly Index', color: '#EF4444', get: (p) => p.ml_agent.anomaly_score },
              { key: 'derate', label: 'Derate Ratio', color: '#F59E0B', get: (p) => p.ml_agent.derate_pct / 100 },
            ]}
          />
        </section>

        {/* =================================================================
            COLLAPSIBLE ECE DEEP LAB TELEMETRY DRAWER
           ================================================================= */}
        <section className="bg-[#101217] border border-[#22262E] rounded-[3px]">
          <button
            onClick={() => setShowLabDrawer((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-[#14171F]"
          >
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#FF5C00]" />
              <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-white font-semibold">
                ECE DEEP LAB TELEMETRY DRAWER (FIRST-PRINCIPLES EQUATION MONITOR)
              </span>
            </div>
            {showLabDrawer ? (
              <ChevronUp className="w-4 h-4 text-[#94A3B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
            )}
          </button>

          {showLabDrawer && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 pt-1 border-t border-[#1E222A] font-mono text-xs tabular-nums">
              <div className="bg-[#0A0C10] border border-[#1E222B] p-3 rounded-[2px] space-y-1.5">
                <div className="text-[10px] text-[#FF5C00] uppercase font-semibold">1. Battery Electrochemistry</div>
                <div className="flex justify-between"><span className="text-[#6B7280]">OCV / Terminal</span><span>{electrical.v_ocv_v}V / {electrical.v_pack_v}V</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Dynamic DCIR</span><span>{electrical.dcir_mohm} mΩ</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Cell #47 ΔV</span><span>{electrical.cell_delta_v_mv} mV</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Pack I²R Heat</span><span>{thermal.q_pack_w} W</span></div>
              </div>

              <div className="bg-[#0A0C10] border border-[#1E222B] p-3 rounded-[2px] space-y-1.5">
                <div className="text-[10px] text-[#FF5C00] uppercase font-semibold">2. Power Electronics (Inverter)</div>
                <div className="flex justify-between"><span className="text-[#6B7280]">PWM f_sw</span><span>{electrical.f_sw_khz} kHz</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">DC-Link Ripple</span><span>{electrical.dc_link_ripple_v} Vpp</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Switch + Cond Loss</span><span>{thermal.q_inv_w} W</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">DC-Link Cap</span><span>{activePreset.dc_link_cap_uf} µF</span></div>
              </div>

              <div className="bg-[#0A0C10] border border-[#1E222B] p-3 rounded-[2px] space-y-1.5">
                <div className="text-[10px] text-[#FF5C00] uppercase font-semibold">3. PMSM Electromechanics</div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Phase I_rms</span><span>{motor.i_rms_a} A</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Back-EMF</span><span>{motor.back_emf_v} V</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Control Region</span><span>{motor.field_weakening ? 'Field Weakening' : 'Constant Torque'}</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Stator Loss</span><span>{thermal.q_motor_w} W</span></div>
              </div>

              <div className="bg-[#0A0C10] border border-[#1E222B] p-3 rounded-[2px] space-y-1.5">
                <div className="text-[10px] text-[#FF5C00] uppercase font-semibold">4. Thermal Balance (Q = ṁ·c_p·ΔT)</div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Coolant In / Out</span><span>{thermal.t_coolant_in_c}°C / {thermal.t_coolant_out_c}°C</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Loop ΔT</span><span>{thermal.coolant_delta_t_c} °C</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Flow Rate</span><span>{thermal.flow_lpm} L/min</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">Aux Pump/Fan</span><span>{thermal.aux_cooling_w} W</span></div>
              </div>
            </div>
          )}
        </section>
      </main>

      {showCustomModal && (
        <CustomEvModal onClose={() => setShowCustomModal(false)} onSave={addCustomPreset} />
      )}
    </div>
  );
}