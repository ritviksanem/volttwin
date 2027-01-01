# VoltTwin v6.0 — EV Powertrain Digital Twin & Autonomous Fault-Isolation Engine

**CMRIT Internal Hackathon 2027** • Theme: *Connected World (IoT / Edge)* • Industry: *Manufacturing*

VoltTwin is a 100% offline-capable, Software-in-the-Loop (SIL) Electric Vehicle powertrain digital twin that couples a **60 fps interactive road-load driving bench**, a **10 Hz first-principles physics plant**, an **unsupervised `IsolationForest` ML anomaly detector**, and a **closed-loop Autonomous Protection Agent** inside an **ANSI/ISA-101** engineering control room.

---

## Key Capabilities (v6.0)

* **Interactive Free-Drive SIL Road Bench (`v6.0`):** Drive any EV in the garage live using keyboard pedals (`W`/`↑` Accelerator, `S`/`↓`/`Space` Brake/Regen) or on-screen pedals across a `-6%` to `+12%` road-grade slider. Computes real-time longitudinal vehicle dynamics ($F_{\text{net}} = F_{\text{drive}} - F_{\text{brake}} - F_{\text{aero}} - F_{\text{roll}} - F_{\text{grade}}$) with real-world mm-scaled vehicle silhouettes, suspension pitch/squat, and underfloor thermal X-ray overlays.
* **60 fps CAD Powertrain Cutaway (`v5.0`):** Live interactive hardware schematic featuring chemistry-accurate battery arrays (NMC pouch modules, LFP prismatic blades, 21700 cylindrical honeycomb), an open-lid SiC/IGBT inverter with DC-link capacitor voltage ripple, a live-spinning PMSM rotor, and an adaptive liquid glycol impeller / 2W air-cooled chassis—color-coded to **ISO 6469** HV orange (drive) and ice-cyan (regenerative harvest).
* **Real-Time Edge ML (`Scikit-Learn IsolationForest`):** Automatically trains a 100-tree `IsolationForest` + `StandardScaler` pipeline on **1,500 healthy preset-specific baseline vectors** across 6 coupled features (`T_pack`, `T_inv`, `T_motor`, Cell #47 $\Delta V$, Coolant $\Delta T$, DC-link ripple) with sub-millisecond inference latency.
* **Autonomous Protection Agent & SAE J2012 Diagnostics:** Detects multi-sensor drift at anomaly index `> 0.65`, automatically applies up to **55% protective torque derating** (physically capping road speed in Free-Drive mode), boosts cooling to **120%**, logs verified SAE J2012 DTCs (`P2600`, `P0A78`, `P0A80`, `P0A1F`), and exports downloadable **JSON Technician Work Orders**.
* **Multi-EV Garage + Custom EV Builder:** Switch live across 5 OEM-grounded architectures (400V SUVs, 51.1V air-cooled 2-wheelers, and an 800V SiC performance EV) or deploy custom vehicle parameters on the fly.
* **Zero-Cloud Resilience + HIL Readiness:** Runs strictly on `127.0.0.1` loopback with an automatic browser-side **Local SIL Fallback Engine** if the Python server disconnects, and exposes `POST /api/ingest` for future ESP32/CAN-bus Hardware-in-the-Loop (HIL) telemetry.

---

## OEM-Grounded EV Garage Presets

| Preset ID | Vehicle | Pack & Chemistry | Nominal Bus | Peak Power / Torque | Cooling | Dimensions (L × H / WB) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| `syros_ev_42` | **Kia Syros EV** | 42 kWh NMC (Pouch) | 360V | 99.3 kW / 255 Nm | Liquid Glycol | 3995 × 1670 mm / 2550 mm |
| `ather_450x_29` | **Ather 450X** | 2.9 kWh 21700 Li-ion | 51.1V | 6.4 kW / 26 Nm | Air-Cooled | 1837 × 1114 mm / 1296 mm |
| `ather_rizta_29` | **Ather Rizta Z** | 2.9 kWh 21700 Li-ion | 51.1V | 4.3 kW / 22 Nm | Air-Cooled | 1850 × 1140 mm / 1285 mm |
| `nexon_ev_45` | **Tata Nexon.ev 45** | 45 kWh LFP (Blade) | 400V | 106 kW / 215 Nm | Liquid Glycol | 3995 × 1625 mm / 2498 mm |
| `ioniq5_800v` | **Hyundai Ioniq 5** | 72.6 kWh NMC (800V SiC) | 700V | 160 kW / 350 Nm | Liquid Glycol | 4635 × 1625 mm / 3000 mm |

---

## System Architecture

```text
[ Free-Drive Road Bench (60 fps) & Dyno Controls ]
                        │  Throttle / Regen / Grade / Faults (WebSocket)
                        ▼
[ Stage 1: 10 Hz Physics Plant (Python FastAPI + NumPy) ]  ◄── POST /api/ingest (HIL Hook)
   • Coupled Foster/Cauer RC Thermal ODEs (Infineon AN2015-10)
   • Dynamic DCIR Voltage Sag, Coulomb-Counted SoC & PWM f_sw Ripple
                        │  6-Feature Live Telemetry Vector
                        ▼
[ Stage 2: Edge ML Scorer (Scikit-Learn IsolationForest) ]
   • 100 Trees • StandardScaler • <1 ms CPU Inference • Threshold 0.65
                        │
                        ▼
[ Stage 3: Autonomous Protection Agent ]
   • Closed-Loop Torque Derating (≤55%) • 120% Pump Boost • SAE J2012 DTCs • JSON Work Order
                        │  10 Hz Telemetry Stream (ws://127.0.0.1:8000/ws/telemetry)
                        ▼
[ Stage 4: ANSI/ISA-101 SCADA & CAD Cutaway (React 19 + Vite + Tailwind v4) ]
   • Built-in Local 10 Hz SIL Offline Fallback if Backend Disconnects
```

---

## Repository Structure

```text
volttwin/
├── backend/
│   ├── main.py                  # FastAPI WebSocket server, 10 Hz physics plant, IsolationForest ML & HIL ingest
│   └── requirements.txt         # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main v6.0 ANSI/ISA-101 SCADA bench, CAD cutaway, oscilloscopes & fallback SIL
│   │   ├── components/
│   │   │   └── FreeDriveViewport.jsx  # v6.0 60 fps scaled Free-Drive road bench with pedal & grade physics
│   │   ├── index.css            # Matte-carbon theme & calibrated metallic dyno fader styling
│   │   └── main.jsx             # React entry point & local typography imports
│   ├── vite.config.js           # Vite + @tailwindcss/vite configuration
│   └── package.json
├── DEBUGGING_LOG.md             # Full root-cause engineering & debugging trail (v1.0 → v6.0)
└── README.md
```

---

## Local Setup & Quickstart (Windows PowerShell)

Once dependencies are installed, the entire stack runs **100% offline** with no internet connection or external API keys required.

### 1. Start the Python Physics & ML Backend (Terminal 1)
```powershell
cd backend
py -m venv .venv
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```
Verify backend health at `http://127.0.0.1:8000/api/presets` (or interactive OpenAPI docs at `http://127.0.0.1:8000/docs`).

### 2. Start the React SCADA & Free-Drive Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173/`** in Chrome/Edge and confirm the top header badge reads **`PYTHON ML LIVE (IsolationForest)`**.

---

## Release History & Engineering Log

* **`v1.0`** — Standalone React 10 Hz RC thermal SCADA prototype (offline browser baseline).
* **`v2.0`** — Python FastAPI WebSocket backend + NumPy ECE physics plant + `Scikit-Learn` `IsolationForest` ML engine + HIL `POST /api/ingest` provision.
* **`v4.0`** — Multi-EV Garage (5 OEM-grounded presets + Custom EV builder), bidirectional regen visuals, and seamless offline fallback.
* **`v5.0`** — ANSI/ISA-101 HMI overhaul, 60 fps CAD hardware cutaway (spinning PMSM rotor, centrifugal impeller, chemistry-specific cell arrays), RC Thermal Inspector, and guarded fault switches.
* **`v6.0`** — Interactive Free-Drive SIL Road Bench with real-world mm-scaled vehicle silhouettes, `[W]`/`[S]` pedal controls, road-grade physics, and thermal X-ray overlay.

Full root-cause debugging trail across all versions: **[DEBUGGING_LOG.md](./DEBUGGING_LOG.md)**

---

## Scientific References & Standards

* **Thermal Equivalent Circuits:** Infineon Technologies AG, *Application Note AN2015-10 — Transient Thermal Measurements and Thermal Equivalent Circuit Models* (Foster & Cauer RC networks).
* **Anomaly Detection:** F. T. Liu, K. M. Ting, and Z.-H. Zhou, *"Isolation Forest,"* *IEEE International Conference on Data Mining (ICDM)*, 2008.
* **Automotive & HMI Standards:** SAE J2012 (EV/OBD-II DTCs), ISO 6469 (HV orange conductor coding), ANSI/ISA-101 (High-Performance HMI).

---

## Tech Stack & Hackathon Rule 3 Disclosures

* **Open-Source Stack:** React 19, Vite, Tailwind CSS v4, Lucide React, Python 3.11/3.12, FastAPI, Uvicorn, NumPy, Scikit-Learn, Pydantic.
* **AI Tools Disclosed:** Gemini and Claude were used for ideation, physics architecture review, UI scaffolding, and documentation review. System architecture, OEM calibration, integration, debugging, and live testing were performed by **Team VoltTwin**.

**Team VoltTwin (B.Tech ECE, CMRIT Hyderabad):**
* Ritvik Reddy Sanem (`24R01A04A9`) — Team Lead, ECE Physics & Architecture
* `[Teammate 2 Name & Roll No]` — ML & Backend Engineering
* `[Teammate 3 Name & Roll No]` — SCADA HMI, Demo Operations & Impact