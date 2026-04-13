"""
S5-KB: Macro Knowledge Base AI
Backend FastAPI
"""
import json
import os
import uuid
from asyncio import sleep
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv

from ingestor import extract_text, chunk_text
from rag import add_document, delete_document, search, chat, get_stats, build_chat_messages, build_sources, generate_answer

load_dotenv()

app = FastAPI(
    title="S5-KB — Macro Knowledge Base AI",
    description="POC SEIDOR IA Lab — Búsqueda semántica sobre conocimiento institucional",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5175", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registro en memoria de documentos subidos
documents_registry: dict[str, dict] = {}


def register_document(filename: str, text: str, ext: str) -> dict:
    """Indexa un documento y lo registra en memoria."""
    chunks = chunk_text(text)
    doc_id = str(uuid.uuid4())

    add_document(doc_id=doc_id, doc_name=filename, chunks=chunks)

    documents_registry[doc_id] = {
        "id": doc_id,
        "name": filename,
        "type": ext.lstrip('.'),
        "uploaded_at": datetime.now().isoformat(),
        "chunk_count": len(chunks),
    }
    return documents_registry[doc_id]


async def stream_chat_response(message: str, history: list[dict]):
    """Emite la respuesta del chat como stream SSE."""
    # Verificar que hay documentos cargados en el registry
    if not documents_registry:
        no_docs_msg = """## Sin documentos cargados

No hay documentos indexados en el sistema. 

### Para comenzar:
1. Haz clic en el botón **Demo** para cargar documentos de ejemplo
2. O arrastra archivos PDF/TXT/DOCX al área de carga

Una vez cargados los documentos, podré responder tus consultas con información verificable."""
        payload = {"type": "complete", "answer": no_docs_msg, "sources": []}
        yield f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"
        return

    chunks = await search(message, n_results=5)

    if not chunks:
        payload = {"type": "complete", "answer": "No encontré información relevante en los documentos cargados. Intenta con otra consulta o carga más documentos.", "sources": []}
        yield f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"
        return

    messages = build_chat_messages(message=message, history=history, chunks=chunks)
    answer = await generate_answer(messages)
    sources = build_sources(chunks)

    for token in answer.split():
        yield f"data: {json.dumps({'type': 'token', 'value': token + ' '}, ensure_ascii=False)}\n\n"
        await sleep(0.015)

    yield f"data: {json.dumps({'type': 'complete', 'answer': answer, 'sources': sources}, ensure_ascii=False)}\n\n"


class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []


@app.get("/")
def root():
    stats = get_stats()
    return {"message": "S5-KB API funcionando", "stats": stats}


@app.post("/api/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    allowed_ext = {'.pdf', '.txt', '.md', '.docx'}
    ext = '.' + file.filename.split('.')[-1].lower()
    if ext not in allowed_ext:
        raise HTTPException(status_code=400, detail=f"Extensión no soportada. Usa: {allowed_ext}")

    file_bytes = await file.read()
    text = extract_text(file_bytes, file.filename)

    if not text.strip():
        raise HTTPException(status_code=400, detail="No se pudo extraer texto del documento")

    document = register_document(filename=file.filename, text=text, ext=ext)

    return {
        "doc_id": document["id"],
        "name": document["name"],
        "chunk_count": document["chunk_count"],
        "status": "indexed",
    }


@app.get("/api/documents")
def list_documents():
    """Lista documentos del registry y sincroniza con ChromaDB stats."""
    docs = list(documents_registry.values())
    stats = get_stats()
    return {
        "documents": docs,
        "total_chunks": stats.get("total_chunks", 0),
        "count": len(docs)
    }


@app.delete("/api/documents/{doc_id}")
def remove_document(doc_id: str):
    if doc_id not in documents_registry:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    delete_document(doc_id)
    del documents_registry[doc_id]
    return {"status": "deleted"}


@app.post("/api/search")
async def search_documents(query: str, n: int = 5):
    results = await search(query, n_results=n)
    return {"results": results}


@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY no configurada")

    # Verificar que hay documentos cargados
    if not documents_registry:
        return {
            "answer": """## Sin documentos cargados

No hay documentos indexados en el sistema.

### Para comenzar:
1. Haz clic en el boton **Demo** para cargar documentos de ejemplo
2. O arrastra archivos PDF/TXT/DOCX al area de carga

Una vez cargados los documentos, podre responder tus consultas con informacion verificable.""",
            "sources": []
        }

    history = [{"role": m.role, "content": m.content} for m in (request.history or [])]
    result = await chat(message=request.message, history=history)
    return result


@app.post("/api/chat/stream")
async def chat_stream_endpoint(request: ChatRequest):
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY no configurada")

    history = [{"role": m.role, "content": m.content} for m in (request.history or [])]
    return StreamingResponse(stream_chat_response(message=request.message, history=history), media_type="text/event-stream")


@app.post("/api/seed")
async def seed_demo_data():
    """Carga los documentos de muestra del directorio data/documentos/."""
    import os
    data_dir = os.path.join(os.path.dirname(__file__), "..", "data", "documentos")
    loaded = []

    if not os.path.exists(data_dir):
        return {"message": "No hay directorio data/documentos/", "loaded": []}

    for fname in os.listdir(data_dir):
        if not fname.endswith(('.txt', '.pdf', '.md', '.docx')):
            continue
        fpath = os.path.join(data_dir, fname)
        with open(fpath, 'rb') as f:
            file_bytes = f.read()

        text = extract_text(file_bytes, fname)
        register_document(filename=fname, text=text, ext=f".{fname.split('.')[-1]}")
        loaded.append(fname)

    return {"message": f"Cargados {len(loaded)} documentos", "loaded": loaded}


@app.get("/api/documents/{doc_id}/summary")
async def get_document_summary(doc_id: str):
    """Genera un resumen del documento usando OpenAI."""
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY no configurada")

    # Buscar el documento en el registro
    doc = documents_registry.get(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")

    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

        # Obtener chunks del documento
        doc_chunks = [chunk for chunk in chunk_registry.values() if chunk["doc_id"] == doc_id]

        if not doc_chunks:
            return {"summary": "No hay contenido indexado para generar un resumen."}

        # Combinar chunks para el contexto (limitado)
        sample_text = "\n\n".join([c["text"] for c in doc_chunks[:5]])
        if len(sample_text) > 4000:
            sample_text = sample_text[:4000] + "..."

        # Generar resumen con OpenAI
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": """Eres un asistente experto en análisis de documentos.
Genera un resumen conciso y profesional del documento proporcionado.
El resumen debe:
- Tener máximo 3-4 oraciones
- Capturar los puntos clave del documento
- Ser escrito en español
- Ser objetivo y factual"""
                },
                {
                    "role": "user",
                    "content": f"Documento: {doc['name']}\n\nContenido:\n{sample_text}\n\nGenera un resumen profesional:"
                }
            ],
            temperature=0.3,
            max_tokens=200
        )

        summary = response.choices[0].message.content.strip()
        return {"summary": summary}

    except Exception as e:
        return {"summary": f"Error generando resumen: {str(e)}"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8005, reload=True)
