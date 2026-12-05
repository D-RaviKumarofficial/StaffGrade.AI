"""Minimal PDF generation for result reports."""

from logging import getLogger

logger = getLogger(__name__)


def _escape(value: str) -> str:
    """Escape text for a PDF string literal.

    Use: Prevents report text from breaking the PDF content stream.
    Input: value (str).
    Return: Escaped ASCII string.
    """

    try:
        ascii_value = value.encode("latin-1", "replace").decode("latin-1")
        return ascii_value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    except Exception as exc:
        logger.exception("Failed to escape PDF text")
        raise RuntimeError("Failed to escape PDF text") from exc


def build_result_report_pdf(title: str, lines: list[str]) -> bytes:
    """Build a single-page PDF result report.

    Use: Serves staff and student report download endpoints without extra deps.
    Input: report title and body lines.
    Return: PDF bytes.
    """

    try:
        text_lines = [title, ""] + lines
        content_parts = ["BT", "/F1 11 Tf", "50 750 Td", "14 TL"]
        for line in text_lines:
            content_parts.append(f"({_escape(str(line)[:110])}) Tj")
            content_parts.append("T*")
        content_parts.append("ET")
        stream = "\n".join(content_parts).encode("latin-1")

        objects: list[bytes] = [
            b"<< /Type /Catalog /Pages 2 0 R >>",
            b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            (
                b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
                b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>"
            ),
            b"<< /Length " + str(len(stream)).encode("ascii") + b" >>\nstream\n"
            + stream
            + b"\nendstream",
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        ]

        pdf = bytearray(b"%PDF-1.4\n")
        offsets: list[int] = []
        for index, body in enumerate(objects, start=1):
            offsets.append(len(pdf))
            pdf.extend(f"{index} 0 obj\n".encode("ascii"))
            pdf.extend(body)
            pdf.extend(b"\nendobj\n")

        xref_offset = len(pdf)
        pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
        pdf.extend(b"0000000000 65535 f \n")
        for offset in offsets:
            pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
        pdf.extend(
            (
                f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
                f"startxref\n{xref_offset}\n%%EOF\n"
            ).encode("ascii")
        )
        return bytes(pdf)
    except Exception as exc:
        logger.exception("Failed to build PDF report")
        raise RuntimeError("Failed to build PDF report") from exc
