import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import type { Components } from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'
import mermaid from 'mermaid'

interface MarkdownRendererProps {
  content: string
}

type ChildrenProp = { children?: React.ReactNode }
type CodeProps = { children?: React.ReactNode; className?: string }
type LinkProps = { children?: React.ReactNode; href?: string }

// Inicializar Mermaid
mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'strict',
  fontFamily: 'DM Sans, sans-serif',
})

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [diagramsRendered, setDiagramsRendered] = useState(false)

  useEffect(() => {
    if (containerRef.current && !diagramsRendered) {
      const mermaidBlocks = containerRef.current.querySelectorAll('.language-mermaid, .mermaid')
      
      if (mermaidBlocks.length > 0) {
        mermaidBlocks.forEach((block, index) => {
          const id = `mermaid-${Date.now()}-${index}`
          const code = block.textContent || ''
          
          // Crear wrapper con título para el diagrama
          const wrapper = document.createElement('div')
          wrapper.className = 'mermaid-wrapper my-4'
          
          const header = document.createElement('div')
          header.className = 'mermaid-header'
          header.innerHTML = '<span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px;">Diagrama</span>'
          
          const container = document.createElement('div')
          container.className = 'mermaid-diagram flex justify-center'
          container.id = id
          
          wrapper.appendChild(header)
          wrapper.appendChild(container)
          
          try {
            mermaid.render(id + '-svg', code).then((result) => {
              container.innerHTML = result.svg
              block.parentElement?.replaceWith(wrapper)
            }).catch((err) => {
              console.error('Mermaid error:', err)
              // En caso de error, mostrar el codigo como bloque de texto en vez de error feo
              const pre = document.createElement('pre')
              pre.className = 'text-xs bg-[var(--bg-card)] p-3 rounded overflow-x-auto'
              pre.style.color = 'var(--text-sub)'
              pre.textContent = code
              container.innerHTML = ''
              container.appendChild(pre)
              wrapper.querySelector('.mermaid-header')?.remove()
              block.parentElement?.replaceWith(wrapper)
            })
          } catch (err) {
            console.error('Mermaid sync error:', err)
          }
        })
        
        setDiagramsRendered(true)
      }
    }
  }, [content, diagramsRendered])

  // Reset diagramsRendered cuando cambia el contenido
  useEffect(() => {
    setDiagramsRendered(false)
  }, [content])

  return (
    <div ref={containerRef} className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ children }: ChildrenProp) => (
            <h1 className="text-lg font-bold mt-4 mb-2 text-[var(--accent)]">{children}</h1>
          ),
          h2: ({ children }: ChildrenProp) => (
            <h2 className="text-base font-semibold mt-3 mb-2 text-[var(--text)]">{children}</h2>
          ),
          h3: ({ children }: ChildrenProp) => (
            <h3 className="text-sm font-medium mt-2 mb-1 text-[var(--text-sub)]">{children}</h3>
          ),
          p: ({ children }: ChildrenProp) => (
            <p className="mb-2 leading-relaxed">{children}</p>
          ),
          ul: ({ children }: ChildrenProp) => (
            <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>
          ),
          ol: ({ children }: ChildrenProp) => (
            <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>
          ),
          li: ({ children }: ChildrenProp) => (
            <li className="text-sm">{children}</li>
          ),
          code: ({ children, className }: CodeProps) => {
            const isMermaid = className?.includes('language-mermaid') || className === 'mermaid'
            const isInline = !className
            
            if (isMermaid) {
              return <code className="mermaid hidden">{children}</code>
            }
            
            if (isInline) {
              return (
                <code className="px-1.5 py-0.5 rounded text-xs bg-[var(--bg-elevated)] text-[var(--accent)]">
                  {children}
                </code>
              )
            }
            
            return (
              <pre className="bg-[var(--bg-elevated)] p-3 rounded-lg overflow-x-auto my-2">
                <code className={`${className} text-xs font-mono`}>{children}</code>
              </pre>
            )
          },
          pre: ({ children }: ChildrenProp) => {
            const child = children as React.ReactElement
            const className = child?.props?.className || ''
            
            if (className.includes('language-mermaid') || className === 'mermaid') {
              return <>{children}</>
            }
            
            return <>{children}</>
          },
          blockquote: ({ children }: ChildrenProp) => (
            <blockquote className="border-l-2 border-[var(--accent)] pl-3 my-2 italic text-[var(--text-sub)]">
              {children}
            </blockquote>
          ),
          table: ({ children }: ChildrenProp) => (
            <div className="overflow-x-auto my-2">
              <table className="w-full text-xs border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }: ChildrenProp) => (
            <thead className="bg-[var(--bg-elevated)]">{children}</thead>
          ),
          th: ({ children }: ChildrenProp) => (
            <th className="px-2 py-1.5 text-left font-semibold border-b border-[var(--border)]">{children}</th>
          ),
          td: ({ children }: ChildrenProp) => (
            <td className="px-2 py-1 border-b border-[var(--border)]">{children}</td>
          ),
          a: ({ children, href }: LinkProps) => (
            <a href={href} className="text-[var(--seidor-blue)] hover:underline" target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          strong: ({ children }: ChildrenProp) => (
            <strong className="font-semibold text-[var(--text)]">{children}</strong>
          ),
          em: ({ children }: ChildrenProp) => (
            <em className="italic">{children}</em>
          ),
        } as Components}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
