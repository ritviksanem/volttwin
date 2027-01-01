import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Download,
  Flame,
  Gauge,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldOff,
  Sliders,
  Thermometer,
  Wifi,
  WifiOff,
  Wind,
  Wrench,
  X,
  Zap
} from 'lucide-react';

// ============================================================================
// 1. OEM-GROUNDED EV ARCHITECTURE PRESETS (v4 EV GARAGE)
// ============================================================================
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
    limits: { pack_warn: 46.0, pack_crit: 55.0, inv_warn: 90.0, inv_crit: 115.0, motor_warn: 115.0, motor_crit: 145.0 }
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
    limits: { pack_warn: 45.0, pack_crit: 54.0, inv_warn: 82.0, inv_crit: 102.0, motor_warn: 100.0, motor_crit: 125.0 }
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
    limits: { pack_warn: 45.0, pack_crit: 54.0, inv_warn: 80.0, inv_crit: 100.0, motor_warn: 98.0, motor_crit: 122.0 }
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
    inv_r_on_ohm: 0.0040,
    inv_e_sw_mj: 2.3,
    motor_r_stator_ohm: 0.017,
    r_th_pack: 0.026,
    c_th_pack: 24000.0,
    r_th_inv: 0.021,
    c_th_inv: 680.0,
    r_th_motor: 0.023,
    c_th_motor: 4400.0,
    nom_flow_lpm: 12.0,
    limits: { pack_warn: 48.0, pack_crit: 58.0, inv_warn: 92.0, inv_crit: 118.0, motor_warn: 118.0, motor_crit: 148.0 }
  },
  ioniq5_800v: {
    id: 'ioniq5_800v',
    name: 'Hyundai Ioniq 5 (72.6 kWh 800V SiC)',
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
    r_th_motor: 0.020,
    c_th_motor: 5200.0,
    nom_flow_lpm: 14.5,
    limits: { pack_warn: 47.0, pack_crit: 56.0, inv_warn: 100.0, inv_crit: 130.0, motor_warn: 122.0, motor_crit: 155.0 }
  }
};

const HISTORY_LEN = 300; // 30s at 10Hz

// ============================================================================
// 2. HELPERS & CUSTOM EV PHYSICS PARAMETER DERIVATION
// ============================================================================
const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

function buildCustomPreset({ name, capacity_kwh, v_nom, peak_power_kw, chemistry, cooling_type }) {
  const cap = clamp(Number(capacity_kwh) || 40, 1.5, 150);
  const vNom = clamp(Number(v_nom) || 400, 36, 900);
  const pPeak = clamp(Number(peak_power_kw) || 100, 2, 450);
  const isLiquid = cooling_type === 'liquid';
  const isHighVolt = vNom >= 200;

  return {
    id: `custom_${Date.now()}`,
    name: name?.trim() || `Custom ${vNom}V EV (${cap} kWh)`,
    category: isHighVolt ? 'Custom 4W EV' : 'Custom Light EV',
    chemistry,
    cooling_type,
    capacity_kwh: cap,
    v_nom: vNom,
    v_max: Number((vNom * 1.14).toFixed(1)),
    v_min: Number((vNom * 0.83).toFixed(1)),
    peak_power_kw: pPeak,
    peak_torque_nm: Math.round(pPeak * (isHighVolt ? 2.2 : 4.1)),
    max_rpm: isHighVolt ? 12500 : 6200,
    base_dcir_ohm: Number((isHighVolt ? 0.055 + (vNom / 15000) : 0.032).toFixed(4)),
    dc_link_cap_uf: isHighVolt ? 900 : 2100,
    inv_r_on_ohm: vNom >= 600 ? 0.0029 : 0.004,
    inv_e_sw_mj: vNom >= 600 ? 1.4 : isHighVolt ? 2.3 : 0.42,
    motor_r_stator_ohm: isHighVolt ? 0.017 : 0.013,
    r_th_pack: isLiquid ? 0.026 : 0.135,
    c_th_pack: Math.round(cap * 520 + 1800),
    r_th_inv: isLiquid ? 0.021 : 0.11,
    c_th_inv: isLiquid ? 680 : 230,
    r_th_motor: isLiquid ? 0.023 : 0.095,
    c_th_motor: Math.round(pPeak * 38 + 900),
    nom_flow_lpm: isLiquid ? Number(clamp(8 + pPeak / 22, 8, 16).toFixed(1)) : 0.0,
    limits: {
      pack_warn: chemistry === 'LFP' ? 48.0 : 46.0,
      pack_crit: chemistry === 'LFP' ? 58.0 : 55.0,
      inv_warn: vNom >= 600 ? 100.0 : isLiquid ? 90.0 : 82.0,
      inv_crit: vNom >= 600 ? 130.0 : isLiquid ? 115.0 : 102.0,
      motor_warn: isLiquid ? 116.0 : 100.0,
      motor_crit: isLiquid ? 146.0 : 125.0
    }
  };
}

function getThermalTheme(temp, warn, crit) {
  if (temp >= crit - 3) {
    return { stroke: '#EF4444', fill: 'rgba(239, 68, 68, 0.14)', glow: 'rgba(239, 68, 68, 0.35)', text: '#F87171', label: 'CRITICAL' };
  }
  if (temp >= warn) {
    return { stroke: '#F59E0B', fill: 'rgba(245, 158, 11, 0.13)', glow: 'rgba(245, 158, 11, 0.28)', text: '#FBBF24', label: 'WARNING' };
  }
  return { stroke: '#10B981', fill: 'rgba(16, 185, 129, 0.09)', glow: 'rgba(16, 185, 129, 0.18)', text: '#34D399', label: 'NOMINAL' };
}

// ============================================================================
// 3. LOCAL 10 Hz COUPLED SIL PHYSICS ENGINE (OFFLINE FALLBACK)
// ============================================================================
function createInitialLocalState(preset, ambientC = 34.0) {
  return {
    tick: 0,
    soc_pct: 82.0,
    soh_pct: 98.4,
    t_pack: ambientC + 3.0,
    t_inv: ambientC + 8.0,
    t_motor: ambientC + 10.0,
    t_coolant_in: ambientC + 2.0,
    t_coolant_out: ambientC + 4.0,
    rpm: preset.max_rpm * 0.28,
    derate_factor: 1.0,
    pump_boost_pct: 100.0
  };
}

function ocvFromSoc(preset, soc) {
  const frac = clamp(soc / 100.0, 0.0, 1.0);
  let curve;
  if (preset.chemistry === 'LFP') {
    curve = 0.08 * Math.tanh(12 * (frac - 0.1)) + 0.08 * Math.tanh(12 * (frac - 0.9)) + 0.5 + 0.18 * (frac - 0.5);
    curve = clamp(curve, 0.0, 1.0);
  } else {
    curve = 0.12 + 0.88 * Math.pow(frac, 0.85);
  }
  return preset.v_min + (preset.v_max - preset.v_min) * curve;
}

