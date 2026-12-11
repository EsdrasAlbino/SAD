# Geração do relatório em PDF

from __future__ import annotations

import io
from datetime import datetime

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.ticker import FuncFormatter  # noqa: E402
from reportlab.lib import colors  # noqa: E402
from reportlab.lib.pagesizes import A4  # noqa: E402
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet  # noqa: E402
from reportlab.lib.units import cm  # noqa: E402
from reportlab.platypus import (  # noqa: E402
    Image, KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

from reportlab.pdfbase import pdfmetrics  # noqa: E402
from reportlab.pdfbase.ttfonts import TTFont  # noqa: E402

from .promethee import FUNCTION_NAMES  # noqa: E402

# a fonte padrão (Helvetica) não tem φ, π e δ, então usamos a DejaVu Sans do matplotlib
_FONT_DIR = f"{matplotlib.get_data_path()}/fonts/ttf"
pdfmetrics.registerFont(TTFont("DejaVu", f"{_FONT_DIR}/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("DejaVu-Bold", f"{_FONT_DIR}/DejaVuSans-Bold.ttf"))
pdfmetrics.registerFontFamily("DejaVu", normal="DejaVu", bold="DejaVu-Bold",
                              italic="DejaVu", boldItalic="DejaVu-Bold")

INK = "#1f2937"
ACCENT = "#0f766e"
NEG = "#b45309"


def br(value: float, fmt: str = ".3f") -> str:
    return format(value, fmt).replace(".", ",")


def _fig_to_image(fig, width_cm: float) -> Image:
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=180, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    img = Image(buf)
    ratio = img.imageHeight / img.imageWidth
    img.drawWidth = width_cm * cm
    img.drawHeight = width_cm * cm * ratio
    return img


def _net_flow_chart(result: dict) -> Image:
    names = [r["alternative"] for r in result["ranking"]][::-1]
    values = [r["phi"] for r in result["ranking"]][::-1]
    fig, ax = plt.subplots(figsize=(6.4, 0.36 * len(names) + 0.8))
    ax.barh(names, values, color=[ACCENT if v >= 0 else NEG for v in values], height=0.6)
    ax.axvline(0, color="#9ca3af", linewidth=0.8)
    lim = max(abs(v) for v in values) * 1.3 or 1
    for y, v in enumerate(values):
        ax.text(v + (lim * 0.02 if v >= 0 else -lim * 0.02), y, br(v, "+.3f"), va="center",
                ha="left" if v >= 0 else "right", fontsize=8, color=INK)
    ax.set_xlim(-lim, lim)
    ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: br(v, ".1f")))
    ax.set_xlabel("Fluxo líquido φ (saldo)")
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    return _fig_to_image(fig, 14)


def _gaia_chart(result: dict, g: dict) -> Image:
    fig, ax = plt.subplots(figsize=(5.6, 5.6))
    alt = g["alternatives"]
    crit = g["criteria"]
    span = max([abs(v) for p in alt for v in p] + [1e-9])
    scale = span / max(max(abs(v) for p in crit for v in p), 1e-9) * 0.9
    for j, (x, y) in enumerate(crit):
        ax.annotate("", xy=(x * scale, y * scale), xytext=(0, 0),
                    arrowprops=dict(arrowstyle="->", color="#6b7280", lw=1))
        ax.text(x * scale * 1.1, y * scale * 1.1, f"f{j + 1}", fontsize=8, color="#374151",
                ha="center", va="center")
    px, py = g["decision_axis"]
    norm = (px**2 + py**2) ** 0.5 or 1
    ax.annotate("", xy=(px / norm * span, py / norm * span), xytext=(0, 0),
                arrowprops=dict(arrowstyle="-|>", color="#dc2626", lw=2))
    ax.text(px / norm * span * 1.12, py / norm * span * 1.12, "π", color="#dc2626", fontsize=11,
            ha="center", va="center")
    for name, (x, y) in zip(result["alternatives"], alt):
        ax.scatter([x], [y], color=ACCENT, s=36, zorder=3)
        ax.text(x, y + span * 0.05, name, ha="center", fontsize=9, color=INK)
    lim = span * 1.35
    ax.set_xlim(-lim, lim)
    ax.set_ylim(-lim, lim)
    ax.set_aspect("equal")
    ax.axhline(0, color="#e5e7eb", lw=0.6)
    ax.axvline(0, color="#e5e7eb", lw=0.6)
    ax.set_xticks([])
    ax.set_yticks([])
    ax.set_title(f"Plano GAIA · δ = {br(g['delta'] * 100, '.1f')}%", fontsize=10)
    return _fig_to_image(fig, 11)


def _table(data: list[list], text_cols: int = 1, col_widths=None) -> Table:
    t = Table(data, colWidths=col_widths, repeatRows=1, hAlign="LEFT")
    t.setStyle(TableStyle([
        ("FONT", (0, 0), (-1, -1), "DejaVu", 8),
        ("FONT", (0, 0), (-1, 0), "DejaVu-Bold", 8),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f3f4f6")),
        ("LINEBELOW", (0, 0), (-1, 0), 0.6, colors.HexColor("#9ca3af")),
        ("ALIGN", (0, 0), (text_cols - 1, -1), "LEFT"),
        ("ALIGN", (text_cols, 0), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#fafafa")]),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    return t


def _opt(value) -> str:
    return "" if value is None else br(value, "g")


def build_pdf(problem: dict, result: dict, g: dict, stab: list[dict]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm,
                            topMargin=1.8 * cm, bottomMargin=1.8 * cm,
                            title="Relatório PROMETHEE", author="PROMETHEE · SAD CIn-UFPE")
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("h1", parent=styles["Heading1"], fontName="DejaVu-Bold", fontSize=16,
                        textColor=colors.HexColor(INK))
    h2 = ParagraphStyle("h2", parent=styles["Heading2"], fontName="DejaVu-Bold", fontSize=12,
                        textColor=colors.HexColor(INK), spaceBefore=12)
    body = ParagraphStyle("body", parent=styles["BodyText"], fontName="DejaVu", fontSize=9, leading=12)
    cell = ParagraphStyle("cell", parent=body, fontSize=8, leading=10)

    def section(title: str, *flowables):
        return KeepTogether([Paragraph(title, h2), *flowables])

    title = problem.get("title") or "Problema de decisão"
    story = [
        Paragraph("Relatório PROMETHEE I e II", h1),
        Paragraph(f"{title} · gerado em {datetime.now():%d/%m/%Y %H:%M}", body),
        Spacer(1, 6),
    ]

    best = result["ranking"][0]
    story.append(Paragraph(
        f"<b>Melhor alternativa (PROMETHEE II): {best['alternative']}</b>, com fluxo líquido "
        f"φ = {br(best['phi'], '+.3f')}. Ordem completa: "
        + ", ".join(r["alternative"] for r in result["ranking"]) + ".", body))
    incomparable = result["promethee_i"]["incomparable"]
    if incomparable:
        pairs = "; ".join(f"{a} e {b}" for a, b in incomparable)
        story.append(Paragraph(
            f"PROMETHEE I: não dá para comparar {pairs} (uma tem mais força, a outra menos fraqueza).",
            body))

    rows = [["Posição", "Alternativa", "φ⁺ (força)", "φ⁻ (fraqueza)", "φ (saldo)"]]
    rows += [[f"{r['position']}º", r["alternative"], br(r["phi_plus"]), br(r["phi_minus"]),
              br(r["phi"], "+.3f")] for r in result["ranking"]]
    story.append(section("Ranking", _table(rows, text_cols=2), Spacer(1, 8), _net_flow_chart(result)))

    crit_rows = [["", "Critério", "Peso", "Sentido", "Função de preferência", "q", "p", "s"]]
    for j, (c, w) in enumerate(zip(problem["criteria"], result["weights"])):
        crit_rows.append([
            f"f{j + 1}", Paragraph(c["name"], cell), br(w), "maior" if c["sense"] == "max" else "menor",
            f"{c['fn_type']} · {FUNCTION_NAMES[c['fn_type']]}",
            _opt(c.get("q")), _opt(c.get("p")), _opt(c.get("s")),
        ])
    crit_table = _table(crit_rows, text_cols=5, col_widths=[0.9 * cm, 4.4 * cm, 1.3 * cm, 1.5 * cm,
                                                            5.0 * cm, 1.3 * cm, 1.3 * cm, 1.3 * cm])
    story.append(section("Critérios", crit_table))

    perf = [["Alternativa"] + [f"f{j + 1}" for j in range(len(problem["criteria"]))]]
    perf += [[a] + [br(v, "g") for v in row] for a, row in zip(problem["alternatives"], problem["matrix"])]
    story.append(section("Matriz de desempenho", _table(perf)))

    pi_rows = [["π(a, b)"] + result["alternatives"]]
    pi_rows += [[a] + ["-" if i == j else br(v) for j, v in enumerate(row)]
                for i, (a, row) in enumerate(zip(result["alternatives"], result["pi"]))]
    story.append(section(
        "Placares π(a, b)",
        Paragraph("Quanto a alternativa da linha é preferida à da coluna, juntando todos os "
                  "critérios (de 0 a 1).", body),
        Spacer(1, 4), _table(pi_rows)))

    story.append(section(
        "Mapa GAIA",
        Paragraph("Setas cinza: critérios (f1, f2…). Setas para o mesmo lado indicam critérios "
                  "parecidos; para lados opostos, critérios em conflito. Seta vermelha π: direção "
                  f"que os pesos apontam. δ = {br(g['delta'] * 100, '.1f')}% da informação cabe "
                  "neste plano.", body),
        _gaia_chart(result, g)))

    st_rows = [["Critério", "Peso atual", "1º lugar igual", "Ordem completa igual"]]
    for s in stab:
        st_rows.append([Paragraph(s["criterion"], cell), br(s["weight"]),
                        f"{br(s['first_place'][0])} a {br(s['first_place'][1])}",
                        f"{br(s['full_ranking'][0])} a {br(s['full_ranking'][1])}"])
    story.append(section(
        "Estabilidade dos pesos",
        Paragraph("Faixa em que o peso de cada critério pode variar (os demais reescalados na mesma "
                  "proporção) sem mudar o 1º lugar ou a ordem completa.", body),
        Spacer(1, 4),
        _table(st_rows, col_widths=[6 * cm, 2.3 * cm, 3.8 * cm, 4.2 * cm])))

    story.append(Spacer(1, 12))
    story.append(Paragraph(
        "Método: Brans, J. P.; Vincke, Ph.; Mareschal, B. How to select and how to rank projects: "
        "the PROMETHEE method. European Journal of Operational Research, 24, 228–238, 1986.", body))

    doc.build(story)
    return buf.getvalue()
