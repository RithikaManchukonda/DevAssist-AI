
from sentence_transformers import SentenceTransformer
import faiss
import numpy as np


# Load embedding model
print("Loading embedding model...")

embedding_model = SentenceTransformer("all-MiniLM-L6-v2")

print("Embedding model loaded successfully!")


def split_text(text, chunk_size=1000, overlap=200):
    """
    Split document text into smaller overlapping chunks.
    """

    text = text.strip()

    if not text:
        return []

    chunks = []
    start = 0

    while start < len(text):
        end = start + chunk_size

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= len(text):
            break

        start = end - overlap

    return chunks


def create_document_index(document_text):
    """
    Create embeddings and a FAISS index for a document.
    """

    chunks = split_text(document_text)

    if not chunks:
        raise ValueError("The uploaded document contains no readable text.")

    embeddings = embedding_model.encode(
        chunks,
        convert_to_numpy=True,
        normalize_embeddings=True,
        show_progress_bar=False
    )

    embeddings = np.asarray(embeddings, dtype="float32")

    dimension = embeddings.shape[1]

    index = faiss.IndexFlatIP(dimension)

    index.add(embeddings)

    return {
        "chunks": chunks,
        "index": index
    }


def retrieve_relevant_chunks(document_index, question, top_k=5):
    """
    Find the most relevant document chunks for a question.
    """

    question_embedding = embedding_model.encode(
        [question],
        convert_to_numpy=True,
        normalize_embeddings=True
    )

    question_embedding = np.asarray(
        question_embedding,
        dtype="float32"
    )

    total_chunks = len(document_index["chunks"])

    top_k = min(top_k, total_chunks)

    scores, indices = document_index["index"].search(
        question_embedding,
        top_k
    )

    relevant_chunks = []

    for idx in indices[0]:
        if idx >= 0:
            relevant_chunks.append(
                document_index["chunks"][idx]
            )

    return relevant_chunks