function stepLocalPhysics(state, preset, controls, dt = 0.1) {
  const next = { ...state, tick: state.tick + 1 };
  const limits = preset.limits;

  // Effective cooling
  let effFlowPct = controls.fault_coolant_block ? 15.0 : controls.coolant_flow_pct;
  if (controls.agent_enabled && next.pump_boost_pct > 100.0 && !controls.fault_coolant_block) {
    effFlowPct = Math.min(120.0, effFlowPct * 1.2);
  }
  const flowRatio = Math.max(0.08, effFlowPct / 100.0);

  // Drive vs Regenerative Braking
  const isRegen = controls.regen_pct > 0.5;
  let powerCmdKw;
  let targetRpm;
  if (isRegen) {
    powerCmdKw = -(controls.regen_pct / 100.0) * (preset.peak_power_kw * 0.42) * next.derate_factor;
    targetRpm = Math.max(800.0, preset.max_rpm * (0.55 - 0.3 * (controls.regen_pct / 100.0)));
  } else {
    powerCmdKw = (controls.throttle_pct / 100.0) * preset.peak_power_kw * next.derate_factor;
    targetRpm = 600.0 + (controls.throttle_pct / 100.0) * (preset.max_rpm - 600.0) * next.derate_factor;
  }

  next.rpm += (targetRpm - next.rpm) * 0.18;
  const omega = Math.max(1.0, (next.rpm * 2.0 * Math.PI) / 60.0);

  // Electrical: OCV, Dynamic DCIR, Pack Current, Coulomb-Counted SoC (15x clock)
  const vOcv = ocvFromSoc(preset, next.soc_pct);
  const tempDcirMult = 1.0 + 0.015 * Math.max(0.0, 25.0 - next.t_pack) + 0.008 * Math.max(0.0, next.t_pack - 45.0);
  const dcirOhm = preset.base_dcir_ohm * tempDcirMult * (controls.fault_cell_imbalance ? 1.25 : 1.0);

  const iPack = (powerCmdKw * 1000.0) / Math.max(1.0, vOcv);
  const vPack = vOcv - iPack * dcirOhm;
  const powerActualKw = (vPack * iPack) / 1000.0;

  const ahCap = (preset.capacity_kwh * 1000.0) / preset.v_nom;
  next.soc_pct = clamp(next.soc_pct - ((iPack * dt * 15.0) / (ahCap * 3600.0)) * 100.0, 2.0, 100.0);

  // Motor Electromechanics
  const torqueNm = clamp((powerActualKw * 1000.0) / omega, -preset.peak_torque_nm * 0.4, preset.peak_torque_nm);
  const fieldWeakening = next.rpm > preset.max_rpm * 0.62;
  const backEmfV = Math.min(vPack * 0.92, (next.rpm / preset.max_rpm) * vPack * (fieldWeakening ? 0.78 : 0.95));
  const iRmsPhase = Math.abs(iPack) * 0.82 * (fieldWeakening ? 1.12 : 1.0);

  // Inverter Power Electronics (Conduction + PWM Switching Loss + DC-Link Ripple)
  const fSwHz = controls.f_sw_khz * 1000.0;
  const pCondInv = iRmsPhase * iRmsPhase * preset.inv_r_on_ohm * 3.0;
  const pSwInv = preset.inv_e_sw_mj * 1e-3 * fSwHz * (Math.abs(iRmsPhase) / 180.0) * (vPack / preset.v_nom);
  const faultInvExtra = controls.fault_inverter_short ? (preset.v_nom > 200 ? 2200.0 : 480.0) : 0.0;
  const qInvW = pCondInv + pSwInv + faultInvExtra;

  const cDcF = preset.dc_link_cap_uf * 1e-6;
  let vRippleV = (Math.abs(iPack) * 0.25) / Math.max(1e-6, fSwHz * cDcF);
  if (controls.fault_inverter_short) vRippleV *= 2.4;

  // Heat Generation
  const qPackW = iPack * iPack * dcirOhm * (controls.fault_cell_imbalance ? 1.55 : 1.0);
  const qMotorW = 3.0 * iRmsPhase * iRmsPhase * preset.motor_r_stator_ohm + 0.015 * Math.abs(powerActualKw * 1000.0);

  // Coupled Foster/Cauer Thermal RC Equations (8x time acceleration)
  const timeAccel = 8.0;
  const tSink = preset.cooling_type === 'liquid' ? next.t_coolant_in : controls.ambient_c;

  const rPackEff = preset.r_th_pack / Math.pow(flowRatio, 0.6);
  const rInvEff = preset.r_th_inv / Math.pow(flowRatio, 0.75);
  const rMotorEff = preset.r_th_motor / Math.pow(flowRatio, 0.65);

  const dTPackRate = ((qPackW - (next.t_pack - tSink) / rPackEff) / preset.c_th_pack) * timeAccel;
  const dTInvRate = ((qInvW - (next.t_inv - tSink) / rInvEff) / preset.c_th_inv) * timeAccel;
  const dTMotorRate = ((qMotorW - (next.t_motor - tSink) / rMotorEff) / preset.c_th_motor) * timeAccel;

  next.t_pack = Math.max(controls.ambient_c, next.t_pack + dTPackRate * dt);
  next.t_inv = Math.max(controls.ambient_c, next.t_inv + dTInvRate * dt);
  next.t_motor = Math.max(controls.ambient_c, next.t_motor + dTMotorRate * dt);

  // Cooling Loop Energy Balance (Q = m_dot * c_p * delta_T)
  const qTotalRejected = Math.max(
    0.0,
    (next.t_pack - tSink) / rPackEff + (next.t_inv - tSink) / rInvEff + (next.t_motor - tSink) / rMotorEff
  );
  let flowLpm = 0.0;
  let coolantDeltaT = 0.0;
  let auxCoolingW = 0.0;

  if (preset.cooling_type === 'liquid') {
    flowLpm = preset.nom_flow_lpm * flowRatio;
    const mDotKgS = Math.max(0.02, (flowLpm / 60.0) * 1.06);
    coolantDeltaT = Math.min(22.0, qTotalRejected / (mDotKgS * 3400.0));
    next.t_coolant_in = controls.ambient_c + 2.0 + 0.35 * coolantDeltaT;
    next.t_coolant_out = next.t_coolant_in + coolantDeltaT;
    auxCoolingW = 45.0 * Math.pow(flowRatio, 2.4) + (next.t_inv > limits.inv_warn - 10 ? 180.0 : 35.0);
  } else {
    coolantDeltaT = Math.max(1.0, (next.t_inv - controls.ambient_c) * 0.14);
    next.t_coolant_in = controls.ambient_c;
    next.t_coolant_out = controls.ambient_c + coolantDeltaT;
    auxCoolingW = 12.0 * flowRatio;
  }

  // Cell #47 Voltage Spread (mV) with deterministic subtle jitter
  const jitter = (Math.sin(next.tick * 0.7) + Math.cos(next.tick * 1.3)) * 1.1;
  const deltaVMv = Math.max(4.0, 12.0 + Math.abs(iPack) * 0.04 + (controls.fault_cell_imbalance ? 78.0 : 0.0) + jitter);

  // Multi-Feature Anomaly Scorer (0.00 - 1.00, threshold 0.65)
  const sPack = clamp((next.t_pack - (limits.pack_warn - 6)) / (limits.pack_crit - limits.pack_warn + 6), 0, 1);
  const sInv = clamp((next.t_inv - (limits.inv_warn - 10)) / (limits.inv_crit - limits.inv_warn + 10), 0, 1);
  const sMotor = clamp((next.t_motor - (limits.motor_warn - 12)) / (limits.motor_crit - limits.motor_warn + 12), 0, 1);
  const sCell = clamp((deltaVMv - 24) / 60, 0, 1);
  const sCool = controls.fault_coolant_block ? 0.86 : clamp((1 - flowRatio) * 1.1, 0, 1);
  const sRipple = clamp((vRippleV - (preset.v_nom > 200 ? 3.5 : 1.0)) / 5.0, 0, 1);

  const anomalyScore = Number(
    clamp(Math.max(sPack, sInv, sMotor, sCell, sCool, sRipple) * 0.78 + (sPack + sInv + sMotor + sCell + sCool) * 0.09, 0.04, 0.99).toFixed(3)
  );

  // SAE DTC Diagnostics
  const dtcs = [];
  if (controls.fault_coolant_block || effFlowPct < 35.0) {
    dtcs.push({ code: 'P2600', subsystem: 'Cooling Loop', severity: 'CRITICAL', action: 'Pump Boost 120% + Thermal Derate' });
  }
  if (next.t_inv >= limits.inv_warn || controls.fault_inverter_short) {
    dtcs.push({ code: 'P0A78', subsystem: 'Traction Inverter', severity: 'CRITICAL', action: 'Reduce f_sw + Clamp Phase Current' });
  }
  if (deltaVMv > 48.0 || controls.fault_cell_imbalance) {
    dtcs.push({ code: 'P0A80', subsystem: 'HV Battery Cell #47', severity: 'WARNING', action: 'Active Cell Balancing + Cap Peak C-Rate' });
  }
  if (next.t_pack >= limits.pack_warn || next.t_motor >= limits.motor_warn) {
    dtcs.push({ code: 'P0A1F', subsystem: 'Powertrain Thermal', severity: 'CRITICAL', action: 'Limit Torque to 45% + Dispatch Work Order' });
  }

  // Autonomous Protection Agent
  const faultActive = anomalyScore > 0.65 || dtcs.length > 0;
  let agentState;
  if (controls.agent_enabled && faultActive) {
    next.derate_factor = Math.max(0.45, next.derate_factor - 0.06);
    next.pump_boost_pct = 120.0;
    agentState = 'INTERVENING (DERATING ACTIVE)';
  } else {
    next.derate_factor = Math.min(1.0, next.derate_factor + 0.05);
    next.pump_boost_pct = 100.0;
    agentState = controls.agent_enabled ? 'MONITORING' : 'BYPASSED (MANUAL)';
  }

  const frame = {
    ts: Number((Date.now() / 1000).toFixed(2)),
    tick: next.tick,
    preset_id: preset.id,
    vehicle_name: preset.name,
    cooling_type: preset.cooling_type,
    electrical: {
      soc_pct: Number(next.soc_pct.toFixed(2)),
      soh_pct: next.soh_pct,
      v_pack_v: Number(vPack.toFixed(2)),
      v_ocv_v: Number(vOcv.toFixed(2)),
      i_pack_a: Number(iPack.toFixed(2)),
      power_kw: Number(powerActualKw.toFixed(2)),
      is_regen: isRegen,
      dcir_mohm: Number((dcirOhm * 1000.0).toFixed(2)),
      cell_delta_v_mv: Number(deltaVMv.toFixed(1)),
      f_sw_khz: controls.f_sw_khz,
      dc_link_ripple_v: Number(vRippleV.toFixed(2)),
      p_cond_inv_w: Number(pCondInv.toFixed(1)),
      p_sw_inv_w: Number(pSwInv.toFixed(1))
    },
    motor: {
      rpm: Math.round(next.rpm),
      torque_nm: Number(torqueNm.toFixed(1)),
      i_rms_a: Number(iRmsPhase.toFixed(1)),
      back_emf_v: Number(backEmfV.toFixed(1)),
      field_weakening: fieldWeakening
    },
    thermal: {
      t_pack_c: Number(next.t_pack.toFixed(2)),
      t_inv_c: Number(next.t_inv.toFixed(2)),
      t_motor_c: Number(next.t_motor.toFixed(2)),
      t_coolant_in_c: Number(next.t_coolant_in.toFixed(2)),
      t_coolant_out_c: Number(next.t_coolant_out.toFixed(2)),
      coolant_delta_t_c: Number(coolantDeltaT.toFixed(2)),
      flow_lpm: Number(flowLpm.toFixed(2)),
      eff_flow_pct: Math.round(effFlowPct),
      aux_cooling_w: Number(auxCoolingW.toFixed(1)),
      q_pack_w: Number(qPackW.toFixed(1)),
      q_inv_w: Number(qInvW.toFixed(1)),
      q_motor_w: Number(qMotorW.toFixed(1)),
      q_total_rejected_w: Number(qTotalRejected.toFixed(1)),
      r_pack_eff: Number(rPackEff.toFixed(4)),
      r_inv_eff: Number(rInvEff.toFixed(4)),
      r_motor_eff: Number(rMotorEff.toFixed(4)),
      dt_pack_rate: Number(dTPackRate.toFixed(2)),
      dt_inv_rate: Number(dTInvRate.toFixed(2)),
      dt_motor_rate: Number(dTMotorRate.toFixed(2)),
      limits
    },
    ml_agent: {
      engine: 'Local SIL Multi-Feature Scorer',
      anomaly_score: anomalyScore,
      threshold: 0.65,
      agent_enabled: controls.agent_enabled,
      agent_state: agentState,
      derate_pct: Number(((1.0 - next.derate_factor) * 100.0).toFixed(1)),
      active_dtcs: dtcs
    }
  };

  return { nextState: next, frame };
}

