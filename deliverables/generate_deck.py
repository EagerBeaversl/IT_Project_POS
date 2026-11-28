"""FreetownPOS COMP318 defense deck. Source of truth: docs/FreetownPOS_COMP318_15_Slide_Presentation_Deck.md"""
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "presentation.pptx")

BG = RGBColor(0x0A, 0x0E, 0x1A)
CARD = RGBColor(0x13, 0x1B, 0x2E)
CARD2 = RGBColor(0x1A, 0x24, 0x3D)
LIME = RGBColor(0xA3, 0xE6, 0x35)
TEAL = RGBColor(0x10, 0xB9, 0x81)
MUTED = RGBColor(0x9A, 0xA7, 0xBF)
WHITE = RGBColor(0xF5, 0xF7, 0xFA)
RED = RGBColor(0xF4, 0x72, 0x5E)
DISPLAY = "Archivo Black"
BODY = "Inter"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
page = {"n": 0}


def new_slide():
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = BG
    page["n"] += 1
    return s


def text(s, x, y, w, h, value, size=16, color=WHITE, bold=False, font=BODY,
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, space_after=0):
    box = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    lines = value if isinstance(value, list) else [value]
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(space_after)
        r = p.add_run()
        r.text = line
        f = r.font
        f.size = Pt(size)
        f.bold = bold
        f.name = font
        f.color.rgb = color
    return box


def shape(s, kind, x, y, w, h, fill=CARD, line=None, radius=None):
    shp = s.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.shadow.inherit = False
    if fill is None:
        shp.fill.background()
    else:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(1)
    if radius is not None and kind == MSO_SHAPE.ROUNDED_RECTANGLE:
        shp.adjustments[0] = radius
    return shp


def card(s, x, y, w, h, accent=None, fill=CARD):
    c = shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h, fill=fill, radius=0.06)
    if accent is not None:
        shape(s, MSO_SHAPE.RECTANGLE, x + 0.25, y, w - 0.5, 0.06, fill=accent)
    return c


def header(s, kicker, title):
    text(s, 0.6, 0.45, 12, 0.3, kicker.upper(), size=11, color=LIME, bold=True)
    text(s, 0.6, 0.78, 12.2, 0.9, title, size=28, font=DISPLAY)
    text(s, 0.6, 7.0, 8, 0.3, "FREETOWNPOS  ·  COMP318 MAJOR PROJECT DEFENSE", size=9, color=MUTED)
    text(s, 11.7, 7.0, 1.0, 0.3, f"{page['n']:02d} / 15", size=9, color=MUTED, align=PP_ALIGN.RIGHT)


def bullets(s, x, y, w, h, items, size=15, gap=10):
    box = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(gap)
        mark = p.add_run()
        mark.text = "▸  "
        mark.font.size = Pt(size)
        mark.font.color.rgb = LIME
        mark.font.name = BODY
        if isinstance(item, tuple):
            lead, rest = item
            r1 = p.add_run()
            r1.text = lead + " "
            r1.font.bold = True
            r1.font.size = Pt(size)
            r1.font.color.rgb = WHITE
            r1.font.name = BODY
            body = rest
        else:
            body = item
        r2 = p.add_run()
        r2.text = body
        r2.font.size = Pt(size)
        r2.font.color.rgb = MUTED if isinstance(item, tuple) else WHITE
        r2.font.name = BODY
    return box


def stat(s, x, y, w, big, label, color=LIME):
    text(s, x, y, w, 0.9, big, size=44, color=color, font=DISPLAY)
    text(s, x, y + 0.95, w, 0.7, label, size=13, color=MUTED)


def arrow(s, x, y, w=0.45, h=0.3, color=LIME):
    shape(s, MSO_SHAPE.RIGHT_ARROW, x, y, w, h, fill=color)


