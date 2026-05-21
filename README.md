# Viksit Bharat - Rural Work Monitoring System (Local Edition)

A comprehensive, fully local government work monitoring system designed for three-tier administration (Village, Block, and District officers). This system manages rural development projects with real-time face recognition, local storage, and high-fidelity approval workflows.

## Features

### Core Modules

1. **Worker Registration**
   - Real-time face capture using device camera
   - High-fidelity local storage for worker profiles
2. **Face Recognition Attendance**
   - Daily attendance marking with face match scoring
   - Integrated with local FastAPI backend
3. **Project Management**
   - Create and track rural development projects (Village -> Block -> District approval)
4. **Wage Calculation**
   - Automated calculation based on attendance
   - **District Officer** sets the daily wage rates
   - **Village Officer** calculates and provides wages locally
5. **AI-Powered Monitoring**
   - Local sentiment analysis and risk detection
   - Fraud detection alerts based on attendance patterns

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Vanilla CSS (Premium Aesthetics)
- **Backend**: FastAPI (Python)
- **Database**: Local SQLite (`data/app.db`)
- **Authentication**: Local JWT-based Auth
- **Storage**: Local File System (`data/uploads`)

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+

### Installation

1. Install Frontend dependencies:
   ```bash
   npm install
   ```

2. Setup Backend:
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

3. Run both servers:
   - Frontend: `npm run dev` (Port 5173)
   - Backend: `python backend/app.py` (Port 8000)

## 3-Tier Workflow

1. **Village Officer**: Handles registration, project creation, site progress uploads, and wage provision.
2. **Block Officer**: Verifies site progress and approves project requests.
3. **District Officer**: Monitors all activities, sets wage rates, and performs final project approvals.

---
*Self-Contained Local Architecture (No Supabase/Databricks dependencies)*
