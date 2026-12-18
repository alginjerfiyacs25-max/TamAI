# MozhiAI — Tamil Speech & Writing Assistant

A runnable starter MVP for a Tamil-first speech-to-text and vocabulary correction website.

## What works in this version
- React website with a Voice Studio, Tamil text editor, vocabulary manager, and document formats.
- Browser speech recognition using the Web Speech API (`ta-IN` by default). Browser support varies; Chrome/Edge generally provide the best support.
- FastAPI backend with vocabulary lookup and correction endpoints.
- MySQL support through SQLAlchemy + PyMySQL.
- SQLite fallback so the project can run immediately without installing MySQL.
- Verified vocabulary entries can be added through the UI and then used by the correction endpoint.

## What is not claimed yet
This starter does **not** fine-tune an ASR model. Browser speech recognition is the first speech-input engine. A later phase can add Whisper/faster-whisper and a Tamil-specific evaluation dataset. Vocabulary correction is currently dictionary/rule-based, not a trained ML model.

## Requirements
- Python 3.10+
- Node.js 18+
- VS Code
- Optional: MySQL Server 8+

## 1. Open the project
Extract the ZIP and open the `MozhiAI` folder in VS Code.

## 2. Start the backend

### Linux / macOS
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

### Windows PowerShell
```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

The backend runs at:
- API: http://127.0.0.1:8000
- Swagger docs: http://127.0.0.1:8000/docs

By default, it uses a local SQLite database file (`backend/mozhiai.db`), so it works without MySQL.

## 3. Optional: connect MySQL
Create a database:
```sql
CREATE DATABASE mozhiai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Edit `backend/.env`:
```env
DATABASE_URL=mysql+pymysql://YOUR_USER:YOUR_PASSWORD@127.0.0.1:3306/mozhiai?charset=utf8mb4
```
Replace the username and password with your own MySQL credentials. Do not commit `.env` or share credentials.

Restart the backend. Tables are created automatically when the app starts.

## 4. Start the React frontend
Open a second VS Code terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the local URL printed by Vite, usually http://localhost:5173.

## 5. Try the website
1. Open **Voice Studio**.
2. Choose Tamil (India) or English (India).
3. Press **Start listening** and speak. Allow microphone access.
4. If speech recognition is unavailable in your browser, type or paste Tamil text into the editor.
5. Press **Correct with MozhiAI**.
6. Open **Vocabulary Lab** to add a verified spoken form and its preferred Tamil spelling.
7. Return to Voice Studio and test the same phrase again.

## API endpoints
- `GET /api/health`
- `GET /api/vocabulary`
- `POST /api/vocabulary`
- `DELETE /api/vocabulary/{word_id}`
- `POST /api/correct`
- `POST /api/transcriptions`
- `GET /api/transcriptions`

## Project structure
```text
MozhiAI/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── seed.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── index.html
│   └── package.json
└── README.md
```

## Troubleshooting
- **`python` not found:** try `python3` on Linux.
- **`No module named ...`:** activate the backend virtual environment and run `pip install -r requirements.txt`.
- **Frontend cannot reach API:** ensure backend is running on port 8000.
- **Microphone button does nothing:** use Chrome or Edge, allow microphone access, and use the Vite localhost URL. Browser speech recognition is not supported everywhere.
- **MySQL connection error:** confirm MySQL is running, database exists, credentials are correct, and the URL uses `mysql+pymysql`.
- **Port already in use:** run backend on another port with `uvicorn app.main:app --reload --port 8001`, then set `VITE_API_URL=http://127.0.0.1:8001` in `frontend/.env`.

## Next development phases
1. Add audio upload and an ASR engine such as faster-whisper.
2. Build a curated Tamil place-name and regional vocabulary dataset with trusted references.
3. Add contextual correction and a review/approval workflow.
4. Evaluate ASR and correction using WER, CER and a held-out Tamil test set.
5. Add authentication, user-specific vocabulary and deployment.