def chip(s, x, y, w, label, fill=CARD2, color=LIME, size=12):
    c = shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, 0.42, fill=fill, radius=0.5)
    tf = c.text_frame
    tf.margin_left = tf.margin_right = Inches(0.05)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = label
    r.font.size = Pt(size)
    r.font.bold = True
    r.font.name = BODY
    r.font.color.rgb = color
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    return c


# ---------- 1. Title ----------
s = new_slide()
shape(s, MSO_SHAPE.OVAL, 10.0, 0.0, 3.0, 3.0, fill=CARD)
shape(s, MSO_SHAPE.OVAL, 10.1, 4.3, 2.9, 2.9, fill=None, line=LIME)
chip(s, 0.6, 0.6, 7.4, "COMP318 IT PROJECT MANAGEMENT · MAJOR PROJECT DEFENSE · 2026/2027", size=11)
text(s, 0.6, 1.7, 8.5, 1.2, "FREETOWNPOS", size=60, color=LIME, font=DISPLAY)
text(s, 0.6, 2.95, 7.8, 1.2,
     "Offline-First Point of Sale & Inventory Control System for Urban Provisions Retailers",
     size=22, color=WHITE, bold=True)
card(s, 0.6, 4.5, 5.6, 2.2, accent=LIME)
text(s, 0.9, 4.8, 5.1, 1.8, [
    "Institution: Limkokwing University of Creative Technology, Sierra Leone",
    "Faculty: Information and Communication Technology",
    "Group: Group Six (6)",
    "Project Lead: Alusine G. Dumbuya (ID 905005223)",
], size=13, color=WHITE, space_after=6)
card(s, 6.6, 4.5, 6.1, 2.2, accent=TEAL)
text(s, 6.9, 4.8, 5.6, 0.3, "GROUP SIX MEMBERS", size=11, color=TEAL, bold=True)
members = ["Abu  ·  90500544", "Isatu  ·  905003", "Marie  ·  9040054", "Alusine  ·  9050053", "Kadie  ·  9050033"]
text(s, 6.9, 5.2, 5.6, 1.5, members, size=14, color=WHITE, space_after=5)

# ---------- 2. Problem ----------
s = new_slide()
header(s, "The local problem", "Retail realities in Freetown")
card(s, 0.6, 1.9, 7.6, 4.8)
text(s, 0.9, 2.15, 7, 0.3, "INFRASTRUCTURE BOTTLENECKS", size=11, color=TEAL, bold=True)
bullets(s, 0.9, 2.6, 7.1, 3.8, [
    ("Unstable power grid (EDSA):", "daily blackouts disrupt desktop POS terminals and crash non-atomic databases."),
    ("Erratic internet:", "cloud-only apps freeze at peak hours when cellular towers drop."),
    ("High foreign software costs:", "monthly USD subscriptions are unsustainable for local provision shops."),
], size=15, gap=14)
card(s, 8.5, 1.9, 4.2, 4.8)
text(s, 8.8, 2.15, 3.7, 0.3, "COMMERCIAL VULNERABILITIES", size=11, color=TEAL, bold=True)
bullets(s, 8.8, 2.6, 3.7, 3.8, [
    ("Untracked “Kredic” tabs:", "credit in paper books leads to disputed balances."),
    ("Shrinkage:", "15–20% unrecorded stock loss."),
    ("Till leakage:", "generator fuel and porterage taken from the till with no record."),
], size=14, gap=12)
shape(s, MSO_SHAPE.RECTANGLE, 0.6, 6.85, 0.01, 0.01, fill=BG)
text(s, 0.6, 6.45, 12, 0.4, "88% of provisions merchants on Kissy Road and Rawdon Street still rely on paper ledgers and verbal tabs.",
     size=13, color=LIME, bold=True)

# ---------- 3. Field research ----------
s = new_slide()
header(s, "Empirical field research", "Voices of Freetown merchants")
text(s, 0.6, 1.7, 12, 0.4, "Primary qualitative interviews across Kissy Road, Rawdon Street and Lumley.",
     size=14, color=MUTED)
