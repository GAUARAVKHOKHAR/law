from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

import json
import faiss
import numpy as np
import datetime
import logging

from sentence_transformers import SentenceTransformer
from transformers import pipeline
from reportlab.pdfgen import canvas

# ==============================
# APP CONFIG
# ==============================

app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO)

# ==============================
# LOAD BNS DATASET
# ==============================

print("Loading BNS dataset...")

with open("bns.json", "r", encoding="utf-8") as f:
    bns_data = json.load(f)

sections = []
texts = []

for law in bns_data:

    text = f"""
    Section {law['section_number']}
    Title: {law['section_title']}
    Content: {law['content']}
    """

    sections.append(law)
    texts.append(text)

print(f"Loaded {len(sections)} law sections")

# ==============================
# LOAD LEGAL KNOWLEDGE GRAPH
# ==============================

try:

    with open("legal_graph.json", "r", encoding="utf-8") as f:
        legal_graph = json.load(f)

    print("Legal knowledge graph loaded")

except:

    legal_graph = {}
    print("Legal graph not found")

# ==============================
# LOAD EMBEDDING MODEL
# ==============================

print("Loading multilingual embedding model...")

model = SentenceTransformer(
    "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
)

print("Generating embeddings...")

embeddings = model.encode(texts)

dimension = embeddings.shape[1]

index = faiss.IndexFlatL2(dimension)
index.add(np.array(embeddings))

print("FAISS index ready")

# ==============================
# LOAD JUDGMENT SUMMARIZER
# ==============================

print("Loading judgment summarizer...")

summarizer = pipeline(
    "text-generation",
    model="facebook/bart-large-cnn"
)

# ==============================
# SEMANTIC SEARCH FUNCTION
# ==============================

def semantic_search(query, top_k=3):

    query_embedding = model.encode([query])

    distances, indices = index.search(np.array(query_embedding), top_k)

    results = []

    for idx in indices[0]:
        results.append(sections[idx])

    return results


# ==============================
# LEGAL CHATBOT
# ==============================

@app.route("/chat", methods=["POST"])
def chat():

    data = request.json
    query = data.get("query")

    if not query:
        return jsonify({"error": "Query required"}), 400

    results = semantic_search(query)

    response = []

    for law in results:

        response.append({
            "section_number": law["section_number"],
            "title": law["section_title"],
            "content": law["content"]
        })

    return jsonify({
        "query": query,
        "results": response
    })


# ==============================
# CASE ANALYSIS
# ==============================

@app.route("/analyze_case", methods=["POST"])
def analyze_case():

    data = request.json
    case = data.get("case")

    if not case:
        return jsonify({"error": "Case description required"}), 400

    laws = semantic_search(case)

    related = []

    for law in laws:

        title = law["section_title"]

        if title in legal_graph:
            related.extend(legal_graph[title])

    return jsonify({
        "case": case,
        "relevant_laws": laws,
        "related_crimes": related
    })


# ==============================
# FIR GENERATOR
# ==============================

@app.route("/generate_fir", methods=["POST"])
def generate_fir():

    data = request.json

    name = data.get("name")
    address = data.get("address")
    incident = data.get("incident")

    if not name or not incident:
        return jsonify({"error": "Missing required fields"}), 400

    date = datetime.datetime.now().strftime("%d-%m-%Y")

    fir_text = f"""
FIRST INFORMATION REPORT

Name: {name}
Address: {address}
Date: {date}

Incident Description:
{incident}

This complaint is submitted for legal investigation.
"""

    return jsonify({"fir": fir_text})


# ==============================
# FIR PDF DOWNLOAD
# ==============================

@app.route("/download_fir", methods=["POST"])
def download_fir():

    data = request.json
    text = data.get("text")

    if not text:
        return jsonify({"error": "No FIR text provided"}), 400

    filename = "fir_output.pdf"

    c = canvas.Canvas(filename)

    y = 800

    for line in text.split("\n"):
        c.drawString(50, y, line)
        y -= 20

    c.save()

    return send_file(filename, as_attachment=True)


# ==============================
# JUDGMENT SUMMARIZER
# ==============================

@app.route("/summarize", methods=["POST"])
def summarize():

    data = request.json
    text = data.get("text")

    if not text:
        return jsonify({"error": "Text required"}), 400

    prompt = f"Summarize the following legal judgment:\n{text}"

    result = summarizer(
        prompt,
        max_length=200,
        do_sample=False
    )

    summary = result[0]["generated_text"]

    return jsonify({
        "summary": summary
    })


# ==============================
# LEGAL SECTION EXPLORER
# ==============================

@app.route("/sections", methods=["GET"])
def get_sections():

    return jsonify({
        "total_sections": len(sections),
        "sections": sections
    })


# ==============================
# SYSTEM STATUS
# ==============================

@app.route("/")
def home():

    return jsonify({
        "system": "AI Legal Intelligence System",
        "status": "running",
        "total_law_sections": len(sections)
    })


# ==============================
# RUN SERVER
# ==============================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )