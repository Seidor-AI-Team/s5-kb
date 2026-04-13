# AGENTS.md — S5-KB: Macro Knowledge Base AI

## Contexto del Proyecto
Eres un agente trabajando en una POC para **Grupo Macro** (transversal a todas las empresas).
El problema: 25+ años de conocimiento institucional disperso en SharePoint, PDFs, discos locales.
Los analistas pierden 30-60 min buscando información que ya existe en la firma.
La solución: motor de búsqueda semántica + chat que permite consultar el conocimiento institucional en segundos.

Este proyecto es el **más estratégico** del portafolio — habilita al resto de las iniciativas de IA.

## Reglas Críticas
- Código simple y directo. **No sobre-ingeniar.**
- La interfaz es un chat — simple, como WhatsApp. No dashboard complejo.
- El usuario puede subir documentos Y buscar en el chat en la misma pantalla.
- Siempre citar la fuente exacta (documento + sección).
- Los documentos de muestra están en `data/documentos/`.
- Si algo es ambiguo, elige la opción **más simple**.

## Stack Técnico
- **Backend:** Python 3.11 + FastAPI + uvicorn
- **Vector DB:** ChromaDB (local, sin servidor externo)
- **Embeddings + LLM:** OpenAI API (`text-embedding-3-small` + `gpt-4o`)
- **Frontend:** React 18 + TypeScript + Vite + TailwindCSS v4
- **Variable de entorno:** `OPENAI_API_KEY`

## Estructura del Proyecto
```
S5-KB/
├── AGENTS.md          # Este archivo — léelo primero
├── README.md
├── docs/spec.md       # Especificación funcional completa
├── backend/
│   ├── main.py        # FastAPI app
│   ├── rag.py         # Lógica RAG (ChromaDB + OpenAI)
│   ├── ingestor.py    # Procesamiento y chunking de documentos
│   └── requirements.txt
├── frontend/
│   └── src/App.tsx    # Chat interface
└── data/
    └── documentos/    # Documentos institucionales de muestra (TXT/PDF)
```

## Flujo Principal
1. Admin sube documentos (PDF, TXT, Word) → se indexan en ChromaDB
2. Usuario hace pregunta en el chat
3. Sistema busca semánticamente en ChromaDB → recupera fragmentos relevantes
4. GPT-4o genera respuesta citando las fuentes
5. Usuario ve respuesta + documentos fuente clickeables

## Lo Que Debe Funcionar
- [ ] Subir documentos y verlos indexados
- [ ] Chat con preguntas en lenguaje natural
- [ ] Respuestas con citas de fuentes
- [ ] Historial de conversación en la sesión

## Variables de Entorno
```
OPENAI_API_KEY=sk-...
CHROMA_PATH=./chroma_db
```
