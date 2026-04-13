import { useState, useRef, useEffect, useCallback, useMemo, type ChangeEvent, type KeyboardEvent } from 'react'
import { useDropzone } from 'react-dropzone'
import toast, { Toaster } from 'react-hot-toast'
import { BookText, Database, FileUp, Globe, LoaderCircle, MoonStar, Send, Sparkles, SunMedium, Trash2, Waves, Search, ShieldCheck, X, User, Bot, FileText, Clock, ChevronLeft, ChevronRight, Eye } from 'lucide-react'
import MarkdownRenderer from './MarkdownRenderer'

interface DocumentItem {
  id: string
  name: string
  type: string
  uploaded_at: string
  chunk_count: number
}

interface Source {
  doc_name: string
  excerpt: string
  chunk_index: number
}

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
}

const suggestedQuestions = [
  'Resume los riesgos del sector minero con diagrama de flujo',
  'Crea tabla comparativa: minería vs política fiscal',
  'Visualiza el proceso de transmisión de precios commodities al PBI',
  '¿Qué hallazgos hay sobre créditos PYME? Usa tabla',
]

function getDocIcon(type: string) {
  if (type === 'pdf') return 'PDF'
  if (type === 'docx') return 'DOCX'
  if (type === 'md') return 'MD'
  return 'TXT'
}

// ---------- Grupo Macro Logo ----------
function GrupoMacroLogo({ height = 30 }: { height?: number }) {
  const w = Math.round(height * (180 / 48))
  return (
    <svg width={w} height={height} viewBox="0 0 180 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Grupo Macro">
      <rect x="0" y="2" width="9" height="44" rx="1.5" fill="#2EAD63"/>
      <rect x="13" y="2" width="9" height="44" rx="1.5" fill="#2EAD63"/>
      <rect x="26" y="2" width="9" height="44" rx="1.5" fill="#2EAD63"/>
      <text x="44" y="21" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="17" fill="#2EAD63" letterSpacing="2">GRUPO</text>
      <text x="44" y="42" fontFamily="Plus Jakarta Sans, Arial, sans-serif" fontWeight="800" fontSize="17" fill="#2EAD63" letterSpacing="2">MACRO</text>
    </svg>
  )
}

// ---------- Document Modal Component ----------
interface DocumentSummary {
  id: string
  name: string
  type: string
  chunk_count: number
  uploaded_at: string
  summary?: string
}