quotes = [
    ("Mr. K. B.", "Kissy Road provisions wholesaler", "“When the light goes off, internet jams and customers walk away.”",
     "100% offline autonomy on embedded SQLite"),
    ("Madam F. S.", "Rawdon Street grocery", "“Civil servants buy on tab and pay monthly; paper books get lost or torn.”",
     "Integrated credit ledger with limits and history"),
    ("Mr. T. M.", "Lumley Market superette", "“New cashiers mix up item sizes and see my wholesale buying prices.”",
     "Role-based access control and local product photos"),
]
for i, (name, role, quote, sol) in enumerate(quotes):
    x = 0.6 + i * 4.1
    card(s, x, 2.3, 3.85, 4.4, accent=LIME if i != 1 else TEAL)
    text(s, x + 0.3, 2.6, 3.3, 0.4, name, size=18, font=DISPLAY)
    text(s, x + 0.3, 3.0, 3.3, 0.4, role, size=11, color=MUTED)
    text(s, x + 0.3, 3.55, 3.3, 1.4, quote, size=14, color=WHITE)
    shape(s, MSO_SHAPE.RECTANGLE, x + 0.3, 5.05, 3.25, 0.02, fill=CARD2)
    text(s, x + 0.3, 5.2, 3.3, 0.3, "SOLUTION", size=10, color=LIME, bold=True)
    text(s, x + 0.3, 5.5, 3.3, 1.0, sol, size=14, color=WHITE, bold=True)

# ---------- 4. Charter ----------
s = new_slide()
header(s, "Project charter", "Scope and core objectives")
objs = [
    ("Zero-internet dependency", "Full checkout, stock deduction and receipts with no connection"),
    ("Rapid checkout", "Sub-50ms barcode scan and instant cart recalculation"),
    ("Transparent debt ledger", "Real-time customer tabs with credit limits"),
    ("Till reconciliation", "Till-paid expenses flow directly into daily cash-up"),
    ("Profit & loss analytics", "Daily and monthly P&L with CSV export"),
]
for i, (lead, body) in enumerate(objs):
    y = 1.9 + i * 0.98
    card(s, 0.6, y, 7.4, 0.84)
    text(s, 0.85, y + 0.12, 0.7, 0.6, f"0{i+1}", size=22, color=LIME, font=DISPLAY, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 1.7, y + 0.1, 6.1, 0.35, lead, size=15, bold=True)
    text(s, 1.7, y + 0.43, 6.1, 0.35, body, size=12, color=MUTED)
card(s, 8.4, 1.9, 4.3, 2.3, accent=TEAL)
text(s, 8.7, 2.2, 3.8, 0.3, "IN SCOPE", size=11, color=TEAL, bold=True)
text(s, 8.7, 2.6, 3.8, 1.5, "POS terminal · 48 items in 9 categories · 10 suppliers · 25 credit customers · 19 staff · 20 expense categories · 7 stocktakes · thermal receipts",
     size=12, color=WHITE)
card(s, 8.4, 4.4, 4.3, 2.3, accent=RED)
text(s, 8.7, 4.7, 3.8, 0.3, "OUT OF SCOPE", size=11, color=RED, bold=True)
text(s, 8.7, 5.1, 3.8, 1.5, "Chip-and-PIN banking terminal firmware · direct bank clearinghouse wires",
     size=12, color=WHITE)

