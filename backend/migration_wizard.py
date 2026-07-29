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


class MigrationWizard:

    def generate_plan(self, current_algorithm: str) -> dict:
        """
        Generate a 5-step quantum migration plan for the given algorithm.
        Uses VulnerabilityScanner to assess the current state.
        """
        scanner = VulnerabilityScanner()
        scan_result = scanner.scan(current_algorithm)

        steps = [
            {
                "step": 1,
                "title": "Identify Vulnerable Algorithms",
                "description": (
                    f"Current algorithm: {current_algorithm}. "
                    f"Risk level: {scan_result['risk_level']}. "
                    f"Reason: {scan_result['reason']}"
                ),
                "status": "completed",
            },
            {
                "step": 2,
                "title": "Map to PQC Replacement",
                "description": (
                    f"Recommended replacement: {scan_result['recommended_replacement']}. "
                    "Selected from NIST FIPS 203/204/205 finalized standards (August 2024). "
                    "Replacement was chosen to match the security level of the current algorithm."
                ),
                "status": "completed",
            },
            {
                "step": 3,
                "title": "Estimate Migration Complexity",
                "description": self._estimate_complexity(
                    current_algorithm, scan_result["recommended_replacement"]
                ),
                "status": "completed",
            },
            {
                "step": 4,
                "title": "Generate Migration Roadmap",
                "description": (
                    "Phase 1: Deploy PQC alongside existing classical encryption (hybrid mode). "
                    "Phase 2: Validate PQC performance in test environment with synthetic transactions. "
                    "Phase 3: Migrate critical transaction paths first (UPI real-time payments). "
                    "Phase 4: Deprecate classical algorithms across all systems after full validation."
                ),
                "status": "completed",
            },
            {
                "step": 5,
                "title": "Export Compliance Report",
                "description": (
                    "Migration plan documented and ready for export as PDF. "
                    "Report includes vulnerability assessment, replacement rationale, "
                    "complexity estimate, and phased roadmap for implementation "
                    "and audit teams."
                ),
                "status": "completed",
            },
        ]

        return {
            "current_algorithm": current_algorithm,
            "scan_result": scan_result,
            "steps": steps,
            "generated_at": datetime.datetime.now().isoformat(),
        }

    def _estimate_complexity(self, current_algo: str, replacement: str) -> str:
        high_complexity_markers = ["RSA", "ECDSA", "ECDH", "ECC", "DH"]
        if any(h in current_algo.upper() for h in high_complexity_markers):
            return (
                "HIGH complexity — RSA/ECC replacement requires updating key exchange protocols, "
                "certificate infrastructure, TLS configurations, and HSM firmware. "
                "Estimated effort: 3–6 months for a mid-size financial system with 50+ services."
            )
        return (
            "MEDIUM complexity — Hash algorithm or symmetric key size update. "
            "Library-level change with minimal protocol impact. "
            "Estimated effort: 2–4 weeks with standard testing and rollout."
        )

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
        risk_color_hex = "#ef4444" if scan["risk_level"] == "HIGH" else ("#f97316" if scan["risk_level"] == "MEDIUM" else "#22c55e")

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
            [Paragraph("Action Required", cell_label_style), Paragraph("Yes — Immediate migration advised" if scan["action_required"] else "No — Algorithm is quantum-safe", cell_value_style)],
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
            "References: NIST FIPS 203 (Kyber), FIPS 204 (Dilithium), FIPS 205 (SPHINCS+) — August 2024.",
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
