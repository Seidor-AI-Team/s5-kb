# Spec — S5-KB: Macro Knowledge Base AI

## Problema
Grupo Macro tiene 25+ años de proyectos, estudios, propuestas y análisis.
Ese conocimiento está disperso en SharePoint, discos locales y PDFs.
Resultado: analistas pierden 30-60 min por búsqueda, duplican trabajo, dependen de personas senior.

## Solución Target
Motor de búsqueda semántica + chat IA para consultar el conocimiento institucional.

**Ejemplo de uso:**
> Usuario: "¿Qué estudios hemos hecho sobre inflación en Perú?"
> Sistema: Lista de documentos relevantes + resumen + referencias

**Tiempo actual:** 30-60 min | **Target:** < 1 minuto

## Pantallas

### Pantalla Principal (Chat + Documentos)
Split view:
- **Izquierda (1/3):** Panel de documentos indexados
  - Lista de documentos con nombre, fecha, tipo
  - Botón "Subir documento" (PDF, TXT, DOCX)
  - Barra de búsqueda rápida por nombre
  - Contador: "N documentos indexados"
- **Derecha (2/3):** Chat interface
  - Historial de mensajes (usuario + asistente)
  - Input con placeholder: "Pregunta algo sobre el conocimiento de Grupo Macro..."
  - Botón enviar
  - Cada respuesta incluye sección "Fuentes:" con los documentos usados

### Respuesta del Chat (formato)
```
[Respuesta narrativa de la IA]

📎 Fuentes:
• Informe_Inflacion_Peru_2022.pdf (p.3-5)
• Estudio_Politica_Monetaria_2021.txt
```

## API Endpoints

### POST /api/documents/upload
Sube y procesa un documento.
```
multipart/form-data: file (PDF | TXT | DOCX)
Response: { doc_id, name, chunk_count, status }
```

### GET /api/documents
Lista todos los documentos indexados.
```
Response: [{ id, name, type, uploaded_at, chunk_count }]
```

### POST /api/chat
Envía mensaje y recibe respuesta con fuentes.
```json
Request: { "message": "¿Estudios sobre inflación?", "history": [...] }
Response: {
  "answer": "Según los documentos...",
  "sources": [{ "doc_name": "...", "excerpt": "...", "page": 3 }]
}
```

### DELETE /api/documents/{doc_id}
Elimina un documento del índice.

## Datos de Muestra (data/documentos/)
- `macro_inflacion_peru_2022.txt` — Estudio de inflación
- `macro_crecimiento_mineria_2023.txt` — Análisis sector minero
- `macro_politica_fiscal_2021.txt` — Política fiscal
- `macro_creditos_pyme_2020.txt` — Análisis de créditos PYME
- `macro_mercado_capitales_2022.txt` — Mercado de capitales

Estos son documentos ficticios con contenido representativo para el POC.

## Criterios de Éxito
- KPI #1: Tiempo de búsqueda < 1 minuto (baseline: 30-60 min)
- KPI #2: Relevancia ≥ 80% (usuarios evalúan si la respuesta fue útil)
- KPI #3: Adopción: ≥ 70% de usuarios piloto usan semanalmente

## Prioridad de Construcción
1. Ingestión de documentos TXT/PDF → indexación ChromaDB
2. Chat básico con RAG
3. Panel de documentos indexados
4. Citas de fuentes en respuestas
5. Historial de conversación
