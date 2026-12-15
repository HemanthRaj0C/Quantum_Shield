"""
migration_wizard.py
──────────────────────────────────────────────────────────────────────────────
Generates a 5-step migration plan from a vulnerability scan result.
Exports the plan as a PDF using ReportLab — generated in memory (BytesIO),
never written to disk permanently.
──────────────────────────────────────────────────────────────────────────────
"""

from vulnerability_scanner import VulnerabilityScanner
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import mm
from io import BytesIO
import datetime


ROADMAPS = {
    "key-exchange": (
        "TLS configuration, key exchange code, key storage and hardware security module support.",
        "1. Enable hybrid key exchange beside the current one. 2. Measure size and delay. "
        "3. Require it on payment routes. 4. Retire the classical-only option."),
    "signature": (
        "Certificates, signing services, verification code on every client, and key ceremonies.",
        "1. List every place that signs or verifies. 2. Make verifiers accept both signatures. "
        "3. Move signers to the new algorithm. 4. Stop accepting the old signature."),
    "symmetric": (
        "Key length settings and stored keys; data at rest may need re-encryption.",
        "1. Issue 256-bit keys for new data. 2. Re-encrypt long-lived data. 3. Remove the shorter keys."),
    "hash": (
        "Code and protocols that compute or compare digests, and stored digests.",
        "1. Stop creating new digests with the old function. 2. Re-hash or re-sign stored records. "
        "3. Reject the old digests."),
    "unknown": (
        "Unknown until the algorithm has been identified.",
        "Identify the algorithm and where it is used before planning any change."),
}


