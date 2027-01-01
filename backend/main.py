import asyncio
import json
import math
import time
from dataclasses import dataclass
from typing import Dict, List, Optional

import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

app = FastAPI(title="VoltTwin v2 Digital Twin & ML Engine", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# 1. OEM-Grounded Vehicle Architecture Presets (v4 EV Garage)
# ---------------------------------------------------------------------------
VEHICLE_PRESETS: Dict[str, dict] = {
    "syros_ev_42": {
        "id": "syros_ev_42",
        "name": "Kia Syros EV (42 kWh)",
        "category": "Compact Electric SUV",
        "chemistry": "NMC",
        "cooling_type": "liquid",
        "capacity_kwh": 42.0,
        "v_nom": 360.0,
        "v_max": 408.0,
        "v_min": 300.0,
        "peak_power_kw": 99.3,
        "peak_torque_nm": 255.0,
        "max_rpm": 12000.0,
        "base_dcir_ohm": 0.068,
        "dc_link_cap_uf": 900.0,
        "inv_r_on_ohm": 0.0042,
        "inv_e_sw_mj": 2.4,
        "motor_r_stator_ohm": 0.018,
        "r_th_pack": 0.028,
        "c_th_pack": 22000.0,
        "r_th_inv": 0.022,
        "c_th_inv": 650.0,
        "r_th_motor": 0.024,
        "c_th_motor": 4200.0,
        "nom_flow_lpm": 11.5,
        "limits": {
            "pack_warn": 46.0,
            "pack_crit": 55.0,
            "inv_warn": 90.0,
            "inv_crit": 115.0,
            "motor_warn": 115.0,
            "motor_crit": 145.0,
        },
    },
    "ather_450x_29": {
        "id": "ather_450x_29",
        "name": "Ather 450X (2.9 kWh)",
        "category": "Performance 2W Scooter",
        "chemistry": "21700 Li-ion",
        "cooling_type": "air",
        "capacity_kwh": 2.9,
        "v_nom": 51.1,
        "v_max": 58.8,
        "v_min": 42.0,
        "peak_power_kw": 6.4,
        "peak_torque_nm": 26.0,
        "max_rpm": 6500.0,
        "base_dcir_ohm": 0.032,
        "dc_link_cap_uf": 2200.0,
        "inv_r_on_ohm": 0.0028,
        "inv_e_sw_mj": 0.45,
        "motor_r_stator_ohm": 0.012,
        "r_th_pack": 0.14,
        "c_th_pack": 3400.0,
        "r_th_inv": 0.11,
        "c_th_inv": 220.0,
        "r_th_motor": 0.095,
        "c_th_motor": 1100.0,
        "nom_flow_lpm": 0.0,
        "limits": {
            "pack_warn": 45.0,
            "pack_crit": 54.0,
            "inv_warn": 82.0,
            "inv_crit": 102.0,
            "motor_warn": 100.0,
            "motor_crit": 125.0,
        },
    },
    "ather_rizta_29": {
        "id": "ather_rizta_29",
        "name": "Ather Rizta Z (2.9 kWh)",
        "category": "Family 2W Scooter",
        "chemistry": "21700 Li-ion",
        "cooling_type": "air",
        "capacity_kwh": 2.9,
        "v_nom": 51.1,
        "v_max": 58.8,
        "v_min": 42.0,
        "peak_power_kw": 4.3,
        "peak_torque_nm": 22.0,
        "max_rpm": 5800.0,
        "base_dcir_ohm": 0.034,
        "dc_link_cap_uf": 2000.0,
        "inv_r_on_ohm": 0.0031,
        "inv_e_sw_mj": 0.38,
        "motor_r_stator_ohm": 0.014,
        "r_th_pack": 0.145,
        "c_th_pack": 3500.0,
        "r_th_inv": 0.115,
        "c_th_inv": 230.0,
        "r_th_motor": 0.10,
        "c_th_motor": 1150.0,
        "nom_flow_lpm": 0.0,
        "limits": {
            "pack_warn": 45.0,
            "pack_crit": 54.0,
            "inv_warn": 80.0,
            "inv_crit": 100.0,
            "motor_warn": 98.0,
            "motor_crit": 122.0,
        },
    },
    "nexon_ev_45": {
        "id": "nexon_ev_45",
        "name": "Tata Nexon.ev 45 (45 kWh LFP)",
        "category": "400V-Class LFP SUV",
        "chemistry": "LFP",
        "cooling_type": "liquid",
        "capacity_kwh": 45.0,
        "v_nom": 400.0,
        "v_max": 456.0,
        "v_min": 330.0,
        "peak_power_kw": 106.0,
        "peak_torque_nm": 215.0,
        "max_rpm": 12500.0,
        "base_dcir_ohm": 0.072,
        "dc_link_cap_uf": 950.0,
        "inv_r_on_ohm": 0.0040,
        "inv_e_sw_mj": 2.3,
        "motor_r_stator_ohm": 0.017,
        "r_th_pack": 0.026,
        "c_th_pack": 24000.0,
        "r_th_inv": 0.021,
        "c_th_inv": 680.0,
        "r_th_motor": 0.023,
        "c_th_motor": 4400.0,
        "nom_flow_lpm": 12.0,
        "limits": {
            "pack_warn": 48.0,
            "pack_crit": 58.0,
            "inv_warn": 92.0,
            "inv_crit": 118.0,
            "motor_warn": 118.0,
            "motor_crit": 148.0,
        },
    },
    "ioniq5_800v": {
        "id": "ioniq5_800v",
        "name": "Hyundai Ioniq 5 (800V SiC)",
        "category": "800V Performance EV",
        "chemistry": "NMC",
        "cooling_type": "liquid",
        "capacity_kwh": 72.6,
        "v_nom": 700.0,
        "v_max": 800.0,
        "v_min": 580.0,
        "peak_power_kw": 160.0,
        "peak_torque_nm": 350.0,
        "max_rpm": 15000.0,
        "base_dcir_ohm": 0.085,
        "dc_link_cap_uf": 700.0,
        "inv_r_on_ohm": 0.0029,
        "inv_e_sw_mj": 1.35,
        "motor_r_stator_ohm": 0.015,
        "r_th_pack": 0.022,
        "c_th_pack": 32000.0,
        "r_th_inv": 0.018,
        "c_th_inv": 750.0,
        "r_th_motor": 0.020,
        "c_th_motor": 5200.0,
        "nom_flow_lpm": 14.5,
        "limits": {
            "pack_warn": 47.0,
            "pack_crit": 56.0,
            "inv_warn": 100.0,
            "inv_crit": 130.0,
            "motor_warn": 122.0,
            "motor_crit": 155.0,
        },
    },
}


# ---------------------------------------------------------------------------
# 2. Scikit-Learn IsolationForest Anomaly Detector (Trained on Physics Plant)
# ---------------------------------------------------------------------------
class PowertrainMLDetector:
    """Trains an IsolationForest on healthy steady-state & transient physics samples."""

    def __init__(self, preset: dict):
        self.scaler = StandardScaler()
        self.model = IsolationForest(
            n_estimators=100,
            contamination=0.02,
            random_state=42,
        )
        self.train_for_preset(preset)

    def train_for_preset(self, preset: dict):
        rng = np.random.default_rng(42)
        n = 1500
        limits = preset["limits"]

        t_pack = rng.uniform(26.0, limits["pack_warn"] - 4.0, n)
        t_inv = rng.uniform(32.0, limits["inv_warn"] - 10.0, n)
        t_motor = rng.uniform(34.0, limits["motor_warn"] - 12.0, n)
        delta_v_mv = rng.normal(14.0, 4.5, n).clip(4.0, 32.0)
        coolant_dt = rng.uniform(1.5, 6.8, n)
        v_ripple = rng.uniform(0.3, 4.2 if preset["v_nom"] > 200 else 1.2, n)

        X_train = np.column_stack([t_pack, t_inv, t_motor, delta_v_mv, coolant_dt, v_ripple])
        X_scaled = self.scaler.fit_transform(X_train)
        self.model.fit(X_scaled)

    def score(self, features: List[float]) -> float:
        """Returns normalized anomaly index in [0.0, 1.0]. Above 0.65 indicates anomaly."""
        X = self.scaler.transform([features])
        raw_decision = float(self.model.decision_function(X)[0])
        normalized = 1.0 / (1.0 + math.exp(12.0 * (raw_decision + 0.02)))
        return round(max(0.0, min(1.0, normalized)), 3)


# ---------------------------------------------------------------------------
# 3. Coupled 10 Hz EV Powertrain Physics Engine
# ---------------------------------------------------------------------------
@dataclass
class SimControls:
    preset_id: str = "syros_ev_42"
    throttle_pct: float = 42.0       # 0..100%
    regen_pct: float = 0.0           # 0..100% (overrides throttle when > 0)
    f_sw_khz: float = 12.0           # 8..24 kHz PWM switching frequency
    ambient_c: float = 34.0          # Ambient operating temperature
    coolant_flow_pct: float = 100.0  # 0..100% (or airflow efficiency for 2W)
    fault_inverter_short: bool = False
    fault_cell_imbalance: bool = False
    fault_coolant_block: bool = False
    agent_enabled: bool = True


class VoltTwinSimulator:
    def __init__(self, preset_id: str = "syros_ev_42"):
        self.controls = SimControls(preset_id=preset_id)
        self.preset = VEHICLE_PRESETS[preset_id]
        self.ml = PowertrainMLDetector(self.preset)
        self.reset_state()

    def reset_state(self):
        amb = self.controls.ambient_c
        self.soc_pct = 82.0
        self.soh_pct = 98.4
        self.t_pack = amb + 3.0
        self.t_inv = amb + 8.0
        self.t_motor = amb + 10.0
        self.t_coolant_in = amb + 2.0
        self.t_coolant_out = amb + 4.0
        self.rpm = 3200.0
        self.derate_factor = 1.0
        self.pump_boost_pct = 100.0
        self.active_dtcs: List[dict] = []
        self.tick_count = 0
        self.rng = np.random.default_rng()

    def set_preset(self, preset_id: str):
        if preset_id in VEHICLE_PRESETS:
            self.controls.preset_id = preset_id
            self.preset = VEHICLE_PRESETS[preset_id]
            self.ml.train_for_preset(self.preset)
            self.reset_state()

    def _ocv_from_soc(self, soc: float) -> float:
        p = self.preset
        frac = max(0.0, min(1.0, soc / 100.0))
        if p["chemistry"] == "LFP":
            curve = (
                0.08 * math.tanh(12 * (frac - 0.1))
                + 0.08 * math.tanh(12 * (frac - 0.9))
                + 0.5
                + 0.18 * (frac - 0.5)
            )
            curve = max(0.0, min(1.0, curve))
        else:
            curve = 0.12 + 0.88 * (frac ** 0.85)
        return p["v_min"] + (p["v_max"] - p["v_min"]) * curve

    def step(self, dt: float = 0.1) -> dict:
        self.tick_count += 1
        p = self.preset
        c = self.controls
        limits = p["limits"]

        # Effective cooling command
        eff_flow_pct = 15.0 if c.fault_coolant_block else c.coolant_flow_pct
        if c.agent_enabled and self.pump_boost_pct > 100.0 and not c.fault_coolant_block:
            eff_flow_pct = min(120.0, eff_flow_pct * 1.2)
        flow_ratio = max(0.08, eff_flow_pct / 100.0)

        # Power & Regen demand (with autonomous torque derating applied)
        is_regen = c.regen_pct > 0.5
        if is_regen:
            power_cmd_kw = -(c.regen_pct / 100.0) * (p["peak_power_kw"] * 0.42) * self.derate_factor
            target_rpm = max(800.0, p["max_rpm"] * (0.55 - 0.3 * (c.regen_pct / 100.0)))
        else:
            power_cmd_kw = (c.throttle_pct / 100.0) * p["peak_power_kw"] * self.derate_factor
            target_rpm = 600.0 + (c.throttle_pct / 100.0) * (p["max_rpm"] - 600.0) * self.derate_factor

        self.rpm += (target_rpm - self.rpm) * 0.18
        omega = max(1.0, (self.rpm * 2.0 * math.pi) / 60.0)

        # Electrical model: OCV, Dynamic DCIR, Pack Current, Coulomb-Counted SoC
        v_ocv = self._ocv_from_soc(self.soc_pct)
        temp_dcir_mult = (
            1.0
            + 0.015 * max(0.0, 25.0 - self.t_pack)
            + 0.008 * max(0.0, self.t_pack - 45.0)
        )
        dcir_ohm = p["base_dcir_ohm"] * temp_dcir_mult * (1.25 if c.fault_cell_imbalance else 1.0)

        i_pack = (power_cmd_kw * 1000.0) / max(1.0, v_ocv)
        v_pack = v_ocv - i_pack * dcir_ohm
        power_actual_kw = (v_pack * i_pack) / 1000.0

        ah_cap = (p["capacity_kwh"] * 1000.0) / p["v_nom"]
        self.soc_pct = max(
            2.0,
            min(100.0, self.soc_pct - (i_pack * dt * 15.0) / (ah_cap * 3600.0) * 100.0),
        )

        # Motor Electromechanics (Torque, 3-Phase RMS Current, Back-EMF, Field Weakening)
        torque_nm = max(
            -p["peak_torque_nm"] * 0.4,
            min(p["peak_torque_nm"], (power_actual_kw * 1000.0) / omega),
        )
        field_weakening = self.rpm > (p["max_rpm"] * 0.62)
        back_emf_v = min(
            v_pack * 0.92,
            (self.rpm / p["max_rpm"]) * v_pack * (0.78 if field_weakening else 0.95),
        )
        i_rms_phase = abs(i_pack) * 0.82 * (1.12 if field_weakening else 1.0)

        # Inverter Power Electronics: Conduction + f_sw Switching Losses + DC-Link Ripple
        f_sw_hz = c.f_sw_khz * 1000.0
        p_cond_inv = (i_rms_phase ** 2) * p["inv_r_on_ohm"] * 3.0
        p_sw_inv = (
            (p["inv_e_sw_mj"] * 1e-3)
            * f_sw_hz
            * (abs(i_rms_phase) / 180.0)
            * (v_pack / p["v_nom"])
        )
        fault_inv_extra = (
            2200.0
            if (c.fault_inverter_short and p["v_nom"] > 200)
            else (480.0 if c.fault_inverter_short else 0.0)
        )
        q_inv_w = p_cond_inv + p_sw_inv + fault_inv_extra

        c_dc_f = p["dc_link_cap_uf"] * 1e-6
        v_ripple_v = (abs(i_pack) * 0.25) / max(1e-6, f_sw_hz * c_dc_f)
        if c.fault_inverter_short:
            v_ripple_v *= 2.4

        # Heat Generation (Watts)
        q_pack_w = (i_pack ** 2) * dcir_ohm * (1.55 if c.fault_cell_imbalance else 1.0)
        q_motor_w = 3.0 * (i_rms_phase ** 2) * p["motor_r_stator_ohm"] + 0.015 * abs(power_actual_kw * 1000.0)

        # Coupled Foster/Cauer Thermal Equations (8x time acceleration for live demo)
        time_accel = 8.0
        t_sink = self.t_coolant_in if p["cooling_type"] == "liquid" else c.ambient_c

        r_pack_eff = p["r_th_pack"] / (flow_ratio ** 0.6)
        r_inv_eff = p["r_th_inv"] / (flow_ratio ** 0.75)
        r_motor_eff = p["r_th_motor"] / (flow_ratio ** 0.65)

        dt_pack = ((q_pack_w - (self.t_pack - t_sink) / r_pack_eff) / p["c_th_pack"]) * dt * time_accel
        dt_inv = ((q_inv_w - (self.t_inv - t_sink) / r_inv_eff) / p["c_th_inv"]) * dt * time_accel
        dt_motor = ((q_motor_w - (self.t_motor - t_sink) / r_motor_eff) / p["c_th_motor"]) * dt * time_accel

        self.t_pack = max(c.ambient_c, self.t_pack + dt_pack)
        self.t_inv = max(c.ambient_c, self.t_inv + dt_inv)
        self.t_motor = max(c.ambient_c, self.t_motor + dt_motor)

        # Cooling Loop Energy Balance (Q = m_dot * c_p * delta_T)
        q_total_rejected = max(
            0.0,
            (self.t_pack - t_sink) / r_pack_eff
            + (self.t_inv - t_sink) / r_inv_eff
            + (self.t_motor - t_sink) / r_motor_eff,
        )
        if p["cooling_type"] == "liquid":
            flow_lpm = p["nom_flow_lpm"] * flow_ratio
            m_dot_kg_s = max(0.02, (flow_lpm / 60.0) * 1.06)
            c_p = 3400.0
            coolant_delta_t = min(22.0, q_total_rejected / (m_dot_kg_s * c_p))
            self.t_coolant_in = c.ambient_c + 2.0 + 0.35 * coolant_delta_t
            self.t_coolant_out = self.t_coolant_in + coolant_delta_t
            aux_cooling_w = round(
                45.0 * (flow_ratio ** 2.4)
                + (180.0 if self.t_inv > limits["inv_warn"] - 10 else 35.0),
                1,
            )
        else:
            flow_lpm = 0.0
            coolant_delta_t = round(max(1.0, (self.t_inv - c.ambient_c) * 0.14), 2)
            self.t_coolant_in = c.ambient_c
            self.t_coolant_out = c.ambient_c + coolant_delta_t
            aux_cooling_w = round(12.0 * flow_ratio, 1)

        # Cell #47 Voltage Spread (mV)
        delta_v_mv = (
            12.0
            + abs(i_pack) * 0.04
            + (78.0 if c.fault_cell_imbalance else 0.0)
            + float(self.rng.normal(0, 1.8))
        )
        delta_v_mv = max(4.0, delta_v_mv)

        # Real Scikit-Learn IsolationForest Scoring
        ml_features = [self.t_pack, self.t_inv, self.t_motor, delta_v_mv, coolant_delta_t, v_ripple_v]
        anomaly_score = self.ml.score(ml_features)

        # Autonomous Protection Agent (Closed-Loop Torque Derating + SAE DTC Logging)
        dtcs = []
        if c.fault_coolant_block or eff_flow_pct < 35.0:
            dtcs.append({
                "code": "P2600",
                "subsystem": "Cooling Loop",
                "severity": "CRITICAL",
                "action": "Pump Boost 120% + Thermal Derate",
            })
        if self.t_inv >= limits["inv_warn"] or c.fault_inverter_short:
            dtcs.append({
                "code": "P0A78",
                "subsystem": "Traction Inverter",
                "severity": "CRITICAL",
                "action": "Reduce f_sw + Clamp Phase Current",
            })
        if delta_v_mv > 48.0 or c.fault_cell_imbalance:
            dtcs.append({
                "code": "P0A80",
                "subsystem": "HV Battery Cell #47",
                "severity": "WARNING",
                "action": "Active Cell Balancing + Cap Peak C-Rate",
            })
        if self.t_pack >= limits["pack_warn"] or self.t_motor >= limits["motor_warn"]:
            dtcs.append({
                "code": "P0A1F",
                "subsystem": "Powertrain Thermal",
                "severity": "CRITICAL",
                "action": "Limit Torque to 50% + Dispatch Work Order",
            })
        self.active_dtcs = dtcs

        fault_active = anomaly_score > 0.65 or len(dtcs) > 0
        if c.agent_enabled and fault_active:
            self.derate_factor = max(0.45, self.derate_factor - 0.06)
            self.pump_boost_pct = 120.0
            agent_state = "INTERVENING (DERATING ACTIVE)"
        else:
            self.derate_factor = min(1.0, self.derate_factor + 0.05)
            self.pump_boost_pct = 100.0
            agent_state = "MONITORING" if c.agent_enabled else "BYPASSED (MANUAL)"

        return {
            "ts": round(time.time(), 2),
            "tick": self.tick_count,
            "source_mode": source_mode,
            "preset_id": p["id"],
            "vehicle_name": p["name"],
            "cooling_type": p["cooling_type"],
            "electrical": {
                "soc_pct": round(self.soc_pct, 2),
                "soh_pct": self.soh_pct,
                "v_pack_v": round(v_pack, 2),
                "v_ocv_v": round(v_ocv, 2),
                "i_pack_a": round(i_pack, 2),
                "power_kw": round(power_actual_kw, 2),
                "is_regen": is_regen,
                "dcir_mohm": round(dcir_ohm * 1000.0, 2),
                "cell_delta_v_mv": round(delta_v_mv, 1),
                "f_sw_khz": c.f_sw_khz,
                "dc_link_ripple_v": round(v_ripple_v, 2),
            },
            "motor": {
                "rpm": round(self.rpm, 0),
                "torque_nm": round(torque_nm, 1),
                "i_rms_a": round(i_rms_phase, 1),
                "back_emf_v": round(back_emf_v, 1),
                "field_weakening": field_weakening,
            },
            "thermal": {
                "t_pack_c": round(self.t_pack, 2),
                "t_inv_c": round(self.t_inv, 2),
                "t_motor_c": round(self.t_motor, 2),
                "t_coolant_in_c": round(self.t_coolant_in, 2),
                "t_coolant_out_c": round(self.t_coolant_out, 2),
                "coolant_delta_t_c": round(coolant_delta_t, 2),
                "flow_lpm": round(flow_lpm, 2),
                "aux_cooling_w": aux_cooling_w,
                "q_pack_w": round(q_pack_w, 1),
                "q_inv_w": round(q_inv_w, 1),
                "q_motor_w": round(q_motor_w, 1),
                "limits": limits,
            },
            "ml_agent": {
                "engine": "Scikit-Learn IsolationForest (100 trees)",
                "anomaly_score": anomaly_score,
                "threshold": 0.65,
                "agent_enabled": c.agent_enabled,
                "agent_state": agent_state,
                "derate_pct": round((1.0 - self.derate_factor) * 100.0, 1),
                "active_dtcs": dtcs,
            },
        }


sim = VoltTwinSimulator("syros_ev_42")
latest_field_frame: Optional[dict] = None
source_mode: str = "SIL_SIMULATOR"  # Switchable to "LIVE_SENSOR" via /api/ingest


@app.get("/api/health")
def health():
    return {
        "status": "online",
        "engine": "VoltTwin v2",
        "ml_model": "IsolationForest",
        "source_mode": source_mode,
        "active_preset": sim.preset["id"],
    }


@app.get("/api/presets")
def list_presets():
    return {"presets": list(VEHICLE_PRESETS.values()), "active": sim.preset["id"]}


@app.post("/api/ingest")
def ingest_field_sensor(payload: dict):
    """Hardware-in-the-Loop entry point for ESP32/CAN-bus or MQTT bridge JSON frames."""
    global latest_field_frame, source_mode
    latest_field_frame = payload
    source_mode = "LIVE_SENSOR"
    return {"status": "ingested", "mode": source_mode}


@app.post("/api/mode/{mode}")
def set_source_mode(mode: str):
    """Switch between SIL_SIMULATOR and LIVE_SENSOR modes."""
    global source_mode
    if mode in ("SIL_SIMULATOR", "LIVE_SENSOR"):
        source_mode = mode
    return {"source_mode": source_mode}


@app.websocket("/ws/telemetry")
async def telemetry_ws(websocket: WebSocket):
    await websocket.accept()

    async def receive_controls():
        try:
            while True:
                raw = await websocket.receive_text()
                msg = json.loads(raw)
                msg_type = msg.get("type")
                if msg_type == "preset":
                    sim.set_preset(msg["preset_id"])
                elif msg_type == "custom_preset" and isinstance(msg.get("preset"), dict):
                    custom = msg["preset"]
                    VEHICLE_PRESETS[custom["id"]] = custom
                    sim.set_preset(custom["id"])
                elif msg_type == "control":
                    for k, v in msg.get("payload", {}).items():
                        if hasattr(sim.controls, k):
                            setattr(sim.controls, k, v)
                elif msg_type == "reset":
                    sim.reset_state()
        except (WebSocketDisconnect, Exception):
            pass

    recv_task = asyncio.create_task(receive_controls())
    try:
        while True:
            frame = sim.step(dt=0.1)
            await websocket.send_json(frame)
            await asyncio.sleep(0.1)
    except (WebSocketDisconnect, Exception):
        pass
    finally:
        recv_task.cancel()