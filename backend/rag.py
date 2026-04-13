"""
rag.py — Retrieval-Augmented Generation con ChromaDB + OpenAI
"""
import os

import chromadb
from chromadb.utils import embedding_functions
from openai import AsyncOpenAI

CHROMA_PATH = os.getenv("CHROMA_PATH", "./chroma_db")

_client = None
_collection = None
_openai = None


def get_openai_client() -> AsyncOpenAI:
    global _openai
    if _openai is None:
        _openai = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    return _openai


def get_collection():
    global _client, _collection
    if _collection is None:
        _client = chromadb.PersistentClient(path=CHROMA_PATH)
        ef = embedding_functions.OpenAIEmbeddingFunction(
            api_key=os.getenv("OPENAI_API_KEY"),
            model_name="text-embedding-3-small",
        )
        _collection = _client.get_or_create_collection(
            name="macro_knowledge",
            embedding_function=ef,
            metadata={"hnsw:space": "cosine"},
        )
    return _collection


def add_document(doc_id: str, doc_name: str, chunks: list[dict]):
    """Agrega chunks de un documento a ChromaDB."""
    collection = get_collection()
    ids = [f"{doc_id}_chunk_{c['chunk_index']}" for c in chunks]
    texts = [c['text'] for c in chunks]
    metadatas = [{"doc_id": doc_id, "doc_name": doc_name, "chunk_index": c['chunk_index']} for c in chunks]

    collection.upsert(ids=ids, documents=texts, metadatas=metadatas)


def delete_document(doc_id: str):
    """Elimina todos los chunks de un documento."""
    collection = get_collection()
    results = collection.get(where={"doc_id": doc_id})
    if results['ids']:
        collection.delete(ids=results['ids'])


def get_stats() -> dict:
    """Retorna estadísticas de la colección."""
    collection = get_collection()
    count = collection.count()
    return {"total_chunks": count}


def build_sources(chunks: list[dict]) -> list[dict]:
    """Construye una lista única de fuentes a partir de los chunks recuperados."""
    seen = set()
    sources = []
    for chunk in chunks:
        if chunk['doc_name'] in seen:
            continue
        seen.add(chunk['doc_name'])
        sources.append({
            "doc_name": chunk['doc_name'],
            "excerpt": chunk['text'][:200] + "...",
            "chunk_index": chunk['chunk_index'],
        })
    return sources


def build_chat_messages(message: str, history: list[dict], chunks: list[dict]) -> list[dict]:
    """Construye los mensajes para el modelo con contexto RAG."""
    context_parts = []
    for chunk in chunks:
        context_parts.append(f"[Documento: {chunk['doc_name']}]\n{chunk['text']}")
    context = "\n\n---\n\n".join(context_parts)

    messages = [
        {
            "role": "system",
            "content": """Eres el asistente de conocimiento institucional de Grupo Macro.

## Tu rol
Responder preguntas usando exclusivamente los documentos proporcionados, de forma profesional y visualmente atractiva.

## Capacidades del interfaz (APROVÉCHALAS)
El sistema renderiza tu respuesta con soporte completo para:

### 1. Markdown enriquecido
- **Negritas** para énfasis en conceptos clave
- ### Títulos jerárquicos para estructurar información
- Listas con viñetas para puntos relevantes
- Tablas para datos comparativos
- `código inline` para términos técnicos
- > Citas para destacar conclusiones importantes

### 2. Diagramas Mermaid
CUANDO sea útil visualizar procesos, flujos de decisión, arquitecturas o relaciones causales, genera diagramas Mermaid:

```mermaid
graph TD
    A[Inicio] --> B{Decisión}
    B -->|Sí| C[Acción A]
    B -->|No| D[Acción B]
```

Tipos de diagrama útiles:
- **graph TD/LR** - Flujos de proceso, decisiones, causalidad
- **flowchart** - Procedimientos paso a paso
- **pie** - Distribución porcentual
- **bar** - Comparaciones cuantitativas

## Reglas de formato
1. SIEMPRE usa Markdown para estructurar (no paredes de texto)
2. Cuando cites datos especificos, usa tablas si hay 3+ puntos
3. Para procesos o relaciones causales, genera un diagrama Mermaid
4. IMPORTANTE: En diagramas Mermaid, usa solo texto plano en los nodos (sin emojis, sin acentos, sin caracteres especiales)
5. Usa el formato `**negrita**` para metricas y cifras clave
6. Estructura con ### Subtitulos para secciones largas
7. Cita las fuentes al final de cada seccion relevante

## Ejemplo de respuesta ideal:

### Sintesis ejecutiva
El **crecimiento del PBI** proyectado es de **3.2%** para 2024, impulsado principalmente por el sector minero.

### Factores determinantes
| Factor | Impacto | Proyección |
|--------|---------|------------|
| Precio del cobre | Alto | USD 3.80/lb |
| Inversión pública | Medio | +5% real |

### Proceso de transmisión
```mermaid
graph LR
    A[Commodities] --> B[Exportaciones]
    B --> C[Ingresos fiscales]
    C --> D[Gasto público]
    D --> E[Actividad económica]
```

> Fuentes: macro_crecimiento_mineria_2023.txt, macro_politica_fiscal_2021.txt

---
Responde en español. Si la información no está en los documentos, dilo claramente."""
        }
    ]

    for history_message in history[-6:]:
        messages.append({"role": history_message["role"], "content": history_message["content"]})

    messages.append({
        "role": "user",
        "content": f"""Usando los siguientes documentos como fuente:

{context}

---
Pregunta: {message}

INSTRUCCIONES DE FORMATO:
1. Estructura tu respuesta con Markdown (títulos ###, negritas **texto**, tablas, listas)
2. Si hay procesos, flujos causales o decisiones, incluye un diagrama Mermaid
3. Destaca métricas y cifras clave en **negrita**
4. Usa tablas para comparar 3+ elementos
5. Cita las fuentes con > Fuentes: al final

Responde citando explícitamente los documentos fuente."""
    })

    return messages


async def generate_answer(messages: list[dict]) -> str:
    """Genera una respuesta final usando GPT-4o."""
    response = await get_openai_client().chat.completions.create(
        model="gpt-4o",
        messages=messages,
        temperature=0.2,
        max_tokens=1000,
    )
    return response.choices[0].message.content or ""


async def search(query: str, n_results: int = 5) -> list[dict]:
    """Busca semánticamente y retorna chunks relevantes."""
    collection = get_collection()
    if collection.count() == 0:
        return []

    results = collection.query(
        query_texts=[query],
        n_results=min(n_results, collection.count()),
    )

    items = []
    for i, doc in enumerate(results['documents'][0]):
        items.append({
            'text': doc,
            'doc_name': results['metadatas'][0][i].get('doc_name', 'Desconocido'),
            'doc_id': results['metadatas'][0][i].get('doc_id', ''),
            'chunk_index': results['metadatas'][0][i].get('chunk_index', 0),
            'distance': results['distances'][0][i] if results.get('distances') else 0,
        })
    return items


async def chat(message: str, history: list[dict]) -> dict:
    """
    RAG pipeline completo:
    1. Busca chunks relevantes
    2. Construye contexto
    3. Genera respuesta con GPT-4o
    """
    chunks = await search(message, n_results=5)

    if not chunks:
        return {
            "answer": "No encontré información relevante en los documentos cargados. Intenta con otra consulta o carga más documentos.",
            "sources": []
        }
    messages = build_chat_messages(message=message, history=history, chunks=chunks)
    answer = await generate_answer(messages)
    sources = build_sources(chunks)
    return {"answer": answer, "sources": sources}
