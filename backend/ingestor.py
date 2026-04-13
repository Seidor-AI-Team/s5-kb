"""
ingestor.py — Procesamiento y chunking de documentos para ChromaDB
"""
import re
import io
from docx import Document as DocxDocument
from pypdf import PdfReader


def extract_text(file_bytes: bytes, filename: str) -> str:
    """Extrae texto de PDF, DOCX o TXT."""
    ext = filename.lower().split('.')[-1]
    if ext == 'pdf':
        reader = PdfReader(io.BytesIO(file_bytes))
        pages = []
        for i, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""
            if text.strip():
                pages.append(f"[Página {i}]\n{text}")
        return "\n\n".join(pages)
    elif ext == 'docx':
        document = DocxDocument(io.BytesIO(file_bytes))
        paragraphs = [paragraph.text.strip() for paragraph in document.paragraphs if paragraph.text.strip()]
        return "\n\n".join(paragraphs)
    elif ext in ('txt', 'md'):
        return file_bytes.decode('utf-8', errors='ignore')
    else:
        # Intenta como texto
        return file_bytes.decode('utf-8', errors='ignore')


def chunk_text(text: str, chunk_size: int = 800, overlap: int = 150) -> list[dict]:
    """
    Divide el texto en chunks con overlap.
    Retorna lista de { text, chunk_index }.
    """
    # Limpia espacios extra
    text = re.sub(r'\n{3,}', '\n\n', text.strip())
    words = text.split()
    chunks = []
    i = 0
    chunk_idx = 0

    while i < len(words):
        chunk_words = words[i:i + chunk_size]
        chunk_text = ' '.join(chunk_words)
        chunks.append({
            'text': chunk_text,
            'chunk_index': chunk_idx,
        })
        i += chunk_size - overlap
        chunk_idx += 1

    return chunks