# ---------- 5. Architecture diagram ----------
s = new_slide()
header(s, "System architecture", "Built for speed and resilience")
layers = [
    ("USER BROWSER / TERMINAL", "React 19 · Tailwind CSS · Lucide icons", LIME, BG),
    ("LOCAL HIGH-SPEED SERVER", "Bun runtime · Hono framework · oRPC over localhost", TEAL, BG),
    ("PERSISTENCE ENGINE", "SQLite in WAL mode · Drizzle ORM", WHITE, BG),
]
for i, (k, v, c, tc) in enumerate(layers):
    y = 2.0 + i * 1.55
    card(s, 0.6, y, 7.6, 1.2)
    shape(s, MSO_SHAPE.RECTANGLE, 0.6, y + 0.2, 0.08, 0.8, fill=c)
    text(s, 1.0, y + 0.22, 7, 0.3, k, size=11, color=c, bold=True)
    text(s, 1.0, y + 0.58, 7, 0.4, v, size=16, bold=True)
    if i < 2:
        shape(s, MSO_SHAPE.DOWN_ARROW, 4.1, y + 1.22, 0.35, 0.3, fill=LIME)
pillars = [
    ("Bun runtime", "Starts in under 15ms; runs TypeScript natively"),
    ("WAL transactions", "Sales and stock commit safely even if power cuts mid-sale"),
    ("Photo compression", "Product images compressed in-browser to under 520px"),
    ("Offline-first", "No external fonts, CDNs or cloud scripts"),
]
for i, (lead, body) in enumerate(pillars):
    y = 1.9 + i * 1.18
    card(s, 8.6, y, 4.1, 1.0, accent=None)
    text(s, 8.85, y + 0.14, 3.7, 0.35, lead, size=14, color=LIME, bold=True)
    text(s, 8.85, y + 0.5, 3.7, 0.5, body, size=11, color=MUTED)

