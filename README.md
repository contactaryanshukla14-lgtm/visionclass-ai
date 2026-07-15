<div align="center">
  <img src="https://raw.githubusercontent.com/Akbhai/visionclass-ai/main/assets/logo.png" alt="VisionClass AI Logo" width="200"/>
  <h1>🎓 VisionClass AI</h1>
  <p><em>Transform any camera into an intelligent classroom monitoring & analytics platform.</em></p>

  [![Python](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://www.python.org/downloads/)
  [![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
  [![Next.js](https://img.shields.io/badge/Next.js-14+-000000.svg)](https://nextjs.org/)
  [![YOLOv11](https://img.shields.io/badge/YOLO-v11-FF8C00.svg)](https://docs.ultralytics.com/)
  [![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
</div>

<br />

VisionClass AI is an advanced, privacy-friendly classroom intelligence platform. It utilizes modern **Computer Vision (YOLOv11 & ByteTrack)** to track student attendance and engagement in real-time, streaming analytics over WebSockets to a gorgeous **Next.js Glassmorphism Dashboard**. Finally, **Agentic AI (Mastra + Gemini 2.5 Flash)** analyzes the session data and automatically generates beautiful, actionable HTML reports.

---

## ✨ Key Features

- 🎥 **Real-Time Detection & Tracking**: Uses YOLOv11m and ByteTrack for accurate student bounding box detection and ID persistence across video frames.
- 📊 **Smart Analytics Engine**: Calculates peak attendance, average occupancy, entry/exit events, and teacher presence entirely anonymously.
- 🧠 **Engagement Estimation**: Real-time evaluation of student engagement utilizing bounding box center displacement (movement) and aspect ratios (posture).
- ⚡ **High-Performance Streaming**: A FastAPI WebSocket server streams base64-encoded annotated JPEG frames alongside JSON telemetry at high FPS to the frontend.
- 🎨 **Gorgeous UI/UX**: Built with Next.js App Router and Tailwind CSS v4, featuring dark-mode glassmorphism cards, Recharts data visualization, and glow effects.
- 🤖 **Agentic AI Reports**: Mastra AI agents (`analyticsAgent`, `insightAgent`, and `reportAgent`) consume the session metrics and use Gemini 2.5 Flash to write a comprehensive, downloadable PDF report.

---

## 🛠️ Architecture Stack

### System Architecture
```mermaid
graph TD
    %% Define styles
    classDef client fill:#0ea5e9,stroke:#0284c7,stroke-width:2px,color:#fff;
    classDef backend fill:#10b981,stroke:#059669,stroke-width:2px,color:#fff;
    classDef ai fill:#8b5cf6,stroke:#7c3aed,stroke-width:2px,color:#fff;
    classDef db fill:#f59e0b,stroke:#d97706,stroke-width:2px,color:#fff;

    %% Nodes
    Cam[("Camera / Video Feed")] -->|Frames| OpenCV["OpenCV Manager"]
    OpenCV:::backend -->|Raw Frames| YOLO["YOLOv11 Detector"]
    YOLO:::backend -->|Bounding Boxes| Tracker["ByteTrack ID Tracking"]
    Tracker:::backend -->|Tracked IDs| Metrics["Metrics & Engagement Engine"]
    
    Metrics:::backend <-->|Read/Write| DB[("SQLite Database")]
    DB:::db
    
    Metrics -->|Telemetry JSON| WS["FastAPI WebSocket Server"]
    Tracker -->|Annotated Frames| WS
    
    WS:::backend <-->|WebSocket Stream| NextJS["Next.js Frontend"]
    NextJS:::client
    
    NextJS -->|REST API calls| Agents["Mastra AI Agents"]
    Agents:::ai -->|Fetch Data| DB
    Agents <-->|LLM Prompts| Gemini["Google Gemini 2.5 Flash"]
    Gemini:::ai
    
    Agents -->|Generated Reports| NextJS
```

### Backend (Python)
- **Framework**: FastAPI (uvicorn)
- **Computer Vision**: OpenCV, Ultralytics YOLOv11, Supervision (ByteTrack)
- **Database**: SQLite with Async SQLAlchemy
- **Dependency Management**: `uv`

### Frontend (TypeScript)
- **Framework**: Next.js (App Router)
- **Styling**: Tailwind CSS v4, Lucide React
- **Visualization**: Recharts
- **AI Framework**: Mastra (`@mastra/core`)

---

## 🚀 Getting Started

### Prerequisites
- [Docker](https://www.docker.com/) & [Docker Compose](https://docs.docker.com/compose/) (Recommended)
- **OR** Python 3.11+, Node.js 20+, and `uv` installed locally.
- A valid **Google Gemini API Key**.

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/visionclass-ai.git
cd visionclass-ai
```

### 2. Environment Variables
Copy the provided `.env.example` file and add your Gemini API Key.

```bash
# In the root, backend, and frontend directory:
cp .env.example .env
```
Open `.env` and set:
```ini
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Run with Docker Compose (Easiest)
```bash
docker compose up --build -d
```
> **Note for Windows Users**: Docker Desktop on Windows cannot directly access your host webcam (`/dev/video0`). If you want to use a real USB/Laptop webcam, please run the application **Manually** (see below).

---

## 🖥️ Running Manually (For Webcam Access on Windows/Mac)

If you need direct access to your local webcam, running the stack manually is the best approach.

### Start the Backend API & CV Engine
```bash
cd backend
uv sync
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
*The backend will be available at `http://localhost:8000`*

### Start the Frontend Dashboard
```bash
cd frontend
npm ci
npm run dev
```
*The frontend will be available at `http://localhost:3000`*

---

## 📖 Usage Guide

1. **Dashboard Overview**: Open `http://localhost:3000`. You will see the Live Monitor.
2. **Start Camera**: Select a camera index (usually `0` for your built-in webcam) and click "Start Camera". 
3. **Live Telemetry**: Watch as the system detects individuals, overlays tracking IDs, and computes engagement scores in real-time.
4. **View Analytics**: Navigate to the Analytics tab to see historical Recharts data of occupancy and engagement over the current session.
5. **Generate AI Report**: Go to the Reports tab to trigger the Mastra AI Agents. They will read the database, evaluate the metrics using Gemini 2.5, and construct an interactive HTML report which you can download as a PDF.

---

## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](../../issues).

## 📝 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
