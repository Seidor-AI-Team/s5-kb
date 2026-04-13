# S5-KB — Macro Knowledge Base AI

**POC SEIDOR IA Lab · Grupo Macro (transversal)**

Motor de búsqueda semántica sobre conocimiento institucional.
Busca en 25+ años de documentos de la firma en menos de 1 minuto.

## Setup rápido

### Backend
```bash
cd backend
cp .env.example .env
# Edita .env y agrega tu OPENAI_API_KEY
pip install -r requirements.txt
python main.py
# API en http://localhost:8005
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# App en http://localhost:5175
```

## Cómo usar
1. Abre la app en el browser
2. Haz clic en "Cargar docs de muestra" para cargar los documentos de ejemplo
3. O sube tus propios PDFs/TXT
4. Pregunta en el chat: "¿Qué estudios tenemos sobre inflación?"

## Stack
- Backend: Python + FastAPI + ChromaDB + OpenAI GPT-4o
- Frontend: React + TypeScript + Vite + TailwindCSS v4
- Vector DB: ChromaDB (local, sin servidor externo)

## Documentos de muestra incluidos
- `macro_inflacion_peru_2022.txt` — Análisis de inflación
- `macro_crecimiento_mineria_2023.txt` — Sector minero
- `macro_mercado_capitales_2022.txt` — Mercado de capitales
