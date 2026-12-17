
import re
import math
from collections import Counter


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


def tokenize(text):
    """
    Convert text into lowercase searchable words.
    """

    return re.findall(r"\b[a-zA-Z0-9_]+\b", text.lower())


def create_document_index(document_text):
    """
    Create a lightweight BM25 search index.
    No machine learning model or heavy dependencies required.
    """

    chunks = split_text(document_text)

    if not chunks:
        raise ValueError(
            "The uploaded document contains no readable text."
        )

    tokenized_chunks = [
        tokenize(chunk) for chunk in chunks
    ]

    document_frequencies = Counter()

    for tokens in tokenized_chunks:
        document_frequencies.update(set(tokens))

    total_chunks = len(chunks)

    inverse_document_frequency = {}

    for word, frequency in document_frequencies.items():
        inverse_document_frequency[word] = math.log(
            1 + (
                total_chunks - frequency + 0.5
            ) / (
                frequency + 0.5
            )
        )

    total_words = sum(
        len(tokens) for tokens in tokenized_chunks
    )

    average_document_length = (
        total_words / total_chunks
        if total_chunks else 0
    )

    return {
        "chunks": chunks,
        "tokenized_chunks": tokenized_chunks,
        "idf": inverse_document_frequency,
        "average_length": average_document_length
    }


def retrieve_relevant_chunks(document_index, question, top_k=5):
    """
    Retrieve the most relevant chunks using BM25 scoring.
    """

    query_tokens = tokenize(question)

    if not query_tokens:
        return []

    chunks = document_index["chunks"]
    tokenized_chunks = document_index["tokenized_chunks"]
    idf = document_index["idf"]

    average_length = document_index["average_length"]

    k1 = 1.5
    b = 0.75

    scored_chunks = []

    for index, tokens in enumerate(tokenized_chunks):

        word_counts = Counter(tokens)
        document_length = len(tokens)

        score = 0.0

        for word in query_tokens:

            frequency = word_counts.get(word, 0)

            if frequency == 0:
                continue

            word_idf = idf.get(word, 0)

            denominator = frequency + k1 * (
                1 - b + b * (
                    document_length / average_length
                    if average_length else 0
                )
            )

            score += word_idf * (
                frequency * (k1 + 1)
            ) / denominator

        scored_chunks.append(
            (score, index)
        )

    scored_chunks.sort(
        key=lambda item: item[0],
        reverse=True
    )

    relevant_chunks = []

    for score, index in scored_chunks[:top_k]:

        if score > 0:
            relevant_chunks.append(chunks[index])

    return relevant_chunks