// ============================================================================
// 4. INTERACTIVE 2D BIDIRECTIONAL ENERGY FLOW SCHEMATIC (SVG)
// ============================================================================
function PowertrainSchematic({ frame, preset, selectedNode, onSelectNode }) {
  const { electrical, motor, thermal } = frame;
  const lim = thermal.limits || preset.limits;

  const packTheme = getThermalTheme(thermal.t_pack_c, lim.pack_warn, lim.pack_crit);
  const invTheme = getThermalTheme(thermal.t_inv_c, lim.inv_warn, lim.inv_crit);
  const motorTheme = getThermalTheme(thermal.t_motor_c, lim.motor_warn, lim.motor_crit);
  const coolTheme =
    thermal.coolant_delta_t_c > 12 || (preset.cooling_type === 'liquid' && thermal.flow_lpm < preset.nom_flow_lpm * 0.35)
      ? { stroke: '#EF4444', fill: 'rgba(239, 68, 68, 0.13)', text: '#F87171', label: 'RESTRICTED' }
      : { stroke: '#06B6D4', fill: 'rgba(6, 182, 212, 0.09)', text: '#22D3EE', label: 'ACTIVE' };

  const isRegen = electrical.power_kw < -0.2;
  const powerFrac = clamp(Math.abs(electrical.power_kw) / Math.max(1, preset.peak_power_kw), 0.05, 1);
  const busDur = clamp(2.1 - powerFrac * 1.75, 0.28, 2.2).toFixed(2);
  const busStrokeW = (2.0 + powerFrac * 2.6).toFixed(1);
  const busColor = isRegen ? '#06B6D4' : powerFrac > 0.78 ? '#F59E0B' : '#10B981';

  const coolDur = clamp(2.8 - (thermal.eff_flow_pct / 120) * 2.2, 0.4, 3.2).toFixed(2);

  return (
    <div className="bg-[#111827] border border-[#1E293B] rounded-lg p-3 relative overflow-hidden">
      <style>{`
        @keyframes flowFwd { to { stroke-dashoffset: -28; } }
        @keyframes flowRev { to { stroke-dashoffset: 28; } }
        .bus-fwd { stroke-dasharray: 9 5; animation: flowFwd ${busDur}s linear infinite; }
        .bus-rev { stroke-dasharray: 9 5; animation: flowRev ${busDur}s linear infinite; }
        .cool-anim { stroke-dasharray: 6 6; animation: flowFwd ${coolDur}s linear infinite; }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
            Bidirectional Powertrain Energy & Thermal Schematic
          </span>
          {isRegen && (
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse">
              ◀ REGEN RECOVERY ({electrical.power_kw.toFixed(1)} kW)
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
          <span className="text-emerald-400">● DRIVE</span>
          <span className="text-cyan-400">● REGEN</span>
          <span className="text-amber-400">● WARN</span>
          <span className="text-red-400">● CRIT</span>
        </div>
      </div>

      <svg viewBox="0 0 840 258" className="w-full h-auto select-none">
        <defs>
          <pattern id="scadaGridV4" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#182234" strokeWidth="0.7" />
          </pattern>
          <radialGradient id="packGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={packTheme.glow} />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
          <radialGradient id="invGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={invTheme.glow} />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
          <radialGradient id="motorGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={motorTheme.glow} />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>

        <rect width="840" height="258" fill="url(#scadaGridV4)" rx="6" />

        {/* === HV DC BUS (Battery <-> Inverter) === */}
        <line x1="215" y1="76" x2="318" y2="76" stroke="#1E293B" strokeWidth="8" strokeLinecap="round" />
        <line
          x1="215"
          y1="76"
          x2="318"
          y2="76"
          stroke={busColor}
          strokeWidth={busStrokeW}
          className={isRegen ? 'bus-rev' : 'bus-fwd'}
        />
        <text x="266" y="60" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
          {isRegen ? '◀ REGEN DC' : 'HV DC BUS ▶'}
        </text>
        <text x="266" y="96" textAnchor="middle" fill={busColor} fontSize="10" fontFamily="monospace" fontWeight="700">
          {electrical.v_pack_v.toFixed(0)}V / {electrical.i_pack_a.toFixed(0)}A
        </text>

        {/* === 3-PHASE AC BUS (Inverter <-> PMSM Motor) === */}
        {[66, 76, 86].map((y) => (
          <g key={y}>
            <line x1="522" y1={y} x2="625" y2={y} stroke="#1E293B" strokeWidth="4" />
            <line
              x1="522"
              y1={y}
              x2="625"
              y2={y}
              stroke={busColor}
              strokeWidth="1.9"
              className={isRegen ? 'bus-rev' : 'bus-fwd'}
            />
          </g>
        ))}
        <text x="573" y="54" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
          {isRegen ? '◀ 3-PH GEN' : '3-PH AC ▶'}
        </text>
        <text x="573" y="104" textAnchor="middle" fill={busColor} fontSize="10" fontFamily="monospace" fontWeight="700">
          {electrical.power_kw.toFixed(1)} kW
        </text>

        {/* === THERMAL LOOP PIPING === */}
        <path d="M 420 132 L 420 166 L 725 166 L 725 132" fill="none" stroke="#1E293B" strokeWidth="6" strokeLinejoin="round" />
        <path d="M 420 132 L 420 166 L 725 166 L 725 132" fill="none" stroke={coolTheme.stroke} strokeWidth="2.1" className="cool-anim" />
        <path d="M 573 166 L 573 190" fill="none" stroke={coolTheme.stroke} strokeWidth="2.5" className="cool-anim" />
        <path d="M 420 166 L 118 166 L 118 132" fill="none" stroke="#1E293B" strokeWidth="5" strokeLinejoin="round" />
        <path d="M 420 166 L 118 166 L 118 132" fill="none" stroke={coolTheme.stroke} strokeWidth="1.8" className="cool-anim" />

        {/* === NODE 1: HV BATTERY PACK === */}
        <g onClick={() => onSelectNode('pack')} className="cursor-pointer">
          <rect x="18" y="20" width="197" height="112" rx="7" fill="url(#packGlow)" />
          <rect
            x="18"
            y="20"
            width="197"
            height="112"
            rx="7"
            fill={packTheme.fill}
            stroke={selectedNode === 'pack' ? '#38BDF8' : packTheme.stroke}
            strokeWidth={selectedNode === 'pack' ? '2.4' : '1.5'}
          />
          <text x="30" y="39" fill="#F1F5F9" fontSize="11" fontWeight="700">
            HV BATTERY PACK
          </text>
          <text x="30" y="53" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            {preset.chemistry} • {preset.capacity_kwh} kWh • {electrical.soc_pct.toFixed(1)}%
          </text>
          <text x="30" y="86" fill={packTheme.text} fontSize="22" fontFamily="monospace" fontWeight="700">
            {thermal.t_pack_c.toFixed(1)}°C
          </text>
          <text x="128" y="82" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            ΔV:{electrical.cell_delta_v_mv.toFixed(0)}mV
          </text>
          <text x="30" y="114" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
            Q: {Math.round(thermal.q_pack_w)}W • {electrical.dcir_mohm.toFixed(0)}mΩ
          </text>
        </g>

        {/* === NODE 2: 3-PHASE INVERTER === */}
        <g onClick={() => onSelectNode('inv')} className="cursor-pointer">
          <rect x="318" y="20" width="204" height="112" rx="7" fill="url(#invGlow)" />
          <rect
            x="318"
            y="20"
            width="204"
            height="112"
            rx="7"
            fill={invTheme.fill}
            stroke={selectedNode === 'inv' ? '#38BDF8' : invTheme.stroke}
            strokeWidth={selectedNode === 'inv' ? '2.4' : '1.5'}
          />
          <text x="330" y="39" fill="#F1F5F9" fontSize="11" fontWeight="700">
            3-PHASE INVERTER
          </text>
          <text x="330" y="53" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            f_sw: {electrical.f_sw_khz}kHz • Rip: {electrical.dc_link_ripple_v.toFixed(1)}Vpp
          </text>
          <text x="330" y="86" fill={invTheme.text} fontSize="22" fontFamily="monospace" fontWeight="700">
            {thermal.t_inv_c.toFixed(1)}°C
          </text>
          <text x="438" y="82" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            Lim {lim.inv_crit}°C
          </text>
          <text x="330" y="114" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
            Q: {(thermal.q_inv_w / 1000).toFixed(2)}kW • Derate {frame.ml_agent.derate_pct.toFixed(0)}%
          </text>
        </g>

        {/* === NODE 3: PMSM TRACTION MOTOR === */}
        <g onClick={() => onSelectNode('motor')} className="cursor-pointer">
          <rect x="625" y="20" width="197" height="112" rx="7" fill="url(#motorGlow)" />
          <rect
            x="625"
            y="20"
            width="197"
            height="112"
            rx="7"
            fill={motorTheme.fill}
            stroke={selectedNode === 'motor' ? '#38BDF8' : motorTheme.stroke}
            strokeWidth={selectedNode === 'motor' ? '2.4' : '1.5'}
          />
          <text x="637" y="39" fill="#F1F5F9" fontSize="11" fontWeight="700">
            PMSM TRACTION MOTOR
          </text>
          <text x="637" y="53" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            {motor.rpm} RPM • {motor.torque_nm.toFixed(0)} Nm
          </text>
          <text x="637" y="86" fill={motorTheme.text} fontSize="22" fontFamily="monospace" fontWeight="700">
            {thermal.t_motor_c.toFixed(1)}°C
          </text>
          <text x="742" y="82" fill={motor.field_weakening ? '#FBBF24' : '#94A3B8'} fontSize="9" fontFamily="monospace">
            {motor.field_weakening ? 'FW ACTV' : 'MTPA'}
          </text>
          <text x="637" y="114" fill="#CBD5E1" fontSize="9.5" fontFamily="monospace">
            I_rms: {motor.i_rms_a.toFixed(0)}A • Q: {(thermal.q_motor_w / 1000).toFixed(2)}kW
          </text>
        </g>

        {/* === NODE 4: THERMAL LOOP (LIQUID GLYCOL vs FORCED AIR) === */}
        <g onClick={() => onSelectNode('cool')} className="cursor-pointer">
          <rect
            x="335"
            y="190"
            width="430"
            height="56"
            rx="7"
            fill={coolTheme.fill}
            stroke={selectedNode === 'cool' ? '#38BDF8' : coolTheme.stroke}
            strokeWidth={selectedNode === 'cool' ? '2.4' : '1.5'}
          />
          <text x="350" y="211" fill="#F1F5F9" fontSize="11" fontWeight="700">
            {preset.cooling_type === 'liquid' ? 'LIQUID GLYCOL COOLING LOOP' : 'FORCED-AIR FINNED COOLING (2W)'}
          </text>
          <text x="350" y="232" fill="#94A3B8" fontSize="10" fontFamily="monospace">
            {preset.cooling_type === 'liquid'
              ? `Flow: ${thermal.flow_lpm.toFixed(1)} L/min • In ${thermal.t_coolant_in_c.toFixed(1)}°C → Out ${thermal.t_coolant_out_c.toFixed(1)}°C`
              : `Airflow Eff: ${thermal.eff_flow_pct}% • Amb ${thermal.t_coolant_in_c.toFixed(1)}°C → Exhaust ${thermal.t_coolant_out_c.toFixed(1)}°C`}
          </text>
          <text x="688" y="224" fill={coolTheme.text} fontSize="17" fontFamily="monospace" fontWeight="700">
            ΔT {thermal.coolant_delta_t_c.toFixed(1)}°C
          </text>
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// 5. RC THERMAL INSPECTOR STRIP
// ============================================================================
function RcThermalInspector({ frame, preset, selectedNode }) {
  const { thermal } = frame;
  const lim = thermal.limits || preset.limits;

  const infoMap = {
    pack: {
      title: `HV Battery Pack (${preset.chemistry})`,
      rTh: thermal.r_pack_eff ?? preset.r_th_pack,
      cTh: preset.c_th_pack,
      qW: thermal.q_pack_w,
      dT: thermal.dt_pack_rate ?? 0,
      temp: thermal.t_pack_c,
      crit: lim.pack_crit
    },
    inv: {
      title: '3-Phase Traction Inverter',
      rTh: thermal.r_inv_eff ?? preset.r_th_inv,
      cTh: preset.c_th_inv,
      qW: thermal.q_inv_w,
      dT: thermal.dt_inv_rate ?? 0,
      temp: thermal.t_inv_c,
      crit: lim.inv_crit
    },
    motor: {
      title: 'PMSM Traction Motor',
      rTh: thermal.r_motor_eff ?? preset.r_th_motor,
      cTh: preset.c_th_motor,
      qW: thermal.q_motor_w,
      dT: thermal.dt_motor_rate ?? 0,
      temp: thermal.t_motor_c,
      crit: lim.motor_crit
    },
    cool: {
      title: preset.cooling_type === 'liquid' ? 'Liquid Glycol Loop' : 'Forced-Air Cooling',
      rTh: preset.r_th_inv,
      cTh: 950,
      qW: thermal.q_total_rejected_w ?? thermal.q_pack_w + thermal.q_inv_w + thermal.q_motor_w,
      dT: 0,
      temp: thermal.t_coolant_out_c,
      crit: 85
    }
  };

  const info = infoMap[selectedNode] || infoMap.inv;
  const ttlSec = info.dT > 0.06 ? Math.max(0, Math.round((info.crit - info.temp) / info.dT)) : null;

  return (
    <div className="bg-[#111827] border border-[#1E293B] rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Thermometer className="w-4 h-4 text-cyan-400" />
        <span className="text-xs font-semibold text-slate-300">RC Thermal Inspector:</span>
        <span className="text-xs font-mono text-cyan-300">{info.title}</span>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
        <span><span className="text-slate-500">R_th:</span> <span className="text-slate-200">{info.rTh.toFixed(4)} K/W</span></span>
        <span><span className="text-slate-500">C_th:</span> <span className="text-slate-200">{info.cTh} J/K</span></span>
        <span><span className="text-slate-500">Q_gen:</span> <span className="text-slate-200">{Math.round(info.qW)} W</span></span>
        <span>
          <span className="text-slate-500">dT/dt:</span>{' '}
          <span className={info.dT > 0.25 ? 'text-amber-400' : info.dT < -0.05 ? 'text-emerald-400' : 'text-slate-200'}>
            {info.dT >= 0 ? '+' : ''}{info.dT.toFixed(2)} °C/s
          </span>
        </span>
        <span>
          <span className="text-slate-500">TTL:</span>{' '}
          <span className={ttlSec !== null && ttlSec < 30 ? 'text-red-400 font-bold' : 'text-emerald-400'}>
            {ttlSec !== null ? `${ttlSec}s` : 'STABLE'}
          </span>
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// 6. DUAL 30-SECOND ROLLING SVG OSCILLOSCOPE CHARTS
// ============================================================================
function OscilloscopeCharts({ history, preset }) {
  const w = 440;
  const h = 152;
  const padL = 36;
  const padR = 10;
  const padT = 10;
  const padB = 18;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const lim = preset.limits;
  const maxTempY = Math.max(155, lim.motor_crit + 15);
  const minTempY = 20;

  const maxP = preset.peak_power_kw * 1.1;
  const minP = -preset.peak_power_kw * 0.55;

  const yPos = (val, minV, maxV) => padT + plotH - ((clamp(val, minV, maxV) - minV) / (maxV - minV)) * plotH;

  const makePath = (accessor, minV, maxV) => {
    if (history.length < 2) return '';
    return history
      .map((pt, idx) => {
        const x = padL + (idx / (HISTORY_LEN - 1)) * plotW;
        const y = yPos(accessor(pt), minV, maxV);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const zeroPowerY = yPos(0, minP, maxP);
  const triggerY = yPos(0.65, 0, 1);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      {/* CHART 1: THERMAL TRACES */}
      <div className="bg-[#111827] border border-[#1E293B] rounded-lg p-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Thermal Oscilloscope (30s)
          </span>
          <div className="flex items-center gap-2.5 text-[10px] font-mono">
            <span className="text-emerald-400">■ Pack</span>
            <span className="text-amber-400">■ Inverter</span>
            <span className="text-cyan-400">■ Motor</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto bg-[#090D16] rounded border border-[#1E293B]">
          {[30, 65, 100, 135].map((v) => {
            const y = yPos(v, minTempY, maxTempY);
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#172033" strokeWidth="1" />
                <text x={padL - 4} y={y + 3} textAnchor="end" fill="#64748B" fontSize="8.5" fontFamily="monospace">{v}°</text>
              </g>
            );
          })}
          {/* Inverter Warn & Crit Dashed Lines */}
          <line x1={padL} y1={yPos(lim.inv_warn, minTempY, maxTempY)} x2={w - padR} y2={yPos(lim.inv_warn, minTempY, maxTempY)} stroke="#F59E0B" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
          <line x1={padL} y1={yPos(lim.inv_crit, minTempY, maxTempY)} x2={w - padR} y2={yPos(lim.inv_crit, minTempY, maxTempY)} stroke="#EF4444" strokeWidth="1" strokeDasharray="4 4" opacity="0.7" />

          <path d={makePath((p) => p.thermal.t_pack_c, minTempY, maxTempY)} fill="none" stroke="#10B981" strokeWidth="1.7" />
          <path d={makePath((p) => p.thermal.t_motor_c, minTempY, maxTempY)} fill="none" stroke="#06B6D4" strokeWidth="1.8" />
          <path d={makePath((p) => p.thermal.t_inv_c, minTempY, maxTempY)} fill="none" stroke="#F59E0B" strokeWidth="2.1" />

          <text x={padL} y={h - 4} fill="#475569" fontSize="8" fontFamily="monospace">-30s</text>
          <text x={w - padR} y={h - 4} textAnchor="end" fill="#475569" fontSize="8" fontFamily="monospace">
            Inv Warn {lim.inv_warn}° / Crit {lim.inv_crit}°
          </text>
        </svg>
      </div>

      {/* CHART 2: POWER (WITH REGEN) & ML ANOMALY SCORE */}
      <div className="bg-[#111827] border border-[#1E293B] rounded-lg p-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Power (kW) & ML Anomaly Score
          </span>
          <div className="flex items-center gap-2.5 text-[10px] font-mono">
            <span className="text-cyan-400">■ Power (kW)</span>
            <span className="text-red-400">■ Anomaly (0-1)</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto bg-[#090D16] rounded border border-[#1E293B]">
          {/* Red Danger Zone above 0.65 */}
          <rect x={padL} y={padT} width={plotW} height={triggerY - padT} fill="rgba(239, 68, 68, 0.12)" />
          <line x1={padL} y1={triggerY} x2={w - padR} y2={triggerY} stroke="#EF4444" strokeWidth="1" strokeDasharray="4 3" opacity="0.8" />
          <text x={w - padR - 3} y={triggerY - 3} textAnchor="end" fill="#F87171" fontSize="8" fontFamily="monospace">
            ANOMALY 0.65
          </text>

          {/* Zero Power Reference Line (Regen dips below) */}
          <line x1={padL} y1={zeroPowerY} x2={w - padR} y2={zeroPowerY} stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
          <text x={padL - 4} y={zeroPowerY + 3} textAnchor="end" fill="#38BDF8" fontSize="8" fontFamily="monospace">0kW</text>

          {[0, 0.5, 1.0].map((v) => {
            const y = yPos(v, 0, 1);
            return (
              <g key={v}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#172033" strokeWidth="1" />
                <text x={padL - 4} y={y + 3} textAnchor="end" fill="#64748B" fontSize="8" fontFamily="monospace">{v.toFixed(1)}</text>
              </g>
            );
          })}

          <path d={makePath((p) => p.electrical.power_kw, minP, maxP)} fill="none" stroke="#06B6D4" strokeWidth="1.9" />
          <path d={makePath((p) => p.ml_agent.anomaly_score, 0, 1)} fill="none" stroke="#EF4444" strokeWidth="2.1" />

          <text x={padL} y={h - 4} fill="#475569" fontSize="8" fontFamily="monospace">-30s</text>
          <text x={w - padR} y={h - 4} textAnchor="end" fill="#475569" fontSize="8" fontFamily="monospace">
            Regen &lt; 0 kW | 10 Hz
          </text>
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// 7. CUSTOM EV SPEC BUILDER MODAL (v4)
// ============================================================================
function CustomEvModal({ isOpen, onClose, onCreate }) {
  const [form, setForm] = useState({
    name: 'Custom Performance EV',
    capacity_kwh: 60,
    v_nom: 400,
    peak_power_kw: 150,
    chemistry: 'LFP',
    cooling_type: 'liquid'
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const customPreset = buildCustomPreset(form);
    onCreate(customPreset);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-[#2D3B52] rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1E293B] bg-[#0D1320]">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-100">Custom EV Architecture Builder</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">Vehicle Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-[#090D16] border border-[#1E293B] rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-slate-400 mb-1">Pack (kWh)</label>
              <input
                type="number"
                step="0.1"
                min="1.5"
                max="150"
                value={form.capacity_kwh}
                onChange={(e) => setForm({ ...form, capacity_kwh: e.target.value })}
                className="w-full bg-[#090D16] border border-[#1E293B] rounded px-2.5 py-2 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Nominal (V)</label>
              <input
                type="number"
                min="36"
                max="900"
                value={form.v_nom}
                onChange={(e) => setForm({ ...form, v_nom: e.target.value })}
                className="w-full bg-[#090D16] border border-[#1E293B] rounded px-2.5 py-2 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Peak (kW)</label>
              <input
                type="number"
                min="2"
                max="450"
                value={form.peak_power_kw}
                onChange={(e) => setForm({ ...form, peak_power_kw: e.target.value })}
                className="w-full bg-[#090D16] border border-[#1E293B] rounded px-2.5 py-2 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-400 mb-1">Cell Chemistry</label>
              <select
                value={form.chemistry}
                onChange={(e) => setForm({ ...form, chemistry: e.target.value })}
                className="w-full bg-[#090D16] border border-[#1E293B] rounded px-2.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="LFP">LFP (Flat OCV)</option>
                <option value="NMC">NMC (Sloped OCV)</option>
                <option value="21700 Li-ion">21700 Li-ion</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Cooling Loop</label>
              <select
                value={form.cooling_type}
                onChange={(e) => setForm({ ...form, cooling_type: e.target.value })}
                className="w-full bg-[#090D16] border border-[#1E293B] rounded px-2.5 py-2 text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="liquid">Liquid Glycol</option>
                <option value="air">Forced-Air Finned</option>
              </select>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 bg-[#090D16] border border-[#1E293B] rounded p-2">
            Automatically derives Foster/Cauer <span className="font-mono text-cyan-300">R_th / C_th</span>, dynamic DCIR, torque envelope, and thermal warning limits.
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded bg-[#1E293B] text-slate-300 hover:bg-[#29374D]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold">
              Load Into Live Twin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 8. MAIN APPLICATION: VOLTTWIN v4.0
// ============================================================================
export default function App() {
  const [presets, setPresets] = useState(INITIAL_PRESETS);
  const [activePresetId, setActivePresetId] = useState('syros_ev_42');
  const activePreset = presets[activePresetId] || presets.syros_ev_42;

  const [controls, setControls] = useState({
    throttle_pct: 42,
    regen_pct: 0,
    f_sw_khz: 12,
    ambient_c: 34,
    coolant_flow_pct: 100,
    fault_inverter_short: false,
    fault_cell_imbalance: false,
    fault_coolant_block: false,
    agent_enabled: true
  });

  const [wsConnected, setWsConnected] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedNode, setSelectedNode] = useState('inv');
  const [labOpen, setLabOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);

  // 60s Guided Judge Demo State
  const [demoActive, setDemoActive] = useState(false);
  const [demoSec, setDemoSec] = useState(0);

  // Simulation state & rolling history
  const localStateRef = useRef(createInitialLocalState(INITIAL_PRESETS.syros_ev_42, 34));
  const [frame, setFrame] = useState(() => stepLocalPhysics(localStateRef.current, INITIAL_PRESETS.syros_ev_42, {
    throttle_pct: 42, regen_pct: 0, f_sw_khz: 12, ambient_c: 34, coolant_flow_pct: 100,
    fault_inverter_short: false, fault_cell_imbalance: false, fault_coolant_block: false, agent_enabled: true
  }).frame);
  const [history, setHistory] = useState(() => [frame]);

  const wsRef = useRef(null);
  const controlsRef = useRef(controls);
  const presetRef = useRef(activePreset);
  const isPausedRef = useRef(isPaused);

  useEffect(() => { controlsRef.current = controls; }, [controls]);
  useEffect(() => { presetRef.current = activePreset; }, [activePreset]);
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);

  const sendWs = useCallback((obj) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(obj));
    }
  }, []);

  // Connect to Python FastAPI + Scikit-Learn WebSocket
  const connectWebSocket = useCallback(() => {
    if (wsRef.current) {
      try { wsRef.current.close(); } catch {}
    }
    try {
      const ws = new WebSocket('ws://127.0.0.1:8000/ws/telemetry');
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(JSON.stringify({ type: 'preset', preset_id: presetRef.current.id }));
        ws.send(JSON.stringify({ type: 'control', payload: controlsRef.current }));
      };

      ws.onmessage = (evt) => {
        if (isPausedRef.current) return;
        try {
          const data = JSON.parse(evt.data);
          setFrame(data);
          setHistory((h) => {
            const next = [...h, data];
            return next.length > HISTORY_LEN ? next.slice(next.length - HISTORY_LEN) : next;
          });
        } catch {}
      };

      ws.onclose = () => setWsConnected(false);
      ws.onerror = () => setWsConnected(false);
    } catch {
      setWsConnected(false);
    }
  }, []);

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (wsRef.current) {
        try { wsRef.current.close(); } catch {}
      }
    };
  }, [connectWebSocket]);

  // Local 10 Hz Fallback Physics Loop (runs automatically whenever WS is disconnected)
  useEffect(() => {
    if (wsConnected || isPaused) return;
    const timer = setInterval(() => {
      const { nextState, frame: nextFrame } = stepLocalPhysics(localStateRef.current, presetRef.current, controlsRef.current, 0.1);
      localStateRef.current = nextState;
      setFrame(nextFrame);
      setHistory((h) => {
        const next = [...h, nextFrame];
        return next.length > HISTORY_LEN ? next.slice(next.length - HISTORY_LEN) : next;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [wsConnected, isPaused]);

  // Helper to update controls and sync to WS
  const updateControls = useCallback((patch) => {
    setControls((prev) => {
      const next = { ...prev, ...patch };
      sendWs({ type: 'control', payload: patch });
      return next;
    });
  }, [sendWs]);

  // Switch EV Preset
  const handleSelectPreset = (presetId) => {
    const chosen = presets[presetId];
    if (!chosen) return;
    setActivePresetId(presetId);
    localStateRef.current = createInitialLocalState(chosen, controls.ambient_c);
    setHistory([]);
    sendWs({ type: 'preset', preset_id: presetId });
  };

  // Create & Load Custom EV
  const handleCreateCustomEv = (customPreset) => {
    setPresets((prev) => ({ ...prev, [customPreset.id]: customPreset }));
    setActivePresetId(customPreset.id);
    localStateRef.current = createInitialLocalState(customPreset, controls.ambient_c);
    setHistory([]);
    sendWs({ type: 'custom_preset', payload: customPreset });
  };

  // Reset Nominal
  const handleReset = () => {
    setDemoActive(false);
    setDemoSec(0);
    const clean = {
      throttle_pct: 42,
      regen_pct: 0,
      f_sw_khz: 12,
      ambient_c: 34,
      coolant_flow_pct: 100,
      fault_inverter_short: false,
      fault_cell_imbalance: false,
      fault_coolant_block: false,
      agent_enabled: true
    };
    setControls(clean);
    localStateRef.current = createInitialLocalState(activePreset, 34);
    setHistory([]);
    sendWs({ type: 'reset' });
    sendWs({ type: 'control', payload: clean });
  };

  // 60-Second Guided Judge Demo Auto-Sequence
  useEffect(() => {
    if (!demoActive || isPaused) return;
    const interval = setInterval(() => {
      setDemoSec((s) => {
        const next = s + 1;
        if (next === 1) {
          updateControls({ throttle_pct: 48, regen_pct: 0, coolant_flow_pct: 100, fault_coolant_block: false, fault_inverter_short: false, fault_cell_imbalance: false, agent_enabled: true });
        } else if (next === 12) {
          updateControls({ throttle_pct: 0, regen_pct: 85 });
        } else if (next === 24) {
          updateControls({ throttle_pct: 92, regen_pct: 0, fault_coolant_block: true, agent_enabled: false });
          setSelectedNode('inv');
        } else if (next === 42) {
          updateControls({ agent_enabled: true });
        } else if (next >= 60) {
          setDemoActive(false);
          updateControls({ throttle_pct: 42, fault_coolant_block: false, agent_enabled: true });
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [demoActive, isPaused, updateControls]);

  const demoChapter = useMemo(() => {
    if (demoSec < 12) return { idx: 1, title: 'Ch 1: Nominal Cruise (0–12s)', desc: 'Balanced 10 Hz Foster/Cauer thermal steady-state with healthy ML anomaly baseline (<0.20).' };
    if (demoSec < 24) return { idx: 2, title: 'Ch 2: Hard Regenerative Braking (12–24s)', desc: 'Negative kW energy recovery reverses bus flow in cyan back into the HV pack.' };
    if (demoSec < 42) return { idx: 3, title: 'Ch 3: Coolant Blockage + High Load (Agent OFF)', desc: 'Inverter thermal runaway drives ML anomaly score above 0.65 without protection.' };
    return { idx: 4, title: 'Ch 4: Autonomous Protection Intervention (42–60s)', desc: 'Agent caps torque to 45%, boosts cooling to 120%, logs SAE DTCs, and stabilizes temperatures.' };
  }, [demoSec]);

  // Export JSON Work Order
  const handleExportJson = () => {
    const report = {
      platform: 'VoltTwin v4.0 — EV Powertrain Digital Twin',
      timestamp: new Date().toISOString(),
      engine_mode: wsConnected ? 'Python FastAPI + Scikit-Learn IsolationForest' : 'Local Browser 10Hz SIL Engine',
      vehicle: activePreset.name,
      active_dtcs: frame.ml_agent.active_dtcs,
      telemetry: frame
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VoltTwin_WorkOrder_${activePreset.id}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const { electrical, motor, thermal, ml_agent } = frame;

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-200 font-sans selection:bg-cyan-500/30">
      {/* ====================================================================
          TOP HEADER BAR (BRAND, WS STATUS, EV GARAGE SWITCHER, DEMO CONTROLS)
         ==================================================================== */}
      <header className="sticky top-0 z-30 bg-[#0B111E]/95 backdrop-blur border-b border-[#1E293B] px-3.5 py-2">
        <div className="max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand + Engine Connection Pill */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-[#111827] border border-cyan-500/50 flex items-center justify-center">
                <Zap className="w-4 h-4 text-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-white text-sm tracking-tight">VoltTwin</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#162033] text-cyan-300 border border-[#24344D]">v4.0 SCADA</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span
                className={`flex items-center gap-1.5 text-[10.5px] font-mono font-semibold px-2.5 py-1 rounded border ${
                  wsConnected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {wsConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                {wsConnected ? 'PYTHON ML LIVE (IsolationForest)' : 'LOCAL SIL ENGINE (OFFLINE FALLBACK)'}
              </span>
              {!wsConnected && (
                <button
                  onClick={connectWebSocket}
                  className="flex items-center gap-1 text-[10.5px] font-mono px-2 py-1 rounded bg-[#111827] hover:bg-[#1E293B] border border-[#29374D] text-slate-300 transition"
                  title="Reconnect to ws://127.0.0.1:8000/ws/telemetry"
                >
                  <RefreshCw className="w-3 h-3" /> Reconnect
                </button>
              )}
            </div>
          </div>

          {/* EV Garage Preset Switcher + Custom EV + Judge Demo + Playback */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-[#111827] border border-[#1E293B] rounded-md px-2 py-1">
              <Car className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <select
                value={activePresetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-100 focus:outline-none cursor-pointer pr-1"
              >
                {Object.values(presets).map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#111827] text-slate-100">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setCustomModalOpen(true)}
              className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Custom EV
            </button>

            <button
              onClick={() => {
                setDemoActive((v) => !v);
                setDemoSec(0);
              }}
              className={`flex items-center gap-1.5 text-xs font-mono font-semibold px-2.5 py-1.5 rounded-md border transition ${
                demoActive
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-[#111827] hover:bg-[#1E293B] text-slate-200 border-[#2D3B52]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {demoActive ? `DEMO ${demoSec}s/60s` : '60s Judge Demo'}
            </button>

            <button
              onClick={() => setIsPaused((p) => !p)}
              className="p-1.5 rounded-md bg-[#111827] hover:bg-[#1E293B] border border-[#1E293B] text-slate-300"
              title={isPaused ? 'Resume' : 'Pause'}
            >
              {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              onClick={handleReset}
              className="p-1.5 rounded-md bg-[#111827] hover:bg-[#1E293B] border border-[#1E293B] text-slate-300"
              title="Reset Nominal"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Guided 60s Judge Demo Banner */}
        {demoActive && (
          <div className="max-w-[1720px] mx-auto mt-2 bg-[#111827] border border-amber-500/40 rounded-md px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono font-bold text-amber-400">{demoChapter.title}</span>
              <span className="text-slate-300 hidden sm:inline">— {demoChapter.desc}</span>
            </div>
            <div className="w-40 h-2 bg-[#090D16] rounded-full overflow-hidden border border-[#1E293B]">
              <div className="h-full bg-amber-400 transition-all duration-300" style={{ width: `${(demoSec / 60) * 100}%` }} />
            </div>
          </div>
        )}
      </header>

      {/* ====================================================================
          TOP KPI TELEMETRY STRIP (5 MONOSPACE CARDS)
         ==================================================================== */}
      <div className="max-w-[1720px] mx-auto px-3.5 pt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <div className="bg-[#111827] border border-[#1E293B] rounded-lg px-3 py-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
            <span>Pack SoC & Bus</span>
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
            <span className="text-lg font-bold text-emerald-400">{electrical.soc_pct.toFixed(1)}%</span>
            <span className="text-xs text-slate-300">{electrical.v_pack_v.toFixed(1)} V</span>
          </div>
        </div>

        <div className="bg-[#111827] border border-[#1E293B] rounded-lg px-3 py-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
            <span>Live Power</span>
            <Zap className={`w-3.5 h-3.5 ${electrical.power_kw < 0 ? 'text-cyan-400' : 'text-amber-400'}`} />
          </div>
          <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
            <span className={`text-lg font-bold ${electrical.power_kw < 0 ? 'text-cyan-400' : 'text-slate-100'}`}>
              {electrical.power_kw.toFixed(1)} kW
            </span>
            <span className="text-xs text-slate-400">{electrical.i_pack_a.toFixed(0)} A</span>
          </div>
        </div>

        <div className="bg-[#111827] border border-[#1E293B] rounded-lg px-3 py-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
            <span>Motor RPM & Torque</span>
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
            <span className="text-lg font-bold text-slate-100">{motor.rpm}</span>
            <span className="text-xs text-cyan-300">{motor.torque_nm.toFixed(0)} Nm</span>
          </div>
        </div>

        <div className="bg-[#111827] border border-[#1E293B] rounded-lg px-3 py-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
            <span>ML Anomaly Score</span>
            <Activity className="w-3.5 h-3.5 text-red-400" />
          </div>
          <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
            <span className={`text-lg font-bold ${ml_agent.anomaly_score >= 0.65 ? 'text-red-400' : ml_agent.anomaly_score >= 0.45 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {ml_agent.anomaly_score.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-400">THR 0.65</span>
          </div>
        </div>

        <div className="bg-[#111827] border border-[#1E293B] rounded-lg px-3 py-2 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
            <span>Agent & Derate</span>
            {controls.agent_enabled ? <Shield className="w-3.5 h-3.5 text-emerald-400" /> : <ShieldOff className="w-3.5 h-3.5 text-red-400" />}
          </div>
          <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
            <span className={`text-xs font-bold truncate ${ml_agent.derate_pct > 0 ? 'text-amber-400' : controls.agent_enabled ? 'text-emerald-400' : 'text-red-400'}`}>
              {ml_agent.derate_pct > 0 ? `DERATE -${ml_agent.derate_pct.toFixed(0)}%` : controls.agent_enabled ? 'MONITORING' : 'BYPASSED'}
            </span>
            <span className="text-[10px] text-slate-400">{ml_agent.active_dtcs.length} DTC</span>
          </div>
        </div>
      </div>

      {/* ====================================================================
          MAIN WORKSPACE GRID (8 COLS TELEMETRY + 4 COLS CONTROLS & DTCs)
         ==================================================================== */}
      <main className="max-w-[1720px] mx-auto p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* === LEFT/CENTER STAGE (8 COLS) === */}
        <section className="lg:col-span-8 flex flex-col gap-3">
          <PowertrainSchematic
            frame={frame}
            preset={activePreset}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
          />

          <RcThermalInspector frame={frame} preset={activePreset} selectedNode={selectedNode} />

          <OscilloscopeCharts history={history} preset={activePreset} />

          {/* COLLAPSIBLE ECE DEEP LAB TELEMETRY DRAWER */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-lg overflow-hidden">
            <button
              onClick={() => setLabOpen((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-200 hover:bg-[#162033] transition"
            >
              <span className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-400" />
                ECE Deep Lab Telemetry (Battery • Inverter PWM • Motor • Thermal Parasitics)
              </span>
              {labOpen ? <ChevronUp className="w-4 h-4 text-cyan-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {labOpen && (
              <div className="p-3 border-t border-[#1E293B] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
                {/* 1. Battery Cell & Bus */}
                <div className="bg-[#090D16] border border-[#1E293B] rounded p-2.5 space-y-1">
                  <div className="text-[10px] font-sans font-bold uppercase text-emerald-400 mb-1">1. Battery Cell & Bus</div>
                  <div className="flex justify-between"><span className="text-slate-500">SoC / SoH:</span><span>{electrical.soc_pct.toFixed(1)}% / {electrical.soh_pct}%</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">V_ocv / V_pack:</span><span>{electrical.v_ocv_v.toFixed(1)}V / {electrical.v_pack_v.toFixed(1)}V</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Dynamic DCIR:</span><span>{electrical.dcir_mohm.toFixed(1)} mΩ</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Cell #47 ΔV:</span><span className={electrical.cell_delta_v_mv > 45 ? 'text-red-400 font-bold' : 'text-slate-200'}>{electrical.cell_delta_v_mv.toFixed(1)} mV</span></div>
                </div>

                {/* 2. Inverter Power Electronics */}
                <div className="bg-[#090D16] border border-[#1E293B] rounded p-2.5 space-y-1">
                  <div className="text-[10px] font-sans font-bold uppercase text-amber-400 mb-1">2. Inverter Power Elec.</div>
                  <div className="flex justify-between"><span className="text-slate-500">PWM f_sw:</span><span className="text-cyan-300">{electrical.f_sw_khz} kHz</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Cond / Sw Loss:</span><span>{Math.round(electrical.p_cond_inv_w ?? thermal.q_inv_w * 0.55)}W / {Math.round(electrical.p_sw_inv_w ?? thermal.q_inv_w * 0.45)}W</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">DC-Link Ripple:</span><span>{electrical.dc_link_ripple_v.toFixed(2)} Vpp</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Total Q_inv:</span><span>{(thermal.q_inv_w / 1000).toFixed(2)} kW</span></div>
                </div>

                {/* 3. Motor Electromechanics */}
                <div className="bg-[#090D16] border border-[#1E293B] rounded p-2.5 space-y-1">
                  <div className="text-[10px] font-sans font-bold uppercase text-cyan-400 mb-1">3. Motor Electromech.</div>
                  <div className="flex justify-between"><span className="text-slate-500">Torque:</span><span>{motor.torque_nm.toFixed(1)} Nm</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">3-Ph I_rms:</span><span>{motor.i_rms_a.toFixed(1)} A</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Back-EMF:</span><span>{motor.back_emf_v.toFixed(1)} V</span></div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mode:</span>
                    <span className={motor.field_weakening ? 'text-amber-300 font-bold' : 'text-emerald-400'}>
                      {motor.field_weakening ? 'FIELD WEAKENING' : 'MTPA NOMINAL'}
                    </span>
                  </div>
                </div>

                {/* 4. Thermal & Parasitics */}
                <div className="bg-[#090D16] border border-[#1E293B] rounded p-2.5 space-y-1">
                  <div className="text-[10px] font-sans font-bold uppercase text-sky-400 mb-1">4. Thermal & Parasitics</div>
                  <div className="flex justify-between"><span className="text-slate-500">In / Out Temp:</span><span>{thermal.t_coolant_in_c.toFixed(1)}° / {thermal.t_coolant_out_c.toFixed(1)}°C</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Coolant ΔT:</span><span>{thermal.coolant_delta_t_c.toFixed(2)} °C</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Heat Rejected:</span><span>{((thermal.q_total_rejected_w ?? (thermal.q_pack_w + thermal.q_inv_w + thermal.q_motor_w)) / 1000).toFixed(2)} kW</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Aux Pump/Fan:</span><span>{thermal.aux_cooling_w.toFixed(0)} W</span></div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* === RIGHT COLUMN: CONTROLS, FAULT INJECTION & SAE DTC PANEL (4 COLS) === */}
        <aside className="lg:col-span-4 flex flex-col gap-3">
          {/* 1. DRIVE, PWM & FAULT INJECTION CONSOLE */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-lg p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Dyno & Fault-Injection Console
                </h2>
              </div>
              <button
                onClick={handleReset}
                className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-[#1E293B] hover:bg-[#29374D] text-emerald-400 transition"
              >
                Reset Nominal
              </button>
            </div>

            {/* Sliders */}
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <span className="text-slate-300">Throttle Demand</span>
                  <span className="text-emerald-400 font-bold">{controls.throttle_pct}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={controls.throttle_pct}
                  onChange={(e) => updateControls({ throttle_pct: Number(e.target.value), regen_pct: 0 })}
                  className="w-full accent-emerald-400 h-1.5 bg-[#1E293B] rounded cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <span className="text-slate-300">Regenerative Braking</span>
                  <span className={controls.regen_pct > 0 ? 'text-cyan-400 font-bold' : 'text-slate-500'}>
                    {controls.regen_pct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={controls.regen_pct}
                  onChange={(e) => updateControls({ regen_pct: Number(e.target.value), throttle_pct: Number(e.target.value) > 0 ? 0 : controls.throttle_pct })}
                  className="w-full accent-cyan-400 h-1.5 bg-[#1E293B] rounded cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <span className="text-slate-300">PWM Switching Freq (f_sw)</span>
                  <span className="text-amber-300 font-bold">{controls.f_sw_khz} kHz</span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="24"
                  step="1"
                  value={controls.f_sw_khz}
                  onChange={(e) => updateControls({ f_sw_khz: Number(e.target.value) })}
                  className="w-full accent-amber-400 h-1.5 bg-[#1E293B] rounded cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex justify-between font-mono text-[11px] mb-1">
                    <span className="text-slate-400">Ambient</span>
                    <span className="text-slate-200">{controls.ambient_c}°C</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="50"
                    value={controls.ambient_c}
                    onChange={(e) => updateControls({ ambient_c: Number(e.target.value) })}
                    className="w-full accent-slate-400 h-1.5 bg-[#1E293B] rounded cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[11px] mb-1">
                    <span className="text-slate-400">{activePreset.cooling_type === 'liquid' ? 'Coolant' : 'Airflow'}</span>
                    <span className="text-sky-300">{controls.coolant_flow_pct}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={controls.coolant_flow_pct}
                    onChange={(e) => updateControls({ coolant_flow_pct: Number(e.target.value) })}
                    className="w-full accent-sky-400 h-1.5 bg-[#1E293B] rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Fault Injection Toggles */}
            <div className="pt-2 border-t border-[#1E293B]">
              <div className="text-[10px] font-mono uppercase text-slate-400 mb-2">Hardware Fault Injection</div>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { key: 'fault_inverter_short', label: 'Inverter IGBT Short', code: 'P0A78' },
                  { key: 'fault_cell_imbalance', label: 'Cell #47 Imbalance', code: 'P0A80' },
                  { key: 'fault_coolant_block', label: 'Coolant Blockage', code: 'P2600' }
                ].map((f) => {
                  const active = controls[f.key];
                  return (
                    <button
                      key={f.key}
                      onClick={() => updateControls({ [f.key]: !active })}
                      className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs font-mono transition ${
                        active
                          ? 'bg-red-500/20 border-red-500/60 text-red-300 font-bold'
                          : 'bg-[#090D16] border-[#1E293B] text-slate-300 hover:border-[#334155]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Flame className={`w-3.5 h-3.5 ${active ? 'text-red-400' : 'text-slate-500'}`} />
                        {f.label}
                      </span>
                      <span className="text-[10px] opacity-80">{active ? `INJECTED (${f.code})` : 'OFF'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. AUTONOMOUS PROTECTION AGENT & SAE DTC WORK ORDERS */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-lg p-3.5 flex flex-col gap-3 flex-1">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#1E293B]">
              <div className="flex items-center gap-2">
                {controls.agent_enabled ? <Shield className="w-4 h-4 text-emerald-400" /> : <ShieldOff className="w-4 h-4 text-red-400" />}
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Autonomous Protection Agent
                </span>
              </div>
              <button
                onClick={() => updateControls({ agent_enabled: !controls.agent_enabled })}
                className={`text-[11px] font-mono font-bold px-3 py-1 rounded-md border transition ${
                  controls.agent_enabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-red-500/20 text-red-300 border-red-500/50'
                }`}
              >
                {controls.agent_enabled ? 'ON (ACTIVE)' : 'OFF (MANUAL)'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  SAE DTC Diagnostics & Work Order
                </span>
              </div>
              <button
                onClick={handleExportJson}
                className="flex items-center gap-1 text-[10.5px] font-mono px-2.5 py-1 rounded bg-[#162033] hover:bg-[#1E293B] border border-[#29374D] text-cyan-300 transition"
              >
                <Download className="w-3 h-3" /> Export JSON
              </button>
            </div>

            {ml_agent.active_dtcs.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {ml_agent.active_dtcs.map((dtc) => (
                  <div key={dtc.code} className="bg-red-500/10 border border-red-500/35 rounded-md p-2.5 text-xs">
                    <div className="flex items-center justify-between font-mono mb-1">
                      <span className="px-1.5 py-0.5 rounded bg-red-500/25 text-red-300 font-bold">DTC {dtc.code}</span>
                      <span className={`text-[10px] font-bold ${dtc.severity === 'CRITICAL' ? 'text-red-400' : 'text-amber-300'}`}>
                        {dtc.severity}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-100">{dtc.subsystem}</div>
                    <div className="text-[11px] text-cyan-300 mt-0.5">Action: {dtc.action}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-[#090D16] border border-[#1E293B] rounded-md p-3 text-xs font-mono text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>No active SAE DTCs. Powertrain within nominal envelope.</span>
              </div>
            )}

            <div className="mt-auto pt-2 border-t border-[#1E293B] flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>ML: {ml_agent.engine}</span>
              <span>{activePreset.category}</span>
            </div>
          </div>
        </aside>
      </main>

      <CustomEvModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onCreate={handleCreateCustomEv}
      />
    </div>
  );
}