# ---------- 6. RBAC ----------
s = new_slide()
header(s, "Security architecture", "Two-tier role-based access")
rows = [
    ("Full administrative clearance", "Restricted terminal clearance"),
    ("View cost prices and margin", "Ring sales and scan barcodes"),
    ("Modify catalog and prices", "Accept cash, Orange Money, tab"),
    ("Access daily and monthly P&L", "Print 58mm / 80mm receipts"),
    ("Draft and receive purchase orders", "Shift drawer cash-up"),
    ("Manage 19 staff accounts", "Blocked from P&L and cost data"),
]
card(s, 0.6, 1.9, 5.9, 4.7, accent=LIME)
text(s, 0.9, 2.15, 5.3, 0.3, "STORE OWNER / MANAGER", size=12, color=LIME, bold=True)
bullets(s, 0.9, 2.75, 5.4, 3.7, [r[0] for r in rows], size=14, gap=12)
card(s, 6.8, 1.9, 5.9, 4.7, accent=MUTED)
text(s, 7.1, 2.15, 5.3, 0.3, "CASHIER OPERATOR", size=12, color=MUTED, bold=True)
bullets(s, 7.1, 2.75, 5.4, 3.7, [r[1] for r in rows], size=14, gap=12)
shape(s, MSO_SHAPE.OVAL, 6.45, 3.9, 0.6, 0.6, fill=LIME)
text(s, 6.45, 3.9, 0.6, 0.6, "VS", size=12, color=BG, bold=True, font=DISPLAY, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
text(s, 0.6, 6.62, 12, 0.3, "Admin routes enforce server-side token checks. Unauthorized cashier requests return 403 FORBIDDEN. Session tokens are hashed.",
     size=12, color=MUTED)

# ---------- 7. POS checkout ----------
s = new_slide()
header(s, "The core POS checkout", "Fast, intuitive sales terminal")
feats = [
    ("Barcode scanning", "Works with any USB or Bluetooth EAN-13 / UPC reader"),
    ("Visual product grid", "Categorised tiles with colour badges and photo thumbnails"),
    ("Thermal receipts", "58mm and 80mm ESC/POS printing with custom shop header"),
    ("Split payments", "Mix cash, mobile money and tab on one sale"),
]
for i, (lead, body) in enumerate(feats):
    x = 0.6 + (i % 2) * 4.3
    y = 1.9 + (i // 2) * 2.35
    card(s, x, y, 4.05, 2.1, accent=LIME if i % 2 == 0 else TEAL)
    text(s, x + 0.3, y + 0.35, 3.5, 0.4, lead, size=17, font=DISPLAY)
    text(s, x + 0.3, y + 0.95, 3.5, 0.9, body, size=13, color=MUTED)
card(s, 9.4, 1.9, 3.3, 4.7)
text(s, 9.7, 2.15, 2.8, 0.3, "TENDER METHODS", size=11, color=TEAL, bold=True)
for i, t in enumerate(["Cash + exact change", "Orange Money", "Afrimoney", "Customer tab", "Split payment"]):
    chip(s, 9.7, 2.7 + i * 0.7, 2.7, t, color=WHITE if i else LIME)
text(s, 9.7, 6.25, 2.8, 0.3, "Tab checks the credit limit live.", size=11, color=MUTED)

# ---------- 8. Restock loop ----------
s = new_slide()
header(s, "Inventory & restock", "Smart inventory and restock automation")
steps = ["Low-stock detection", "Smart PO calculation", "Supplier order", "One-click reception"]
for i, t in enumerate(steps):
    x = 0.6 + i * 3.15
    c = shape(s, MSO_SHAPE.CHEVRON if i else MSO_SHAPE.PENTAGON, x, 2.0, 3.05, 1.3,
              fill=LIME if i == 0 else CARD2)
    tf = c.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = t
    r.font.size = Pt(14)
    r.font.bold = True
    r.font.name = BODY
    r.font.color.rgb = BG if i == 0 else WHITE
card(s, 0.6, 3.8, 12.1, 2.8)
bullets(s, 0.95, 4.15, 5.4, 2.4, [
    ("Threshold warnings:", "alert tags appear as soon as an item drops below reorder level."),
    ("Smart reorder formula:", "subtracts units already on order to prevent over-stocking."),
], size=15, gap=14)
bullets(s, 6.9, 4.15, 5.5, 2.4, [
    ("10 local suppliers:", "Freetown wholesalers including PZ Cussons, Kissy Depot and Bailor Barrie."),
    ("Atomic stock increment:", "receiving a PO updates stock across the database in one transaction."),
], size=15, gap=14)

# ---------- 9. Credit ledger ----------
s = new_slide()
header(s, "Customer credit (“Kredic”)", "Replacing the notebook ledger")
stat(s, 0.6, 1.9, 3.5, "25", "active customer profiles with phone, address and verified credit ceiling")
stat(s, 4.4, 1.9, 3.5, "0", "credit sales allowed above the authorised limit", color=TEAL)
stat(s, 8.2, 1.9, 4.2, "Audit", "every credit sale and cash repayment is timestamped", color=WHITE)
flow = ["Credit sale", "Balance += sale", "Cash repayment", "Balance −= payment"]
for i, t in enumerate(flow):
    x = 0.6 + i * 3.1
    chip(s, x, 4.9, 2.4, t, fill=CARD2 if i % 2 else LIME, color=WHITE if i % 2 else BG, size=13)
    if i < 3:
        shape(s, MSO_SHAPE.RIGHT_ARROW, x + 2.5, 5.0, 0.4, 0.22, fill=MUTED)
text(s, 0.6, 5.7, 12, 0.9,
     "Statements show open balances, last payment date and full transaction history on demand.",
     size=14, color=MUTED)

# ---------- 10. Till expenses & cash-up ----------
s = new_slide()
header(s, "Financial control", "Till expenses and daily cash-up")
ops = [("Opening float", LIME, BG), ("+ Cash sales", CARD2, WHITE), ("− Till expenses", CARD2, RED), ("= Expected drawer cash", TEAL, BG)]
for i, (t, f, c) in enumerate(ops):
    x = 0.6 + i * 3.1
    chip(s, x, 2.0, 2.8, t, fill=f, color=c, size=14)
text(s, 0.6, 2.75, 12, 0.4, "Counted cash is compared to expected drawer cash. The variance (over or short) is logged.",
     size=13, color=MUTED)
card(s, 0.6, 3.5, 5.9, 3.1, accent=LIME)
text(s, 0.9, 3.75, 5.3, 0.3, "20 LOCAL EXPENSE CATEGORIES", size=11, color=LIME, bold=True)
bullets(s, 0.9, 4.2, 5.4, 2.4, ["Generator fuel (petrol / diesel)", "EDSA electricity token recharge",
                                 "Porterage and offloading", "Staff lunch stipends", "Packaging and till rolls"],
        size=14, gap=8)
card(s, 6.8, 3.5, 5.9, 3.1, accent=TEAL)
text(s, 7.1, 3.75, 5.3, 0.3, "SHIFT CASH-UP", size=11, color=TEAL, bold=True)
bullets(s, 7.1, 4.2, 5.4, 2.4, [
    ("Expected:", "opening float + cash sales − till expenses."),
    ("Counted:", "the cashier enters the physical cash in the drawer."),
    ("Variance:", "permanently recorded in the audit log."),
], size=14, gap=10)

# ---------- 11. P&L ----------
s = new_slide()
header(s, "Profit & loss analytics", "Real-time financial intelligence")
ops = [("Gross sales", LIME, BG), ("− COGS", CARD2, WHITE), ("= Gross profit", CARD2, WHITE),
       ("− Operating expenses", CARD2, RED), ("= Net profit", TEAL, BG)]
for i, (t, f, c) in enumerate(ops):
    x = 0.6 + i * 2.5
    chip(s, x, 2.0, 2.3, t, fill=f, color=c, size=13)
card(s, 0.6, 2.9, 5.9, 3.7)
text(s, 0.9, 3.15, 5.3, 0.3, "TWO REPORTING VIEWS", size=11, color=LIME, bold=True)
text(s, 0.9, 3.65, 5.3, 0.6, "Daily P&L", size=22, font=DISPLAY)
text(s, 0.9, 4.2, 5.3, 0.5, "31-day breakdown for daily trading monitoring", size=14, color=MUTED)
text(s, 0.9, 4.85, 5.3, 0.6, "Monthly P&L", size=22, font=DISPLAY)
text(s, 0.9, 5.4, 5.3, 0.5, "12-month trend for tax and business planning", size=14, color=MUTED)
card(s, 6.8, 2.9, 5.9, 3.7, accent=TEAL)
text(s, 7.1, 3.15, 5.3, 0.3, "COGS USES WHOLESALE COST", size=11, color=TEAL, bold=True)
text(s, 7.1, 3.6, 5.3, 1.0, "Each item's wholesale purchase price is used, so margin is exact per sale.", size=16)
text(s, 7.1, 4.8, 5.3, 0.3, "EXPORT", size=11, color=TEAL, bold=True)
text(s, 7.1, 5.2, 5.3, 0.8, "One-click CSV formatted for Excel and spreadsheet audit.", size=16)

# ---------- 12. Gantt ----------
s = new_slide()
header(s, "Work breakdown & schedule", "Seven-week critical path")
phases = [
    ("1  Initiation & field research", 1, 7),
    ("2  Scope & schema design", 8, 15),
    ("3  Core terminal development", 16, 26),
    ("4  Financial & back-office", 27, 35),
    ("5  Testing, QA & packaging", 36, 43),
    ("6  Documentation & defense", 44, 49),
]
x0, width, total = 4.6, 8.1, 49
for d in (1, 7, 14, 21, 28, 35, 42, 49):
    xx = x0 + (d - 1) / total * width
    text(s, xx - 0.3, 1.9, 0.6, 0.3, f"D{d}", size=9, color=MUTED, align=PP_ALIGN.CENTER)
for i, (name, a, b) in enumerate(phases):
    y = 2.35 + i * 0.7
    text(s, 0.6, y + 0.1, 3.8, 0.4, name, size=13, bold=True)
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, x0, y + 0.08, width, 0.36, fill=CARD2, radius=0.5)
    bx = x0 + (a - 1) / total * width
    bw = (b - a + 1) / total * width
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, bx, y + 0.08, bw, 0.36, fill=LIME, radius=0.5)
text(s, 0.6, 6.55, 12, 0.4, "All six phases are on the critical path: 10 sequential activities, 49 days, zero slack.",
     size=13, color=LIME, bold=True)

