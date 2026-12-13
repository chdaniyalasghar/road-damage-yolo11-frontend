# Road Damage Detection — Frontend

Next.js frontend for the YOLO11 road damage detection system. Upload a
road image and view the detected damage classes (D00, D10, D20, D40) with
bounding boxes and confidence scores.

The application code lives in the `frontend/` folder and is deployed on
Vercel. It calls the FastAPI backend:
https://github.com/chdaniyalasghar/road-damage-yolo11-backend

## How to run

```bash
cd frontend
npm install
cp env.example .env.local   # set NEXT_PUBLIC_HF_API_URL to the backend URL
npm run dev
```

## Tech stack

Next.js 14, TypeScript, Vercel.

---

**Author:** Daniyal Asghar (SAP ID 53731) — BS Data Science, Faculty of Computing, Riphah International University, Islamabad.
