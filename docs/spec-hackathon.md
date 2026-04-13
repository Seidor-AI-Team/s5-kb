# PROYECTO - Macro Knowledge Base AI

**Nombre del POC:** Macro Institutional Knowledge AI

**Duración:** 4 semanas

**Sponsor:** Dirección General / CTO

**Objetivo:** Demostrar que la IA puede **organizar, buscar y reutilizar conocimiento histórico de la firma** para acelerar análisis y generación de contenido.

## Problema que resolvemos

Macro tiene **más de 25 años de proyectos, estudios y análisis**.

Ese conocimiento está distribuido en:

- SharePoint
- discos locales
- PDFs
- informes
- presentaciones
- propuestas

El problema no es falta de información.

El problema es **imposibilidad de encontrarla rápidamente**.

Hoy ocurre lo siguiente:

- los analistas **pierden horas buscando información**
- el conocimiento depende de **personas senior**
- es difícil reutilizar análisis históricos
- nuevos consultores **no saben qué conocimiento ya existe**

Resultado:

- baja productividad
- duplicación de trabajo
- pérdida de conocimiento institucional

## Qué vamos a construir (Solución)

El POC construirá un **motor de búsqueda inteligente de conocimiento institucional**.

Una plataforma que permitirá:

1. Buscar proyectos históricos
2. Consultar informes anteriores
3. Identificar experiencia institucional
4. Generar resúmenes automáticos

Todo usando **búsqueda semántica con IA**.

## Qué demostrará el POC

Que un consultor pueda hacer preguntas como:

- "¿Qué estudios hemos hecho sobre inflación en Perú?"
- "¿Tenemos proyectos relacionados con regulación financiera?"
- "¿Qué informes hablan de política fiscal en los últimos 10 años?"

Y obtener:

- documentos relevantes
- resumen automático
- referencias a las fuentes

## Proceso actual (AS-IS)

Hoy el proceso funciona así:

1. Analista necesita información histórica
2. Busca en SharePoint o discos
3. Revisa múltiples carpetas
4. Abre documentos manualmente
5. Lee PDFs completos
6. Extrae información relevante

Problemas:

- búsqueda lenta
- documentos mal clasificados
- información duplicada
- dependencia de memoria humana

Tiempo promedio: **30 minutos a varias horas por búsqueda.**

## Proceso futuro (TO-BE)

Con el sistema de IA:

1. El usuario escribe una pregunta.
   - Ejemplo: "Estudios sobre crecimiento económico en minería".
2. El sistema busca semánticamente en todos los documentos.
3. Devuelve:
   - documentos relevantes
   - fragmentos relevantes
   - resumen generado por IA
4. El usuario accede al documento original.

Tiempo esperado: **menos de 1 minuto.**

## Alcance del POC

Para mantener el POC realista se usará un subconjunto de información.

### Datos incluidos en el POC

Ejemplo:

- 20 informes históricos
- 20 CVs individuales
- 20 presentaciones
- 20 estudios relevantes
- 20 contratos, facturas, constancias

Fuentes:

- SharePoint
- carpetas compartidas

### Qué hará el POC

- indexar documentos
- permitir búsqueda semántica
- generar resúmenes automáticos
- mostrar fuentes

### Qué NO hará el POC

- no indexará todos los documentos históricos
- no generará propuestas automáticamente
- no tomará decisiones

Esto quedaría para un **MVP posterior**.

## Stack técnico

Arquitectura simple y rápida para el POC.

Componentes:

- **Document storage:** SharePoint / Cloud Storage
- **Vector database:** Pinecone o PG Vector
- **Embeddings:** OpenAI embeddings
- **LLM:** GPT-4.1 / GPT-4o
- **Interfaz:** web simple o chat interface

## KPIs de éxito

Para decidir si el POC funciona.

### KPI 1 — Tiempo de búsqueda

Baseline actual: 30–60 min

Target: <1 minuto

### KPI 2 — Relevancia de resultados

Usuarios piloto evalúan resultados.

Target: ≥80% respuestas útiles.

### KPI 3 — Adopción

Usuarios piloto utilizando el sistema.

Target: ≥70% lo usan semanalmente.

### KPI 4 — Reducción de tiempo de investigación

Medido en casos reales.

Target: ≥50% reducción.

## Equipo

### Sponsor

Dirección General / CTO

Responsabilidad:

- validar impacto
- decidir escalamiento

### Champion

Líder de investigación

Responsabilidad:

- definir documentos
- validar resultados

### Usuarios piloto

3–5 analistas.

Responsabilidad:

- probar sistema
- dar feedback

### Equipo IA

Seidor.

Roles:

- arquitecto IA
- ingeniero de datos
- desarrollador

## Timeline (4 semanas)

**Semana 1 — Preparación de Datos**

- Selección de documentos
- Limpieza de datos
- Ingestión inicial

**Semana 2 — Construcción del Modelo**

- Creación del índice vectorial
- Integración con LLM
- Desarrollo del primer prototipo

**Semana 3 — Experiencia de Usuario**

- Implementación de la interfaz de consulta
- Pruebas con usuarios

**Semana 4 — Validación y Cierre**

- Uso real del sistema
- Medición de KPIs
- Demo final

## Demo final

En la demo el sistema deberá demostrar:

Ejemplo real:

Usuario pregunta: "Estudios sobre inflación en américa Latina".

Sistema responde:

- lista de documentos relevantes
- resumen automático
- referencias

Tiempo total: menos de 10 segundos.

## Decisión Go / NoGo

Se pasa a MVP si:

- resultados relevantes >80%
- tiempo búsqueda <1 min
- usuarios quieren seguir usando

## Qué vendría después (MVP)

Si el POC funciona se puede expandir a:

- toda la base documental
- generación automática de propuestas
- copiloto de investigación
- recomendación de expertos internos

## Insight estratégico importante

Este proyecto no es solo un POC. Es la **infraestructura que habilita muchas otras iniciativas de IA**.

Ejemplos:

- Motor Go/NoGo de licitaciones
- Generador de propuestas
- Copiloto de investigación
- Asistente para analistas

Todos dependen de esta base.
