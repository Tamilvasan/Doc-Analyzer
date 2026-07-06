import os
import json
import logging
import re
import urllib.request
import urllib.error
from typing import Dict, Any, List, Optional
from app.config import settings
from app.services.document_processor import document_processor

logger = logging.getLogger("ai_analyzer")

class AIAnalyzer:
    def __init__(self):
        self.provider = settings.LLM_PROVIDER.lower()
        logger.info(f"AI Analyzer initialized with provider: {self.provider}")

    def _call_api(self, url: str, headers: Dict[str, str], data: Dict[str, Any]) -> str:
        """Helper to make HTTP POST requests safely."""
        # Avoid Cloudflare block (error 1010) by adding browser-like User-Agent
        req_headers = headers.copy()
        if "User-Agent" not in req_headers:
            req_headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        req_data = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(url, data=req_data, headers=req_headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                res = response.read().decode("utf-8")
                return res
        except urllib.error.URLError as e:
            logger.error(f"HTTP request error: {e}")
            raise RuntimeError(f"API request failed: {e}")

    def _call_gemini(self, prompt: str) -> str:
        """Call the Gemini API."""
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY is not set.")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key={settings.GEMINI_API_KEY}"
        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [{"parts": [{"text": prompt}]}]
        }
        res = self._call_api(url, headers, payload)
        res_json = json.loads(res)
        try:
            return res_json["candidates"][0]["content"]["parts"][0]["text"]
        except (KeyError, IndexError) as e:
            logger.error(f"Unexpected Gemini API response structure: {res_json}. Error: {e}")
            raise RuntimeError("Failed to parse response from Gemini API.")

    def _call_groq(self, prompt: str) -> str:
        """Call the Groq API (using configured model)."""
        if not settings.GROQ_API_KEY:
            raise ValueError("GROQ_API_KEY is not set.")
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {settings.GROQ_API_KEY}"
        }
        payload = {
            "model": settings.GROQ_MODEL,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.2
        }
        res = self._call_api(url, headers, payload)
        res_json = json.loads(res)
        try:
            return res_json["choices"][0]["message"]["content"]
        except (KeyError, IndexError) as e:
            logger.error(f"Unexpected Groq API response structure: {res_json}. Error: {e}")
            raise RuntimeError("Failed to parse response from Groq API.")

    def _call_ollama(self, prompt: str) -> str:
        """Call local Ollama instance."""
        url = f"{settings.OLLAMA_API_URL.rstrip('/')}/api/generate"
        headers = {"Content-Type": "application/json"}
        payload = {
            "model": settings.OLLAMA_MODEL,
            "prompt": prompt,
            "stream": False
        }
        res = self._call_api(url, headers, payload)
        res_json = json.loads(res)
        try:
            return res_json["response"]
        except KeyError as e:
            logger.error(f"Unexpected Ollama API response structure: {res_json}. Error: {e}")
            raise RuntimeError("Failed to parse response from Ollama.")

    def _call_huggingface(self, prompt: str) -> str:
        """Call Hugging Face Inference API."""
        if not settings.HF_API_TOKEN:
            raise ValueError("HF_API_TOKEN is not set.")
        # Default model: Mistral-7B-Instruct
        url = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2"
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {settings.HF_API_TOKEN}"
        }
        payload = {
            "inputs": f"<s>[INST] {prompt} [/INST]",
            "parameters": {"max_new_tokens": 1024, "temperature": 0.2}
        }
        res = self._call_api(url, headers, payload)
        res_json = json.loads(res)
        try:
            if isinstance(res_json, list) and len(res_json) > 0:
                text = res_json[0].get("generated_text", "")
                # Clean up instruction template if model echoed it
                if "[INST]" in text:
                    text = text.split("[/INST]")[-1]
                return text.strip()
            return str(res_json)
        except Exception as e:
            logger.error(f"Hugging Face response parse error: {e}")
            raise RuntimeError("Failed to parse Hugging Face response.")

    def query_llm(self, prompt: str) -> str:
        """Route prompt to configured LLM provider with fallback options."""
        if self.provider == "mock":
            return self._smart_mock_query(prompt)

        try:
            if self.provider == "gemini":
                return self._call_gemini(prompt)
            elif self.provider == "groq":
                return self._call_groq(prompt)
            elif self.provider == "ollama":
                return self._call_ollama(prompt)
            elif self.provider == "huggingface":
                return self._call_huggingface(prompt)
            else:
                raise ValueError(f"Unknown provider: {self.provider}")
        except Exception as e:
            logger.warning(f"LLM Provider {self.provider} failed: {e}. Falling back to Smart Mock analyzer.")
            return self._smart_mock_query(prompt)

    def _smart_mock_query(self, prompt: str) -> str:
        """Provide automated answers based on common prompt requests for Mock mode."""
        # Check if it's a structural analysis prompt
        if "JSON" in prompt and "clauses" in prompt:
            # We will perform rule-based regex extraction in the analyze_document function directly.
            # So this handler should not usually get hit or just return a structure.
            return "{}"
        
        # Check if it's a Q&A prompt
        if "Context:" in prompt and "Question:" in prompt:
            # Extract Context and Question from prompt
            context_match = re.search(r"Context:\s*(.*?)\s*Question:", prompt, re.DOTALL)
            question_match = re.search(r"Question:\s*(.*)", prompt)
            
            context = context_match.group(1) if context_match else ""
            question = question_match.group(1) if question_match else ""
            
            return self._smart_mock_rag_answer(context, question)
            
        return "I am operating in development offline mode. Please configure a valid LLM API key in the .env file to enable full cognitive AI analysis."

    def _smart_mock_rag_answer(self, context: str, question: str) -> str:
        """Construct a contextual answer from the given chunks in Mock mode."""
        question_lower = question.lower()
        
        # Look for sentences or lines in context matching question terms
        sentences = re.split(r"(?<=[.!?])\s+", context)
        matching_sentences = []
        
        # Key terms from question
        terms = [t for t in re.split(r"\W+", question_lower) if len(t) > 3]
        
        for sent in sentences:
            sent_lower = sent.lower()
            match_count = sum(1 for term in terms if term in sent_lower)
            if match_count > 0:
                matching_sentences.append((sent, match_count))
                
        # Sort by match count descending
        matching_sentences.sort(key=lambda x: x[1], reverse=True)
        
        if matching_sentences:
            best_sentence = matching_sentences[0][0]
            # Formulate answer
            return f"Based on the document context: \"{best_sentence.strip()}\"\n\nThis answers your query regarding: '{question.strip()}'."
        
        # Direct chunk output if we couldn't match sentences
        if context.strip():
            first_chunk = context.split("\n\n")[0]
            if len(first_chunk) > 300:
                first_chunk = first_chunk[:300] + "..."
            return f"According to the document sections retrieved, here is the relevant text found:\n\n{first_chunk}\n\n(Note: Connect an active LLM provider for conversational reasoning.)"
            
        return "The document does not appear to contain relevant information answering this specific question. Please try rephrasing or search for a different term."

    def analyze_document(self, text: str) -> Dict[str, Any]:
        """Perform legal analysis. If using an LLM, uses structured prompts. If Mock/Fallback, uses regex extraction."""
        if self.provider == "mock":
            return self._run_regex_analysis(text)
        
        # Construct detailed system prompt for the LLM
        prompt = f"""
You are an expert AI Legal Counsel. Analyze the following legal document text and return a detailed report in STRICT JSON format.
Do not return any conversational text outside of the JSON block.

The output JSON MUST follow this exact schema:
{{
  "summary": "Concise high-level executive summary of the document (3-5 sentences).",
  "risk_rating": "low" | "medium" | "high",
  "risk_explanation": "Detailed explanation of overall liability and legal exposure identified in this document.",
  "simplified_explanation": "Explain the document in extremely simple terms (layman's terms) so a non-lawyer can understand obligations and rights.",
  "clauses": {{
    "Terms_Conditions": {{
      "found": true/false,
      "text": "Exact text containing the terms and conditions or duration/scope of agreement.",
      "summary": "Brief explanation of this clause.",
      "risk_level": "low" | "medium" | "high",
      "explanation": "Why this clause holds a risk or is compliant."
    }},
    "Confidentiality": {{
      "found": true/false,
      "text": "Exact text regarding confidentiality, NDA, non-disclosure, trade secrets, etc.",
      "summary": "Brief explanation of what is kept secret and how long.",
      "risk_level": "low" | "medium" | "high",
      "explanation": "Risk profile of confidentiality requirements."
    }},
    "Payment_Terms": {{
      "found": true/false,
      "text": "Exact text regarding fees, invoices, billing cycle, late fees, payments, taxes.",
      "summary": "Brief explanation of payment obligation.",
      "risk_level": "low" | "medium" | "high",
      "explanation": "Payment risks (e.g. late fees, interest, pricing changes)."
    }},
    "Termination": {{
      "found": true/false,
      "text": "Exact text regarding how to end the agreement, notice periods, breach, cure period, post-termination.",
      "summary": "Brief explanation of termination requirements.",
      "risk_level": "low" | "medium" | "high",
      "explanation": "Risks of termination clauses (e.g. abrupt termination, penalties)."
    }},
    "Liability": {{
      "found": true/false,
      "text": "Exact text regarding liability limits, indemnification, damages, warranties, disclaimers.",
      "summary": "Brief summary of liability ceilings and indemnity.",
      "risk_level": "low" | "medium" | "high",
      "explanation": "Risk levels of indemnity/liability caps (e.g. unlimited liability is high risk)."
    }}
  }}
}}

Ensure all exact texts extracted are copied verbatim from the document text. If a clause is not found, set "found" to false, and leave fields empty.

Document text:
\"\"\"
{text}
\"\"\"
"""
        try:
            response_str = self.query_llm(prompt)
            # Find JSON block in response
            json_match = re.search(r"({.*})", response_str, re.DOTALL)
            if json_match:
                response_str = json_match.group(1)
            
            analysis_data = json.loads(response_str)
            # Basic validation
            required_keys = ["summary", "risk_rating", "clauses"]
            if not all(k in analysis_data for k in required_keys):
                raise ValueError("JSON missing key fields.")
            return analysis_data
        except Exception as e:
            logger.error(f"Failed to perform LLM analysis: {e}. Falling back to regex analysis.")
            return self._run_regex_analysis(text)

    def _run_regex_analysis(self, text: str) -> Dict[str, Any]:
        """Perform heuristic legal keyword and regex analysis for fast mock fallback."""
        lines = text.split("\n")
        
        # Subroutine to search sections
        def find_clause(keywords: List[str], window: int = 6) -> Dict[str, Any]:
            for i, line in enumerate(lines):
                line_lower = line.lower()
                if any(kw in line_lower for kw in keywords):
                    # Found match, grab window of lines around it
                    start = max(0, i - 1)
                    end = min(len(lines), i + window)
                    extracted_text = "\n".join(lines[start:end]).strip()
                    
                    # Compute risk level based on aggressive words
                    risk = "low"
                    explain = "Clause is standard and compliant."
                    if any(w in extracted_text.lower() for w in ["indemnify", "unlimited", "interest", "penalty", "sole discretion", "immediate", "breach"]):
                        risk = "high"
                        explain = "Contains restrictive terminology (e.g., penalties, indemnification, or sole discretion rights) which increases legal exposure."
                    elif any(w in extracted_text.lower() for w in ["late fee", "notice", "written consent", "confidential", "liability"]):
                        risk = "medium"
                        explain = "Contains standard terms requiring notification or restriction, which should be monitored."
                        
                    kw_matched = [kw for kw in keywords if kw in line_lower][0]
                    return {
                        "found": True,
                        "text": extracted_text,
                        "summary": f"Identified section regarding {kw_matched} detailing obligations.",
                        "risk_level": risk,
                        "explanation": explain
                    }
            return {"found": False, "text": "", "summary": "", "risk_level": "low", "explanation": ""}

        # Extract clauses
        clauses = {
            "Terms_Conditions": find_clause(["term of", "duration of agreement", "effective date", "scope of service", "agreement shall commence"]),
            "Confidentiality": find_clause(["confidential", "non-disclosure", "proprietary information", "trade secret", "nda"]),
            "Payment_Terms": find_clause(["payment", "invoice", "fee", "billing", "reimbursement", "pricing"]),
            "Termination": find_clause(["terminate", "termination", "cancel", "notice period", "cure period"]),
            "Liability": find_clause(["liability", "indemnification", "indemnify", "damage", "warrant", "limitation of"])
        }

        # Calculate overall risk
        high_count = sum(1 for c in clauses.values() if c.get("risk_level") == "high")
        med_count = sum(1 for c in clauses.values() if c.get("risk_level") == "medium")
        
        if high_count > 0:
            overall_risk = "high"
            risk_explain = "High risk flagged due to aggressive indemnification, liability rules, or penalty terms."
        elif med_count > 1:
            overall_risk = "medium"
            risk_explain = "Medium risk due to multiple clauses requiring notifications, payment limits, or confidentiality agreements."
        else:
            overall_risk = "low"
            risk_explain = "Low risk. Document consists of standard terms with no obvious liability spikes."

        # Generate summary
        doc_type = "Legal Agreement"
        if "disclosure" in text.lower() or "nda" in text.lower() or "confidential" in text.lower():
            doc_type = "Non-Disclosure Agreement (NDA)"
        elif "lease" in text.lower() or "tenant" in text.lower() or "landlord" in text.lower():
            doc_type = "Lease Agreement"
        elif "service" in text.lower() or "consulting" in text.lower() or "client" in text.lower():
            doc_type = "Service Agreement"
            
        summary = f"This is a {doc_type} establishing formal relationships between parties. "
        clauses_found = [c.replace("_", " ") for c, v in clauses.items() if v["found"]]
        if clauses_found:
            summary += f"We identified key clauses relating to: {', '.join(clauses_found)}. "
        summary += f"The contract overall risk profile is assessed as {overall_risk.upper()}."

        simplified = f"This {doc_type} lays out rules you must follow. "
        if clauses["Confidentiality"]["found"]:
            simplified += "You must keep the shared information secret and not tell others. "
        if clauses["Payment_Terms"]["found"]:
            simplified += "It explains how much you will pay or get paid, and when payments are due. "
        if clauses["Termination"]["found"]:
            simplified += "Either party can end this contract if they follow the stated notice procedures. "
        if clauses["Liability"]["found"]:
            simplified += "It limits how much money you can sue for if things go wrong."

        return {
            "summary": summary,
            "risk_rating": overall_risk,
            "risk_explanation": risk_explain,
            "simplified_explanation": simplified,
            "clauses": clauses
        }

    def answer_question(self, doc_id: str, question: str) -> Dict[str, Any]:
        """Use RAG to search FAISS database and formulate answers with confidence scoring."""
        # 1. Similarity search in FAISS
        relevant_chunks = document_processor.similarity_search(doc_id, question, k=3)
        
        context = ""
        highest_similarity = 0.0
        
        if relevant_chunks:
            context = "\n\n".join([chunk["page_content"] for chunk in relevant_chunks])
            # FAISS distance score: lower is closer. L2 distance.
            # Convert FAISS distance to a 0-1 confidence score
            # Usually for sentence transformers, L2 score is around 0.5-1.5
            best_score = relevant_chunks[0]["score"]
            # Map score to confidence percentage: 
            # if score is near 0, confidence is 1.0. If score is >= 1.5, confidence is near 0.3
            confidence = max(0.3, min(0.99, 1.0 - (best_score / 2.0)))
        else:
            confidence = 0.0

        # If context is empty, we can't answer
        if not context.strip():
            return {
                "answer": "I could not find any relevant text in the document related to your query.",
                "confidence_score": 0.0
            }

        # 2. Formulate LLM Prompt
        prompt = f"""
You are an expert AI Legal Assistant. Answer the user's question regarding the uploaded legal document using ONLY the context provided below.
If you cannot answer using the context, state that the document does not contain this information. Do not fabricate facts.

Context:
\"\"\"
{context}
\"\"\"

Question:
{question}

Answer:
"""
        # 3. Query LLM
        answer = self.query_llm(prompt)
        
        # Clean answer formatting
        answer = answer.strip()
        
        return {
            "answer": answer,
            "confidence_score": round(confidence * 100, 1)
        }

ai_analyzer = AIAnalyzer()
