# Spec — Seguridad y Protección de Datos · S5-KB

**POC SEIDOR IA Lab · Grupo Macro (transversal)**
Versión: 1.0 — 2026-04-11

---

## Por qué esto importa

S5-KB concentra conocimiento institucional de 25+ años:
- Estudios macroeconómicos
- Propuestas comerciales
- Presentaciones internas
- Contratos, constancias y documentos históricos
- Material que hoy vive en SharePoint, discos y PDFs

El riesgo principal no es solo una filtración. También es **perder trazabilidad** de qué documento respalda una respuesta generada por IA.

---

## Riesgos actuales del POC

```mermaid
graph TD
    subgraph Critico["🔴 Crítico"]
        V1["OPENAI_API_KEY en .env local"]
        V2["API sin autenticación"]
        V3["Documentos sensibles podrían indexarse sin clasificación previa"]
    end

    subgraph Alto["🟡 Alto"]
        V4["CORS abierto a localhost de desarrollo"]
        V5["Sin rate limiting"]
        V6["Sin separación entre documentos demo y reales"]
    end

    subgraph Medio["🟠 Medio"]
        V7["Historial de chat en memoria de sesión"]
        V8["ChromaDB local sin encriptación at-rest"]
        V9["Sin auditoría de consultas por usuario"]
    end

    style Critico fill:#2a1015,stroke:#F06565,color:#ECEDF2
    style Alto fill:#2a1f0a,stroke:#F59E0B,color:#ECEDF2
    style Medio fill:#1C1F2B,stroke:#525460,color:#ECEDF2
```

---

## Flujo de datos del POC

```mermaid
flowchart LR
    U["Usuario"] -->|sube PDF/TXT/DOCX| FE["Frontend React"]
    FE -->|POST /api/documents/upload| API["FastAPI"]
    API -->|extrae texto + chunking| ING["ingestor.py"]
    ING -->|chunks| CH["ChromaDB local"]

    U -->|pregunta en chat| FE
    FE -->|POST /api/chat/stream| API
    API -->|retrieval| CH
    API -->|contexto recuperado| OA["OpenAI GPT-4o"]
    OA -->|respuesta| API
    API -->|SSE| FE
    FE -->|muestra answer + sources| U

    style API fill:#1C1F2B,stroke:#1E72D9,color:#ECEDF2
    style CH fill:#1C1F2B,stroke:#E8B960,color:#ECEDF2
    style OA fill:#1C1F2B,stroke:#2EAD63,color:#ECEDF2
```

---

## Principios mínimos para la hackathon

| Medida | Estado actual | Recomendación |
|--------|---------------|---------------|
| **Datos demo separados** | Parcial | Mantener `data/documentos/` solo con datos ficticios para demo |
| **Trazabilidad** | Sí | Toda respuesta debe mostrar fuentes (`doc_name` + `chunk_index`) |
| **CORS** | Dev only | Mantener restringido a `localhost:5175` y hosts explícitos |
| **Secrets** | `.env` local | Nunca commitear claves reales; migrar a vault en MVP |
| **Clasificación documental** | No | Definir qué tipos de documento pueden ser indexados |
| **Retención** | No | Limpiar `chroma_db` al terminar demos con material sensible |
| **Logs** | Mínimos | No loggear prompts ni documentos completos en producción |

---

## Controles recomendados por fase

### Fase 1 — Hackathon / POC

- [ ] Usar solo documentos demo o anonimizados
- [ ] Verificar `.env` en `.gitignore`
- [ ] No desplegar el backend públicamente sin auth
- [ ] Limpiar la base vectorial antes de usar datos nuevos sensibles
- [ ] Mantener visible en UI que la respuesta es una ayuda de búsqueda, no una decisión automática

### Fase 2 — MVP

- [ ] Autenticación con Azure AD / SSO
- [ ] Roles por tipo de documento y área
- [ ] Audit log de búsqueda: quién preguntó, cuándo y qué documentos se consultaron
- [ ] Separación entre índices por dominio (económico, legal, comercial, RRHH, etc.)
- [ ] Política de clasificación antes de indexar

### Fase 3 — Producción

- [ ] Secrets en Azure Key Vault
- [ ] ChromaDB/Vector DB con storage seguro y backup
- [ ] Encriptación at-rest y en tránsito
- [ ] Rate limiting + observabilidad
- [ ] DLP y revisión legal para documentos institucionales

---

## Reglas operativas para esta POC

1. **No usar documentos reales altamente sensibles** en la demo si no están anonimizados.
2. **Toda respuesta debe citar fuentes** para reducir alucinación y facilitar validación humana.
3. **El chat no reemplaza revisión experta**; solo acelera búsqueda y síntesis.
4. **No exponer la app a internet pública** durante el hackathon sin autenticación.
5. **Separar claramente demo data de data real** para evitar contaminación del índice.

---

## Checklist rápido para Mauro antes de demo

- [ ] `OPENAI_API_KEY` presente solo en `.env` local
- [ ] `data/documentos/` contiene solo material demo
- [ ] `seed` carga correctamente documentos ficticios
- [ ] Chat devuelve respuesta con fuentes visibles
- [ ] Preview corre solo en entorno local
- [ ] Si se usaron documentos reales para prueba, limpiar `chroma_db` después
