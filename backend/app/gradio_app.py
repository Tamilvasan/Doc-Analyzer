import os
import gradio as gr
import asyncio
from app.database import db
from app.services.ai_analyzer import ai_analyzer
from app.services.document_processor import document_processor

def get_documents_list():
    """Helper to retrieve documents for dropdown in Gradio (runs sync wrapper around async db)."""
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        docs = loop.run_until_complete(db.get_all_documents())
        loop.close()
        return [f"{d['id']} - {d['filename']}" for d in docs]
    except Exception as e:
        return [f"Error loading docs: {e}"]

def run_gradio_chat(doc_info: str, question: str, history):
    if not doc_info or " - " not in doc_info:
        return history + [("Please select a valid document.", "No document selected.")], ""
    
    doc_id = doc_info.split(" - ")[0]
    
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        res = ai_analyzer.answer_question(doc_id, question)
        loop.close()
        
        answer = res.get("answer", "No response.")
        conf = res.get("confidence_score", 0.0)
        
        reply = f"{answer}\n\n[Confidence Score: {conf}%]"
        return history + [(question, reply)], ""
    except Exception as e:
        return history + [(question, f"Error: {e}")], ""

def run_gradio_analysis(raw_text: str, doc_info: str):
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    
    try:
        if raw_text.strip():
            # Run analysis on raw text input
            analysis = ai_analyzer.analyze_document(raw_text)
        elif doc_info and " - " not in doc_info == False:
            doc_id = doc_info.split(" - ")[0]
            doc = loop.run_until_complete(db.get_document(doc_id))
            if doc:
                text = document_processor.extract_text(doc["file_path"], doc["file_type"])
                analysis = ai_analyzer.analyze_document(text)
            else:
                analysis = {"error": "Document not found."}
        else:
            analysis = {"error": "Provide either raw text or select a document."}
    except Exception as e:
        analysis = {"error": f"Analysis failed: {e}"}
        
    loop.close()
    return json.dumps(analysis, indent=2)

def build_gradio_interface():
    import json # imported here to be safe
    
    theme = gr.themes.Soft(
        primary_hue="blue",
        secondary_hue="slate",
        font=[gr.themes.GoogleFont("Inter"), "Arial", "sans-serif"]
    )

    with gr.Blocks(theme=theme, title="AI Legal Testing Panel") as demo:
        gr.Markdown(
            """
            # 📜 AI Legal Testing Panel
            This Gradio interface allows developers and administrators to directly test the RAG chatbot pipeline, similarity searching, and legal clause extraction features.
            """
        )
        
        with gr.Tab("RAG Chatbot Tester"):
            with gr.Row():
                with gr.Column(scale=1):
                    doc_dropdown = gr.Dropdown(
                        label="Select Uploaded Document",
                        choices=get_documents_list(),
                        interactive=True
                    )
                    refresh_btn = gr.Button("🔄 Refresh Documents List", size="sm")
                    
                with gr.Column(scale=3):
                    chatbot = gr.Chatbot(label="Chat History")
                    msg_input = gr.Textbox(
                        label="Ask a question about the document...",
                        placeholder="e.g. What are the payment terms?",
                        lines=1
                    )
                    with gr.Row():
                        submit_btn = gr.Button("Ask AI", variant="primary")
                        clear_btn = gr.Button("Clear Chat")
            
            # Events
            def refresh_dropdown():
                return gr.update(choices=get_documents_list())
                
            refresh_btn.click(fn=refresh_dropdown, outputs=doc_dropdown)
            
            submit_btn.click(
                fn=run_gradio_chat, 
                inputs=[doc_dropdown, msg_input, chatbot], 
                outputs=[chatbot, msg_input]
            )
            msg_input.submit(
                fn=run_gradio_chat, 
                inputs=[doc_dropdown, msg_input, chatbot], 
                outputs=[chatbot, msg_input]
            )
            clear_btn.click(fn=lambda: None, outputs=chatbot, queue=False)

        with gr.Tab("Clause Extractor & Simplifier"):
            with gr.Row():
                with gr.Column(scale=2):
                    text_input = gr.Textbox(
                        label="Paste Legal Clauses (or leave blank and select a document above)",
                        placeholder="Paste contract text here...",
                        lines=12
                    )
                    analyze_btn = gr.Button("Analyze Clauses", variant="primary")
                with gr.Column(scale=3):
                    json_output = gr.Code(
                        label="Extracted Analysis JSON Output",
                        language="json",
                        lines=15
                    )
                    
            analyze_btn.click(
                fn=run_gradio_analysis,
                inputs=[text_input, doc_dropdown],
                outputs=json_output
            )

    return demo