class MigrationWizard:

    def generate_plan(self, current_algorithm: str) -> dict:
        """
        Generate a 5-step quantum migration plan for the given algorithm.
        Uses VulnerabilityScanner to assess the current state.
        """
        scanner = VulnerabilityScanner()
        scan_result = scanner.scan(current_algorithm)

        replacement = scan_result["recommended_replacement"]
        if not scan_result["action_required"]:
            work = "No algorithm change is needed. Keep it in the inventory and watch NIST guidance."
            roadmap = "Review at each yearly audit. Keep the algorithm replaceable by configuration."
        else:
            work, roadmap = ROADMAPS[scan_result["family"]]
        texts = [
            ("Assess the current algorithm",
             f"{current_algorithm}: risk {scan_result['risk_level']}. {scan_result['reason']}"),
            ("Choose the replacement", f"{replacement}."),
            ("List the work involved", work),
            ("Plan the roll-out", roadmap),
            ("Export the report", "Download this assessment as a PDF for audit and implementation teams."),
        ]
        return {
            "current_algorithm": current_algorithm,
            "scan_result": scan_result,
            "steps": [{"step": i, "title": t, "description": d}
                      for i, (t, d) in enumerate(texts, 1)],
            "generated_at": datetime.datetime.now().isoformat(),
        }

    def export_pdf(self, plan: dict) -> bytes:
        """
        Generate a PDF migration report in memory.
        Returns raw PDF bytes — caller decides what to do with them (send_file, save, etc.)
        """
        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            topMargin=12 * mm,
            bottomMargin=12 * mm,
            leftMargin=15 * mm,
            rightMargin=15 * mm,
        )
        styles = getSampleStyleSheet()
        story = []

        # ── Header ──────────────────────────────────────────────────────────
        title_style = ParagraphStyle(
            "CustomTitle",
            parent=styles["Title"],
            fontSize=18,
            leading=22,
            textColor=colors.HexColor("#0f172a"),
            spaceAfter=2,
        )
        subtitle_style = ParagraphStyle(
            "CustomSubtitle",
            parent=styles["Normal"],
            fontSize=9,
            textColor=colors.HexColor("#64748b"),
            spaceAfter=8,
        )

        story.append(Paragraph("QuantumShield Migration Report", title_style))
        story.append(Paragraph(
            f"Generated: {plan['generated_at'][:19].replace('T', ' ')} | "
            f"Algorithm: {plan['current_algorithm']}",
            subtitle_style,
        ))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#06b6d4")))
        story.append(Spacer(1, 8))

        # ── Vulnerability Assessment ─────────────────────────────────────────
        heading_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Heading2"],
            fontSize=13,
            leading=16,
            textColor=colors.HexColor("#0f172a"),
            spaceAfter=6,
        )
        story.append(Paragraph("Vulnerability Assessment", heading_style))
        scan = plan["scan_result"]
        risk_color_hex = {"HIGH": "#ef4444", "MEDIUM": "#f97316", "LOW": "#22c55e"}.get(scan["risk_level"], "#64748b")

        cell_header_style = ParagraphStyle("CellHeader", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white)
        cell_label_style = ParagraphStyle("CellLabel", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.HexColor("#334155"))
        cell_value_style = ParagraphStyle("CellValue", fontName="Helvetica", fontSize=8.5, textColor=colors.HexColor("#0f172a"), leading=11.5)
        cell_risk_style  = ParagraphStyle("CellRisk", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.HexColor(risk_color_hex))

        assessment_data = [
            [Paragraph("Field", cell_header_style), Paragraph("Value", cell_header_style)],
            [Paragraph("Current Algorithm", cell_label_style), Paragraph(str(plan["current_algorithm"]), cell_value_style)],
            [Paragraph("Risk Level", cell_label_style), Paragraph(str(scan["risk_level"]), cell_risk_style)],
            [Paragraph("Reason", cell_label_style), Paragraph(str(scan["reason"]), cell_value_style)],
            [Paragraph("Recommended Replacement", cell_label_style), Paragraph(str(scan["recommended_replacement"]), cell_value_style)],
            [Paragraph("Action Required", cell_label_style), Paragraph("Yes" if scan["action_required"] else "No", cell_value_style)],
        ]
        t = Table(assessment_data, colWidths=[45 * mm, 135 * mm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(t)
        story.append(Spacer(1, 10))

        # ── Migration Steps ──────────────────────────────────────────────────
        story.append(Paragraph("Migration Steps", heading_style))
        for step in plan["steps"]:
            step_style = ParagraphStyle(
                f"Step{step['step']}",
                fontName="Helvetica-Bold",
                textColor=colors.HexColor("#06b6d4"),
                fontSize=9.5,
                leading=12,
                spaceAfter=2,
            )
            step_desc_style = ParagraphStyle(
                f"StepDesc{step['step']}",
                parent=styles["Normal"],
                fontSize=8.5,
                leading=11.5,
                textColor=colors.HexColor("#334155"),
            )
            story.append(Paragraph(f"Step {step['step']}: {step['title']}", step_style))
            story.append(Paragraph(step["description"], step_desc_style))
            story.append(Spacer(1, 4))

        story.append(Spacer(1, 4))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e2e8f0")))
        story.append(Spacer(1, 4))

        # ── Footer note ──────────────────────────────────────────────────────
        footer_style = ParagraphStyle(
            "Footer",
            parent=styles["Normal"],
            fontSize=7.5,
            leading=10,
            textColor=colors.HexColor("#94a3b8"),
        )
        story.append(Paragraph(
            "Generated by QuantumShield — Post-Quantum Cryptography Migration Framework. "
            "References: NIST FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA), IR 8547.",
            footer_style,
        ))

        doc.build(story)
        return buffer.getvalue()


# ─── Self-test ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    wizard = MigrationWizard()

    print("=" * 60)
    print("  MIGRATION WIZARD — Self-test")
    print("=" * 60)

    plan = wizard.generate_plan("RSA-2048")

    print(f"\n📋 Migration plan for: {plan['current_algorithm']}")
    print(f"   Risk level    : {plan['scan_result']['risk_level']}")
    print(f"   Replacement   : {plan['scan_result']['recommended_replacement']}")
    print(f"   Generated at  : {plan['generated_at'][:19]}")
    print(f"\n   Steps ({len(plan['steps'])}):")
    for step in plan["steps"]:
        print(f"   ✅ Step {step['step']}: {step['title']}")

    assert len(plan["steps"]) == 5

    print(f"\n📄 Generating PDF...")
    pdf_bytes = wizard.export_pdf(plan)
    assert pdf_bytes[:4] == b"%PDF", "PDF must start with %PDF header"
    print(f"   PDF size      : {len(pdf_bytes):,} bytes")
    print(f"   PDF header    : {pdf_bytes[:8]}")
    print(f"\n✅ M8b complete — Migration Wizard working correctly")