function DocumentModal({ doc, isOpen, onClose }: { doc: DocumentSummary | null; isOpen: boolean; onClose: () => void }) {
  const [summary, setSummary] = useState<string>('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && doc) {
      setLoading(true)
      fetch(`/api/documents/${doc.id}/summary`)
        .then(res => res.json())
        .then(data => {
          setSummary(data.summary || 'No hay resumen disponible para este documento.')
        })
        .catch(() => {
          setSummary('Error al cargar el resumen del documento.')
        })
        .finally(() => setLoading(false))
    }
  }, [isOpen, doc])

  if (!isOpen || !doc) return null

  return (
    <div className="doc-modal-overlay" onClick={onClose}>
      <div className="doc-modal" onClick={e => e.stopPropagation()}>
        <div className="doc-modal-header">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-dim)' }}>
              <FileText size={20} color="var(--accent)" />
            </div>
            <div>
              <h3 className="doc-modal-title">{doc.name}</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {getDocIcon(doc.type)} · Subido el {new Date(doc.uploaded_at).toLocaleDateString()}
              </p>
            </div>
          </div>
          <button className="doc-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="doc-modal-content">
          <div className="doc-modal-stats">
            <div className="doc-stat-card">
              <div className="doc-stat-value">{doc.chunk_count}</div>
              <div className="doc-stat-label">Chunks</div>
            </div>
            <div className="doc-stat-card">
              <div className="doc-stat-value">{getDocIcon(doc.type)}</div>
              <div className="doc-stat-label">Formato</div>
            </div>
            <div className="doc-stat-card">
              <div className="doc-stat-value">RAG</div>
              <div className="doc-stat-label">Indexado</div>
            </div>
          </div>

          <div className="doc-summary-box">
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Sparkles size={14} color="var(--accent)" />
              Resumen del documento
            </h4>
            {loading ? (
              <div className="flex items-center gap-3 py-4">
                <LoaderCircle size={16} className="animate-spin" style={{ color: 'var(--accent)' }} />
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Generando resumen con IA...</span>
              </div>
            ) : (
              <div className="text-sm" style={{ color: 'var(--text)', lineHeight: '1.7' }}>
                {summary}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- Pagination Component ----------
function Pagination({ currentPage, totalPages, totalItems, onPageChange }: { currentPage: number; totalPages: number; totalItems: number; onPageChange: (page: number) => void }) {
  return (
    <div className="pagination">
      <span className="pagination-info">
        {totalItems} documentos · Página {currentPage} de {totalPages}
      </span>
      <div className="pagination-controls">
        <button
          className="pagination-btn"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          <ChevronLeft size={14} />
        </button>
        <span className="pagination-page">{currentPage}</span>
        <button
          className="pagination-btn"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}

export default function App() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `## Bienvenido a S5-KB

Soy el **asistente de conocimiento institucional** de Grupo Macro.

### Capacidades principales

| Capacidad | Descripcion |
|-----------|-------------|
| Busqueda semantica | Encuentra informacion por conceptos |
| Respuestas estructuradas | Markdown con tablas y listas |
| Diagramas Mermaid | Visualiza procesos y flujos |
| Citas verificables | Cada dato con su documento fuente |

### Prueba estas consultas:
- "Resume los **riesgos del sector minero** con diagrama de flujo"
- "Crea una **tabla comparativa** de proyecciones 2023-2025"
- "Visualiza el **proceso de transmision** de commodities al PBI"
- "Que hallazgos hay sobre **creditos PYME**? Usa tabla"

> Tip: Pide explicitamente "diagrama", "tabla" o "comparacion" para ver el formato enriquecido.

Carga documentos con el boton **Demo** o arrastra archivos PDF/TXT/DOCX.`,
    },
  ])
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const DOCS_PER_PAGE = 20
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [query, setQuery] = useState('')
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('theme') as 'dark' | 'light') || 'dark')

  // Paginación
  const filteredDocs = useMemo(() => {
    if (!query) return documents
    return documents.filter(d => d.name.toLowerCase().includes(query.toLowerCase()))
  }, [documents, query])

  const totalPages = Math.ceil(filteredDocs.length / DOCS_PER_PAGE) || 1
  const paginatedDocs = useMemo(() => {
    const start = (currentPage - 1) * DOCS_PER_PAGE
    return filteredDocs.slice(start, start + DOCS_PER_PAGE)
  }, [filteredDocs, currentPage])

  const handleDocClick = (doc: DocumentItem) => {
    setSelectedDoc(doc)
    setIsModalOpen(true)
  }
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/documents')
      const data = await res.json()
      setDocuments(data.documents || [])
    } catch {
      toast.error('No pude cargar los documentos indexados')
    }
  }, [])

  useEffect(() => {
    fetchDocuments()
  }, [fetchDocuments])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const filteredDocuments = useMemo(
    () => documents.filter((doc: DocumentItem) => doc.name.toLowerCase().includes(query.toLowerCase())),
    [documents, query],
  )

  const onDrop = useCallback(async (files: File[]) => {
    if (!files[0]) return
    setUploading(true)
    const formData = new FormData()
    formData.append('file', files[0])

    try {
      const res = await fetch('/api/documents/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'No se pudo indexar el archivo')
      toast.success(`Documento indexado: ${data.name}`)
      await fetchDocuments()
    } catch (error: any) {
      toast.error(error.message || 'Error al indexar documento')
    } finally {
      setUploading(false)
    }
  }, [fetchDocuments])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1,
  })

  const deleteDoc = async (id: string) => {
    try {
      const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('No se pudo eliminar el documento')
      toast.success('Documento eliminado del índice')
      await fetchDocuments()
    } catch (error: any) {
      toast.error(error.message || 'Error eliminando documento')
    }
  }

  const seedDemo = async () => {
    setSeeding(true)
    try {
      const res = await fetch('/api/seed', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'No se pudieron cargar los documentos demo')
      toast.success(data.message)
      await fetchDocuments()
    } catch (error: any) {
      toast.error(error.message || 'Error al cargar documentos demo')
    } finally {
      setSeeding(false)
    }
  }

  const streamMessage = async (message: string, history: Message[]) => {
    const res = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        history: history.map(item => ({ role: item.role, content: item.content })),
      }),
    })

    if (!res.ok || !res.body) {
      const fallback = await res.text()
      throw new Error(fallback || 'No se pudo iniciar el stream de respuesta')
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    setMessages((current: Message[]) => [...current, { role: 'assistant', content: '', sources: [] }])

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split('\n\n')
      buffer = events.pop() || ''

      for (const event of events) {
        if (!event.startsWith('data: ')) continue
        const payload = JSON.parse(event.slice(6))

        if (payload.type === 'token') {
          setMessages((current: Message[]) => {
            const copy = [...current]
            const last = copy[copy.length - 1]
            if (last?.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: `${last.content}${payload.value}` }
            }
            return copy
          })
        }

        if (payload.type === 'complete') {
          setMessages((current: Message[]) => {
            const copy = [...current]
            const last = copy[copy.length - 1]
            if (last?.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: payload.answer, sources: payload.sources }
            }
            return copy
          })
        }
      }
    }
  }

  const sendMessage = async (preset?: string) => {
    const content = (preset ?? input).trim()
    if (!content || loading) return

    const userMessage: Message = { role: 'user', content }
    const history = [...messages, userMessage]
    setMessages(history)
    setInput('')
    setLoading(true)

    try {
      await streamMessage(content, messages)
    } catch (error: any) {
      setMessages((current: Message[]) => [...current, { role: 'assistant', content: `No pude generar la respuesta: ${error.message || 'error desconocido'}` }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="kb-shell dot-grid noise-overlay">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
          },
        }}
      />

      {/* ── Header Grupo Macro / SEIDOR ── */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        height: '56px',
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
        background: 'var(--bg-card)',
        position: 'fixed',
        top: 0, left: 0, right: 0,
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%', maxWidth: '1400px', margin: '0 auto' }}>
          {/* Grupo Macro Logo */}
          <GrupoMacroLogo height={26} />

          <div style={{ width: '1px', height: '24px', background: 'var(--border)' }} />

          {/* SEIDOR + S5-KB */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: '700', fontSize: '13px', letterSpacing: '0.04em', color: 'var(--text-sub)' }}>SEIDOR</span>
            <span style={{ color: 'var(--border-hi)', fontSize: '13px' }}>/</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent)', fontWeight: '500' }}>S5-KB</span>
          </div>

          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase',
            padding: '2px 8px', borderRadius: '3px',
            background: 'var(--accent-dim)', border: '1px solid rgba(200,152,64,0.3)', color: 'var(--accent)',
          }}>Hackathon 2026</span>

          <div style={{ flex: 1 }} />

          {/* Right side info */}
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
            Knowledge Base AI · RAG
          </span>
        </div>
      </header>

      <div className="kb-layout" style={{ marginTop: '56px' }}>
        <aside className="kb-sidebar glass-card kb-panel animate-fade-up-1">
          <div className="p-4 pb-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Database size={16} style={{ color: 'var(--accent)' }} />
                <h1 className="text-lg font-extrabold">S5-KB</h1>
              </div>
              <button
                onClick={() => setTheme((current: 'dark' | 'light') => current === 'dark' ? 'light' : 'dark')}
                className="grid h-8 w-8 place-items-center rounded-lg"
                style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                title="Cambiar tema"
              >
                {theme === 'dark' ? <SunMedium size={14} /> : <MoonStar size={14} />}
              </button>
            </div>
            <div className="header-accent-line mt-3" />
          </div>

          <div className="px-4 pb-3">
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5" style={{ color: 'var(--text-sub)' }}>
                <BookText size={12} /> {documents.length} docs
              </span>
              <span style={{ color: 'var(--border)' }}>|</span>
              <span className="flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
                <Sparkles size={12} /> RAG listo
              </span>
            </div>
          </div>

          <div className="px-4 pb-3">
            <div className="flex gap-2">
              <div {...getRootProps()} className={`upload-zone flex-1 p-3 flex items-center justify-center gap-2 text-xs glass-card-hover ${isDragActive ? 'active' : ''}`}>
                <input {...getInputProps()} />
                {uploading ? <LoaderCircle size={14} className="animate-spin" /> : <FileUp size={14} />}
                <span>{uploading ? 'Indexando…' : 'Arrastra PDF/TXT/DOCX'}</span>
              </div>
              <button onClick={seedDemo} disabled={seeding} className="btn-primary px-3 py-2 text-xs disabled:opacity-60">
                {seeding ? '…' : 'Demo'}
              </button>
            </div>
          </div>

          <div className="px-4 pb-2">
            <div className="relative">
              <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-sub)' }} />
              <input
                className="input-dark pl-8 py-2 text-xs"
                value={query}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
                placeholder="Buscar documentos..."
              />
            </div>
          </div>

          <div className="doc-list-container">
            {filteredDocs.length === 0 ? (
              <div className="text-center py-8 animate-fade-up-4" style={{ color: 'var(--text-sub)' }}>
                <Globe size={20} style={{ color: 'var(--accent)' }} className="mx-auto mb-2" />
                <p className="text-xs">Sin documentos. Carga la demo para probar.</p>
              </div>
            ) : (
              <>
                {paginatedDocs.map((doc: DocumentItem) => (
                  <div key={doc.id} className="doc-item" onClick={() => handleDocClick(doc)}>
                    <div className="doc-item-header">
                      <span className="doc-item-type">{getDocIcon(doc.type)}</span>
                      <div className="doc-item-actions">
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteDoc(doc.id) }}
                          className="p-1.5 rounded-lg transition hover:opacity-80"
                          title="Eliminar"
                          style={{ color: 'var(--red)' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <p className="doc-item-name">{doc.name}</p>
                    <div className="doc-item-meta">
                      <span className="flex items-center gap-1">
                        <Database size={10} /> {doc.chunk_count} chunks
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={10} /> {new Date(doc.uploaded_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
                {filteredDocs.length > DOCS_PER_PAGE && (
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={filteredDocs.length}
                    onPageChange={setCurrentPage}
                  />
                )}
              </>
            )}
          </div>

          <div className="border-t px-4 py-2" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
              <span className="flex items-center gap-1"><ShieldCheck size={10} /> Fuentes consultadas</span>
              <span className="mono">:8005</span>
            </div>
          </div>
        </aside>

        <main className="kb-chat glass-card kb-panel animate-fade-up-2">
          <div className="border-b px-4 py-3 flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2">
              <Waves size={14} style={{ color: 'var(--accent)' }} />
              <span className="text-sm font-semibold">Knowledge Base AI</span>
            </div>
            <div className="flex gap-2">
              <span className="text-[10px] px-2 py-1 rounded-full flex items-center gap-1" style={{ background: 'var(--bg-elevated)', color: 'var(--text-sub)' }}>
                <Sparkles size={10} /> Citas
              </span>
              <span className="text-[10px] px-2 py-1 rounded-full flex items-center gap-1" style={{ background: 'var(--bg-elevated)', color: 'var(--text-sub)' }}>
                <Database size={10} /> ChromaDB
              </span>
            </div>
          </div>

          <div className="chat-messages">
            <div className="chat-container">
              {messages.map((message: Message, index: number) => (
                <div key={`${message.role}-${index}`} className={`message-row ${message.role}`}>
                  <div className="message-wrapper">
                    <div className={`message-avatar ${message.role}`}>
                      {message.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className="message-content">
                      <div className="message-header">
                        {message.role === 'user' ? 'Tú' : 'S5-KB Assistant'}
                      </div>
                      <div className={`message-bubble ${message.role === 'user' ? 'message-user' : 'message-assistant'}`}>
                        {message.content ? (
                          <MarkdownRenderer content={message.content} />
                        ) : loading && index === messages.length - 1 ? (
                          ' '
                        ) : null}
                      </div>
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-3 w-full space-y-2">
                          <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Fuentes consultadas</p>
                          {message.sources.map((source: Source, sourceIndex: number) => (
                            <div key={`${source.doc_name}-${sourceIndex}`} className="source-card">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-medium truncate">{source.doc_name}</p>
                                <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ background: 'var(--accent)', color: '#151515' }}>#{sourceIndex + 1}</span>
                              </div>
                              <p className="mt-1 text-[11px] leading-4 line-clamp-2" style={{ color: 'var(--text-muted)' }}>{source.excerpt}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="message-row assistant">
                  <div className="message-wrapper">
                    <div className="message-avatar assistant">
                      <Bot size={14} />
                    </div>
                    <div className="message-content">
                      <div className="message-header">S5-KB Assistant</div>
                      <div className="message-bubble message-assistant" style={{ width: '80px', padding: '16px' }}>
                        <div className="typing-indicator flex gap-2">
                          <span />
                          <span />
                          <span />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="border-t px-4 py-4" style={{ borderColor: 'var(--border)' }}>
            <div className="mx-auto max-w-4xl">
              {documents.length > 0 && messages.length === 1 && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {suggestedQuestions.slice(0, 3).map(question => (
                    <button
                      key={question}
                      onClick={() => sendMessage(question)}
                      className="text-[11px] px-3 py-1.5 rounded-full transition hover:opacity-80"
                      style={{ background: 'var(--bg-elevated)', color: 'var(--text-sub)', border: '1px solid var(--border)' }}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              )}

              <div className="chat-input-wrapper">
                <textarea
                  value={input}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value)}
                  onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      sendMessage()
                    }
                  }}
                  placeholder="Pregunta sobre proyectos, estudios, sectores..."
                  className="chat-input"
                />
                <button
                  onClick={() => sendMessage()}
                  disabled={loading || !input.trim()}
                  className="chat-send-btn"
                >
                  {loading ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
                <span>Enter envía · Shift+Enter nueva línea</span>
                <span className="mono">SSE · OpenAI · ChromaDB</span>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Document Modal */}
      <DocumentModal
        doc={selectedDoc}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  )
}
