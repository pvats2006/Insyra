# 🚀 Insyra (Intelligent System for Rapid Analysis)

Insyra is a powerful, autonomous data analysis platform designed to handle massive datasets with ease. Built with a **FastAPI** backend and a **React** frontend, it provides deep insights, automated cleaning, anomaly detection, and machine learning recommendations through a sleek, modern interface.

---

## ✨ Key Features

- **🛡️ Scalable Analysis**: Handles large datasets using an intelligent Scaledown Engine with dtype optimization and sampling.
- **🤖 Autonomous EDA**: Automatically performs exploratory data analysis, identifying correlations and distributions.
- **🕵️ Anomaly Detection**: Detects outliers using advanced algorithms (Isolation Forest).
- **📈 Rich Visualizations**: Generates interactive Plotly charts for data profiling and analysis.
- **🧠 AutoML Recommender**: Suggests the best-fit machine learning models for your target variables.
- **📝 Automated Reporting**: Compiles all findings into human-readable executive summaries and downloadable reports (JSON/HTML).
- **⚡ Real-time Feedback**: Tracks analysis progress in real-time via WebSockets.

---

## 🛠️ Tech Stack

### Backend
- **FastAPI**: High-performance asynchronous API framework.
- **Pandas & Scikit-Learn**: Core data processing and ML analysis.
- **Plotly**: Generation of interactive statistical visualizations.
- **Uvicorn**: Lightning-fast ASGI server.

### Frontend
- **React (Vite)**: Modern, fast frontend development.
- **Zustand**: Lightweight global state management.
- **Tailwind CSS**: Utility-first styling for a premium look.
- **Lucide React**: Clean and professional iconography.

---

## 🚀 Getting Started

### Prerequisites
- Python 3.9+
- Node.js 18+

### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python api_server.py
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 📁 Project Structure

```text
Insyra/
├── backend/
│   ├── agents/       # AI Insight & Visualization logic
│   ├── core/         # Scaledown engine, data loaders, reporting
│   ├── pipeline/     # EDA, Anomaly, Feature Engineering modules
│   ├── api_server.py # FastAPI entry point
│   └── main.py       # DataAnalysisAgent Orchestrator
└── frontend/
    ├── src/
    │   ├── components/ # Reusable UI components
    │   ├── pages/      # Main application views (Profiler, AutoML, etc.)
    │   ├── store/      # Zustand state management
    │   └── App.jsx     # Main routing & layout
    └── package.json
```

---

## 📖 How It Works

1. **Upload**: Drop your CSV, Parquet, or Excel file into the dashboard.
2. **Configure**: Select your target column (optional) and choose cleaning preferences.
3. **Analyze**: Insyra triggers a background pipeline:
   - **Phase 1**: Loads, optimizes, and profiles the data.
   - **Phase 2**: Runs EDA, Anomaly Detection, and Visuals in parallel.
   - **Phase 3**: Generates final insights and ML recommendations.
4. **Discover**: Browse the results across the interactive dashboard and download your reports.

---

## 📄 License
This project is licensed under the MIT License.

---
*Developed with ❤️ by the Insyra Team.*
