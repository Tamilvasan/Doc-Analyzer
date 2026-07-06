import os
from datetime import datetime
from typing import Dict, Any
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    """Custom canvas to generate dynamic running footers with page numbers (e.g. Page X of Y)."""
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 9)
        self.setFillColor(colors.HexColor("#64748B"))
        
        # Header (Top of every page after page 1)
        if self._pageNumber > 1:
            self.drawString(54, 750, "AI Legal Document Analyzer - Analysis Report")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(54, 742, letter[0] - 54, 742)
            
        # Footer
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(letter[0] - 54, 36, page_text)
        self.drawString(54, 36, f"Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} | Confidential")
        self.setStrokeColor(colors.HexColor("#E2E8F0"))
        self.setLineWidth(0.5)
        self.line(54, 48, letter[0] - 54, 48)
        
        self.restoreState()


class PDFExporter:
    @staticmethod
    def generate_report(filename: str, doc_metadata: Dict[str, Any], analysis: Dict[str, Any], output_path: str):
        """Generate a beautiful PDF analysis report."""
        doc = SimpleDocTemplate(
            output_path,
            pagesize=letter,
            rightMargin=54,
            leftMargin=54,
            topMargin=54,
            bottomMargin=54
        )

        styles = getSampleStyleSheet()
        
        # Custom Premium Color Palette styles
        title_style = ParagraphStyle(
            'ReportTitle',
            parent=styles['Heading1'],
            fontName='Helvetica-Bold',
            fontSize=24,
            leading=28,
            textColor=colors.HexColor("#1E3A8A"), # Deep Blue
            spaceAfter=6
        )
        
        subtitle_style = ParagraphStyle(
            'ReportSubtitle',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=10,
            leading=12,
            textColor=colors.HexColor("#475569"), # Slate
            spaceAfter=20
        )
        
        h1_style = ParagraphStyle(
            'ReportH1',
            parent=styles['Heading2'],
            fontName='Helvetica-Bold',
            fontSize=14,
            leading=18,
            textColor=colors.HexColor("#1E3A8A"),
            spaceBefore=14,
            spaceAfter=8,
            keepWithNext=True
        )

        h2_style = ParagraphStyle(
            'ReportH2',
            parent=styles['Heading3'],
            fontName='Helvetica-Bold',
            fontSize=11,
            leading=14,
            textColor=colors.HexColor("#0F172A"),
            spaceBefore=8,
            spaceAfter=4,
            keepWithNext=True
        )
        
        body_style = ParagraphStyle(
            'ReportBody',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9.5,
            leading=14,
            textColor=colors.HexColor("#334155"),
            spaceAfter=8
        )

        meta_label_style = ParagraphStyle(
            'MetaLabel',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#475569")
        )

        meta_val_style = ParagraphStyle(
            'MetaValue',
            parent=styles['Normal'],
            fontName='Helvetica',
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#0F172A")
        )

        risk_rating = analysis.get("risk_rating", "low").upper()
        risk_color = "#10B981" # Green
        if risk_rating == "MEDIUM":
            risk_color = "#F59E0B" # Orange
        elif risk_rating == "HIGH":
            risk_color = "#EF4444" # Red

        risk_style = ParagraphStyle(
            'RiskStyle',
            parent=styles['Normal'],
            fontName='Helvetica-Bold',
            fontSize=10,
            leading=12,
            textColor=colors.HexColor(risk_color)
        )

        story = []

        # --- COVER / HEADER ---
        story.append(Paragraph("AI LEGAL ANALYSIS REPORT", title_style))
        story.append(Paragraph("CONFIDENTIAL LEGAL COMPLIANCE & RISK SUMMARY", subtitle_style))
        story.append(Spacer(1, 10))

        # --- METADATA PANEL TABLE ---
        created_at_val = doc_metadata.get("created_at")
        if isinstance(created_at_val, datetime):
            date_str = created_at_val.strftime("%Y-%m-%d %H:%M")
        else:
            date_str = str(created_at_val)[:16] if created_at_val else "N/A"

        meta_data = [
            [Paragraph("Document Name:", meta_label_style), Paragraph(doc_metadata.get("filename", "N/A"), meta_val_style),
             Paragraph("Analysis Date:", meta_label_style), Paragraph(date_str, meta_val_style)],
            [Paragraph("Document Type:", meta_label_style), Paragraph(doc_metadata.get("file_type", "N/A").upper(), meta_val_style),
             Paragraph("Overall Risk Rating:", meta_label_style), Paragraph(risk_rating, risk_style)],
            [Paragraph("File Size:", meta_label_style), Paragraph(f"{round(doc_metadata.get('size_bytes', 0)/1024, 1)} KB", meta_val_style),
             Paragraph("Compliance Status:", meta_label_style), Paragraph("PROCESSED", meta_val_style)]
        ]

        meta_table = Table(meta_data, colWidths=[110, 140, 120, 134])
        meta_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#E2E8F0")),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#F1F5F9")),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 8),
            ('BOTTOMPADDING', (0,0), (-1,-1), 8),
            ('LEFTPADDING', (0,0), (-1,-1), 10),
            ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ]))
        story.append(meta_table)
        story.append(Spacer(1, 20))

        # --- SECTION 1: EXECUTIVE SUMMARY ---
        story.append(Paragraph("1. Executive Summary", h1_style))
        story.append(Paragraph(analysis.get("summary", "No summary provided."), body_style))
        story.append(Spacer(1, 10))

        # --- SECTION 2: RISK ANALYSIS & MITIGATION ---
        story.append(Paragraph("2. Risk Assessment & Rating", h1_style))
        story.append(Paragraph(f"<b>Risk Explanation:</b> {analysis.get('risk_explanation', 'No risk explanation provided.')}", body_style))
        story.append(Spacer(1, 10))

        # --- SECTION 3: KEY CLAUSES EXTRACTED ---
        story.append(Paragraph("3. Extracted Key Clauses", h1_style))
        
        clauses = analysis.get("clauses", {})
        if not clauses:
            story.append(Paragraph("No specific clauses were extracted or identified.", body_style))
        else:
            for clause_name, clause_info in clauses.items():
                # Format Name (e.g. Terms_Conditions -> Terms & Conditions)
                formatted_name = clause_name.replace("_", " ").title()
                
                # Check if it was found
                found = clause_info.get("found", False) if isinstance(clause_info, dict) else False
                if not found:
                    continue
                
                clause_text = clause_info.get("text", "")
                clause_summary = clause_info.get("summary", "")
                c_risk = clause_info.get("risk_level", "low").upper()
                c_explain = clause_info.get("explanation", "")

                c_color = "#10B981"
                if c_risk == "MEDIUM":
                    c_color = "#F59E0B"
                elif c_risk == "HIGH":
                    c_color = "#EF4444"

                story.append(Paragraph(f"{formatted_name} (Risk: <font color='{c_color}'><b>{c_risk}</b></font>)", h2_style))
                story.append(Paragraph(f"<b>Summary:</b> {clause_summary}", body_style))
                if c_explain:
                    story.append(Paragraph(f"<b>Risk Details:</b> {c_explain}", body_style))
                
                # Extract text box
                if clause_text:
                    cleaned_text = clause_text.strip()
                    if len(cleaned_text) > 400:
                        cleaned_text = cleaned_text[:400] + "..."
                    
                    text_table_data = [[Paragraph(f"<i>Original Text:</i><br/>{cleaned_text}", ParagraphStyle('ClauseText', parent=body_style, fontSize=8.5, leading=12))]]
                    text_table = Table(text_table_data, colWidths=[504])
                    text_table.setStyle(TableStyle([
                        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F1F5F9")),
                        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
                        ('VALIGN', (0,0), (-1,-1), 'TOP'),
                        ('TOPPADDING', (0,0), (-1,-1), 6),
                        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
                        ('LEFTPADDING', (0,0), (-1,-1), 8),
                        ('RIGHTPADDING', (0,0), (-1,-1), 8),
                    ]))
                    story.append(text_table)
                    story.append(Spacer(1, 10))

        # --- SECTION 4: SIMPLIFIED LANGUAGE ---
        story.append(Paragraph("4. Simplified Legal Explanation", h1_style))
        story.append(Paragraph(analysis.get("simplified_explanation", "No simplified explanation available."), body_style))
        story.append(Spacer(1, 15))

        # --- DISCLAIMER ---
        disclaimer_style = ParagraphStyle(
            'Disclaimer',
            parent=styles['Normal'],
            fontName='Helvetica-Oblique',
            fontSize=7.5,
            leading=10,
            textColor=colors.HexColor("#94A3B8"),
            spaceBefore=20
        )
        story.append(Paragraph(
            "Disclaimer: This report is generated using Artificial Intelligence (AI) algorithms for guidance and assistance. "
            "It does not constitute official legal advice or representation. Users are strongly advised to review these documents with "
            "a qualified attorney or legal advisor before making any decisions based on this report.",
            disclaimer_style
        ))

        # Build Document
        doc.build(story, canvasmaker=NumberedCanvas)