# ---------- 13. QA ----------
s = new_slide()
header(s, "Quality assurance", "Offline behaviour verified by testing")
tests = [
    ("Automated E2E (Playwright)", "External network routed to abort(). Login, scan, checkout, tab, PO, cash-up and P&L flows all passed.", LIME),
    ("Power-cut resilience", "Server killed during transactions. SQLite WAL kept the data uncorrupted.", TEAL),
    ("Role boundary tests", "Cashier requests to manager endpoints returned 403 FORBIDDEN.", LIME),
    ("Browser and hardware", "Chrome, Edge and Firefox, including a 4GB RAM laptop.", TEAL),
]
for i, (lead, body, c) in enumerate(tests):
    x = 0.6 + (i % 2) * 6.1
    y = 1.9 + (i // 2) * 2.4
    card(s, x, y, 5.9, 2.15, accent=c)
    text(s, x + 0.35, y + 0.35, 5.2, 0.4, lead, size=17, font=DISPLAY)
    text(s, x + 0.35, y + 0.95, 5.2, 1.0, body, size=14, color=MUTED)

# ---------- 14. Deployment ----------
s = new_slide()
header(s, "Deployment options", "Flexible deployment: offline to cloud")
modes = [
    ("01", "Windows offline standalone", "Primary mode. Double-click SETUP-WINDOWS.cmd then START-WINDOWS.cmd on any Windows 10/11 shop PC.", LIME),
    ("02", "Local XAMPP reverse proxy", "Apache on port 80 proxies the Bun server on port 4200 (freetownpos.local). Suited to university IT labs.", TEAL),
    ("03", "Vercel + Turso cloud", "Serverless deployment so owners can view store reports from anywhere.", LIME),
]
for i, (num, lead, body, c) in enumerate(modes):
    x = 0.6 + i * 4.1
    card(s, x, 1.9, 3.85, 4.7, accent=c)
    text(s, x + 0.35, 2.2, 3, 0.8, num, size=44, color=c, font=DISPLAY)
    text(s, x + 0.35, 3.25, 3.2, 0.9, lead, size=18, font=DISPLAY)
    text(s, x + 0.35, 4.3, 3.2, 2.0, body, size=14, color=MUTED)

# ---------- 15. Conclusion ----------
s = new_slide()
shape(s, MSO_SHAPE.OVAL, 11.4, 0.3, 1.6, 1.6, fill=CARD)
header(s, "Conclusion", "FreetownPOS: ready for impact")
bullets(s, 0.6, 1.9, 7.0, 3.6, [
    ("Built for Sierra Leone:", "tackles power instability, no internet and informal credit tabs."),
    ("Lightweight:", "sub-millisecond local responses and a footprint under 60MB."),
    ("Complete feature suite:", "POS, 48 products, 10 suppliers, 25 credit customers, 19 staff, 20 expenses, P&L."),
    ("On schedule:", "delivered against the COMP318 rubric."),
], size=16, gap=14)
card(s, 8.2, 1.9, 4.5, 3.6, accent=LIME)
text(s, 8.5, 2.2, 3.9, 0.3, "ACKNOWLEDGEMENTS", size=11, color=LIME, bold=True)
text(s, 8.5, 2.6, 3.9, 2.8,
     "Our COMP318 lecturer and assessor, the Faculty of ICT at Limkokwing University Sierra Leone, and the retail shopkeepers of Freetown.",
     size=14, color=MUTED)
text(s, 0.6, 5.9, 12, 0.9, "Open for questions and live demonstration", size=32, color=LIME, font=DISPLAY)

prs.save(OUT)
print("saved", OUT, "slides:", len(prs.slides))
