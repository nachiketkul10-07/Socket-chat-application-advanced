import os
from PIL import Image, ImageDraw, ImageFont
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIAGRAM_DIR = os.path.join(ROOT_DIR, "docs", "diagrams")
OUTPUT_DOCX = os.path.join(ROOT_DIR, "Socket_Chat_Application_Master_Document.docx")


def get_font(size=22, bold=False):
    candidates = [
        "C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/segoeui.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_rounded_box(draw, xy, radius, fill, outline, width=3):
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def draw_arrow(draw, start, end, color="#2563EB", width=4):
    draw.line([start, end], fill=color, width=width)
    ex, ey = end
    sx, sy = start
    import math
    angle = math.atan2(ey - sy, ex - sx)
    size = 14
    p1 = (ex - size * math.cos(angle - 0.45), ey - size * math.sin(angle - 0.45))
    p2 = (ex - size * math.cos(angle + 0.45), ey - size * math.sin(angle + 0.45))
    draw.polygon([end, p1, p2], fill=color)


def draw_centered_text(draw, box, text, font, fill="#0F172A"):
    x1, y1, x2, y2 = box
    lines = text.split("\n")
    line_heights = []
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=font)
        line_heights.append(bbox[3] - bbox[1] + 6)
    total_h = sum(line_heights)
    curr_y = y1 + (y2 - y1 - total_h) / 2
    for i, line in enumerate(lines):
        bbox = draw.textbbox((0, 0), line, font=font)
        w = bbox[2] - bbox[0]
        curr_x = x1 + (x2 - x1 - w) / 2
        draw.text((curr_x, curr_y), line, font=font, fill=fill)
        curr_y += line_heights[i]


def generate_diagrams():
    os.makedirs(DIAGRAM_DIR, exist_ok=True)
    f_title = get_font(32, bold=True)
    f_head = get_font(24, bold=True)
    f_body = get_font(19, bold=False)
    f_small = get_font(16, bold=False)

    # 1. Architecture Diagram
    img = Image.new("RGB", (1500, 820), "#F8FAFC")
    d = ImageDraw.Draw(img)
    draw_centered_text(d, (0, 15, 1500, 75), "1. How SocketChat Works (The 3-Stop Post Office Story)", f_title, "#1E3A8A")

    boxes = [
        ((60, 150, 390, 470), "#DBEAFE", "#2563EB", "STOP 1: Your Screen\n(React Dashboard)\n\nPorts: 5173 / 3001\n\nLike writing a letter\nand dropping it in\nyour home mailbox!\n\nFiles:\nApp.tsx, TopNav.tsx,\nWatermelonUI.tsx"),
        ((460, 150, 780, 470), "#E0E7FF", "#4F46E5", "STOP 2: The Translator\n(WebSocket Bridge)\n\nPort: 3001 / 10000\n\nTranslates browser\nWebSocket messages\ninto fast TCP lines!\n\nFile:\nbridge/server.js"),
        ((850, 150, 1170, 470), "#D1FAE5", "#059669", "STOP 3: The Post Office\n(TCP Chat Server)\n\nPort: 8080\n\nChecks your PIN,\ndelivers to friends,\n& runs LCFM rules!\n\nFiles:\nbackend/server.js\nserver_enhanced.cpp"),
        ((1230, 150, 1460, 470), "#FEF3C7", "#D97706", "STOP 4: Memory Box\n(SQLite Database)\n\nFile: chat.db\n\nRemembers every\nuser, PIN, chat,\nfile & form forever!\n\nFiles:\ndatabase.cpp / .js"),
    ]
    for rect, bg, bd, txt in boxes:
        draw_rounded_box(d, rect, 22, bg, bd, 4)
        draw_centered_text(d, rect, txt, f_body, "#0F172A")

    draw_arrow(d, (392, 310), (458, 310), "#2563EB", 5)
    draw_arrow(d, (782, 310), (848, 310), "#4F46E5", 5)
    draw_arrow(d, (1172, 310), (1228, 310), "#059669", 5)

    draw_rounded_box(d, (60, 535, 1460, 760), 20, "#FFFFFF", "#CBD5E1", 3)
    draw_centered_text(
        d, (80, 545, 1440, 750),
        "Kid-Friendly Summary:\n"
        "1. You type 'Hi!' or pick a PDF in React -> it turns into a neat JSON envelope.\n"
        "2. The Bridge acts like a bilingual helper: Browser (WebSocket) <-> Backend (TCP Socket).\n"
        "3. The TCP Server checks who is allowed in the room, saves it in SQLite (chat.db), and rings a chime on friends' screens!",
        f_body, "#334155"
    )
    p1 = os.path.join(DIAGRAM_DIR, "diagram_1_architecture.png")
    img.save(p1)

    # 2. OOP Class Hierarchy Diagram
    img = Image.new("RGB", (1500, 920), "#F8FAFC")
    d = ImageDraw.Draw(img)
    draw_centered_text(d, (0, 15, 1500, 75), "2. C++ Object-Oriented Family Tree (oop_concepts.hpp)", f_title, "#1E3A8A")

    # Interfaces row
    draw_rounded_box(d, (120, 100, 440, 210), 16, "#EDE9FE", "#7C3AED", 3)
    draw_centered_text(d, (120, 100, 440, 210), "<<Interface>>\nISerializable\n+ serialize() = 0", f_small, "#1E1B4B")

    draw_rounded_box(d, (590, 100, 910, 210), 16, "#EDE9FE", "#7C3AED", 3)
    draw_centered_text(d, (590, 100, 910, 210), "<<Interface>>\nIAuditable\n+ getAuditSummary() = 0", f_small, "#1E1B4B")

    draw_rounded_box(d, (1060, 100, 1380, 210), 16, "#EDE9FE", "#7C3AED", 3)
    draw_centered_text(d, (1060, 100, 1380, 210), "<<Interface>>\nIRecoverable\n+ nextBatch() = 0", f_small, "#1E1B4B")

    # BaseMessage
    draw_rounded_box(d, (180, 290, 560, 440), 18, "#DBEAFE", "#2563EB", 4)
    draw_centered_text(d, (180, 290, 560, 440), "BaseMessage (Abstract Parent)\n- id, senderId, seq, timestamp\n+ getType(), serialize()\n(Total Count: static totalMessages)", f_small, "#0F172A")
    draw_arrow(d, (280, 290), (280, 212), "#7C3AED", 3)

    # Child classes
    draw_rounded_box(d, (60, 540, 350, 710), 18, "#D1FAE5", "#059669", 4)
    draw_centered_text(d, (60, 540, 350, 710), "TextMessage\n(Child of BaseMessage)\n- textContent\n+ getType() -> 'text'\n+ serialize()", f_small, "#0F172A")

    draw_rounded_box(d, (410, 540, 840, 710), 18, "#FEF3C7", "#D97706", 4)
    draw_centered_text(d, (410, 540, 840, 710), "CollaborativeMessage (LCFM)\n(Multiple Inheritance:\nBaseMessage + IAuditable)\n- fields[], status, isFinalized\n+ getType(), getAuditSummary()", f_small, "#0F172A")

    draw_rounded_box(d, (960, 450, 1380, 640), 18, "#FCE7F3", "#DB2777", 4)
    draw_centered_text(d, (960, 450, 1380, 640), "RecoveryPlan\n(Multiple Inheritance:\nIRecoverable + ISerializable)\n- startSeq, endSeq, batchSize\n+ nextBatch(), serialize()", f_small, "#0F172A")

    draw_arrow(d, (205, 538), (300, 442), "#059669", 4)
    draw_arrow(d, (550, 538), (440, 442), "#D97706", 4)
    draw_arrow(d, (690, 538), (740, 212), "#7C3AED", 3)
    draw_arrow(d, (1180, 448), (1210, 212), "#7C3AED", 3)
    draw_arrow(d, (1050, 448), (380, 212), "#7C3AED", 3)

    # Exceptions & Templates bar
    draw_rounded_box(d, (60, 755, 1440, 885), 18, "#FEE2E2", "#DC2626", 3)
    draw_centered_text(
        d, (80, 765, 1420, 875),
        "Unit 6 Safety & Generics:\n"
        "ChatAppException -> AuthenticationException | UnauthorizedEditException | ConcurrencyConflictException | MembershipRevokedException | FileOperationException\n"
        "Templates: toDisplayString<T>(val)  &  CircularBacklogBuffer<T, MaxCapacity=100>",
        f_small, "#7F1D1D"
    )
    p2 = os.path.join(DIAGRAM_DIR, "diagram_2_oop_hierarchy.png")
    img.save(p2)

    # 3. Encapsulation & Polymorphism Diagram
    img = Image.new("RGB", (1500, 760), "#F8FAFC")
    d = ImageDraw.Draw(img)
    draw_centered_text(d, (0, 15, 1500, 75), "3. OOP Magic Made Simple: Encapsulation & Polymorphism", f_title, "#1E3A8A")

    draw_rounded_box(d, (60, 110, 710, 700), 22, "#EFF6FF", "#2563EB", 4)
    draw_centered_text(
        d, (80, 130, 690, 680),
        "ENCAPSULATION = A Locked Lunchbox!\n\n"
        "Inside DatabaseManager / BaseMessage:\n"
        "[PRIVATE] dbHandle, pin_hash, creatorId\n"
        "   -> Nobody can touch these directly!\n\n"
        "[PUBLIC] verifyPin(), authenticate(), serialize()\n"
        "   -> Safe buttons on the outside!\n\n"
        "Why?\n"
        "So a naughty user cannot sneak in and\n"
        "change someone else's PIN or message ID!",
        f_body, "#0F172A"
    )

    draw_rounded_box(d, (790, 110, 1440, 700), 22, "#ECFDF5", "#059669", 4)
    draw_centered_text(
        d, (810, 130, 1420, 680),
        "POLYMORPHISM = One Button, Many Toys!\n\n"
        "We call ONE command:  msg->serialize()\n\n"
        "• If msg is a TextMessage:\n"
        "   -> Prints normal chat JSON!\n\n"
        "• If msg is a CollaborativeMessage:\n"
        "   -> Prints form fields + privacy rules!\n\n"
        "• If msg is a RecoveryPlan:\n"
        "   -> Prints batch recovery numbers!\n\n"
        "Same button, smart different results!",
        f_body, "#0F172A"
    )
    p3 = os.path.join(DIAGRAM_DIR, "diagram_3_polymorphism_encapsulation.png")
    img.save(p3)

    # 4. Message & Attachment Lifecycle Diagram
    img = Image.new("RGB", (1500, 740), "#F8FAFC")
    d = ImageDraw.Draw(img)
    draw_centered_text(d, (0, 15, 1500, 75), "4. How a Message or Document Travels (WhatsApp-Style Optimistic Flow)", f_title, "#1E3A8A")

    steps = [
        (60, "#DBEAFE", "#2563EB", "1. You Click Send\n\nApp.tsx shows\n[Sending...] right away\nso docs NEVER vanish!"),
        (350, "#E0E7FF", "#4F46E5", "2. WebSocket Trip\n\nwebsocket.ts sends\nJSON + clientTempId\nto bridge/server.js"),
        (640, "#D1FAE5", "#059669", "3. Server Saves\n\nbackend/server.js\ngives it a seq # &\nsaves in chat.db"),
        (930, "#FEF3C7", "#D97706", "4. Live Broadcast\n\nAll friends in room\nget message + play\nnotification chime!"),
        (1220, "#DCFCE7", "#16A34A", "5. Confirmed!\n\n[Sending...] turns\ninto [✓✓] on your\nbubble instantly!"),
    ]
    for i, (x, bg, bd, txt) in enumerate(steps):
        draw_rounded_box(d, (x, 150, x + 230, 490), 18, bg, bd, 4)
        draw_centered_text(d, (x, 150, x + 230, 490), txt, f_small, "#0F172A")
        if i < len(steps) - 1:
            draw_arrow(d, (x + 232, 320), (x + 288, 320), "#334155", 4)

    draw_rounded_box(d, (60, 540, 1450, 680), 18, "#FFFFFF", "#CBD5E1", 3)
    draw_centered_text(
        d, (80, 550, 1430, 670),
        "Supports up to 5 images or documents (PDF, Word, Excel, ZIP, TXT) per message (5 MB each), plus Light/Dark Mode & Custom Socket Cursor!",
        f_body, "#334155"
    )
    p4 = os.path.join(DIAGRAM_DIR, "diagram_4_message_lifecycle.png")
    img.save(p4)

    # 5. LCFM & Recovery Diagram
    img = Image.new("RGB", (1500, 760), "#F8FAFC")
    d = ImageDraw.Draw(img)
    draw_centered_text(d, (0, 15, 1500, 75), "5. Living Sticky-Note (LCFM) & Memory-Safe Recovery", f_title, "#1E3A8A")

    draw_rounded_box(d, (60, 120, 720, 690), 20, "#FFFBEB", "#D97706", 4)
    draw_centered_text(
        d, (80, 140, 700, 670),
        "INNOVATION 1: Living Sticky-Note (LCFM)\n\n"
        "• Creator posts ONE interactive bubble.\n"
        "• Everyone (or Specific Participants)\n"
        "  can click '+ Append Detail' live!\n\n"
        "CREATOR-ONLY PRIVACY:\n"
        "• Creator sees: 'Bob added: Pune Station'\n"
        "• Other friends see: 'Pune Station'\n"
        "  (Secret contributor names are hidden!)\n\n"
        "• When done, Creator clicks 'Finalize & Lock'.",
        f_body, "#0F172A"
    )

    draw_rounded_box(d, (780, 120, 1440, 690), 20, "#F0FDF4", "#16A34A", 4)
    draw_centered_text(
        d, (800, 140, 1420, 670),
        "INNOVATION 2: Smart Door-Guard Recovery\n\n"
        "If your Wi-Fi drops and comes back:\n"
        "1. Server checks your Sequence Number (seq).\n"
        "2. Server checks Membership Version (epoch):\n"
        "   - Still in the group? Catch up in batches!\n"
        "   - Removed from group? Access BLOCKED!\n\n"
        "Why?\n"
        "Old or removed members can NEVER sneak\n"
        "back in to read secret new messages!",
        f_body, "#0F172A"
    )
    p5 = os.path.join(DIAGRAM_DIR, "diagram_5_lcfm_recovery.png")
    img.save(p5)

    # 6. Security PIN Lock Diagram
    img = Image.new("RGB", (1500, 700), "#F8FAFC")
    d = ImageDraw.Draw(img)
    draw_centered_text(d, (0, 15, 1500, 75), "6. Security PIN Lock (Stopping Impersonators!)", f_title, "#1E3A8A")

    draw_rounded_box(d, (70, 150, 480, 520), 20, "#DBEAFE", "#2563EB", 4)
    draw_centered_text(d, (70, 150, 480, 520), "User Enters\nUsername + PIN\n(e.g. Nachiket + 4321)\n\nBrowser sends 'auth'\nto Server", f_body, "#0F172A")

    draw_rounded_box(d, (550, 150, 960, 520), 20, "#FEF3C7", "#D97706", 4)
    draw_centered_text(d, (550, 150, 960, 520), "PBKDF2-SHA256\nSecret Blender\n\nMixes PIN + 16-byte\nRandom Salt x 1,000\n& checks chat.db!", f_body, "#0F172A")

    draw_rounded_box(d, (1030, 120, 1430, 310), 18, "#D1FAE5", "#059669", 4)
    draw_centered_text(d, (1030, 120, 1430, 310), "MATCH!\n'auth_success' -> Welcome!\nProfile Unlocked", f_small, "#064E3B")

    draw_rounded_box(d, (1030, 360, 1430, 550), 18, "#FEE2E2", "#DC2626", 4)
    draw_centered_text(d, (1030, 360, 1430, 550), "WRONG PIN!\n'auth_failed' -> Blocked!\nNo one can steal your profile!", f_small, "#7F1D1D")

    draw_arrow(d, (482, 335), (548, 335), "#2563EB", 5)
    draw_arrow(d, (962, 270), (1028, 215), "#059669", 5)
    draw_arrow(d, (962, 400), (1028, 455), "#DC2626", 5)

    draw_rounded_box(d, (70, 575, 1430, 660), 16, "#FFFFFF", "#CBD5E1", 3)
    draw_centered_text(d, (70, 575, 1430, 660), "Users can also change their Username, Full Name, Bio, Email & PIN anytime inside the Profile Settings Modal!", f_small, "#334155")
    p6 = os.path.join(DIAGRAM_DIR, "diagram_6_security_pin.png")
    img.save(p6)

    return [p1, p2, p3, p4, p5, p6]


def build_document(diagrams):
    doc = docx.Document()

    for section in doc.sections:
        section.top_margin = Inches(0.85)
        section.bottom_margin = Inches(0.85)
        section.left_margin = Inches(0.9)
        section.right_margin = Inches(0.9)
        section.different_first_page_header_footer = True

        # Header (pages 2+)
        hdr = section.header
        hp = hdr.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("SocketChat PRO  |  VIT Pune OOP in C++ Master Documentation (AY 2026-27)")
        hrun.font.size = Pt(8.5)
        hrun.font.color.rgb = RGBColor(100, 116, 139)

        # Footer with Page Number
        ftr = section.footer
        fp = ftr.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        fr1 = fp.add_run("Page ")
        fr1.font.size = Pt(9)
        fr1.font.color.rgb = RGBColor(100, 116, 139)
        fldSimple = OxmlElement('w:fldSimple')
        fldSimple.set(qn('w:instr'), 'PAGE')
        fp._p.append(fldSimple)
        fr2 = fp.add_run("  —  Team: Amey, Aryan, Nachiket, Prathamesh (Equal 25% Contribution)")
        fr2.font.size = Pt(9)
        fr2.font.color.rgb = RGBColor(100, 116, 139)

    C_NAVY = RGBColor(26, 54, 93)
    C_BLUE = RGBColor(37, 99, 235)
    C_DARK = RGBColor(30, 41, 59)
    C_MUTED = RGBColor(100, 116, 139)
    C_GREEN = RGBColor(5, 150, 105)

    style = doc.styles['Normal']
    style.font.name = 'Calibri'
    style.font.size = Pt(11)
    style.font.color.rgb = C_DARK

    def set_bg(cell, hex_color):
        tcPr = cell._tc.get_or_add_tcPr()
        tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>'))

    def set_pad(cell, top=100, bottom=100, left=140, right=140):
        tcPr = cell._tc.get_or_add_tcPr()
        tcPr.append(parse_xml(
            f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/>'
            f'<w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>'
        ))

    def set_borders(table, color="CBD5E1"):
        tblPr = table._tbl.tblPr
        tblPr.append(parse_xml(
            f'<w:tblBorders {nsdecls("w")}>'
            f'<w:top w:val="single" w:sz="6" w:space="0" w:color="{color}"/>'
            f'<w:bottom w:val="single" w:sz="6" w:space="0" w:color="{color}"/>'
            f'<w:left w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
            f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
            f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
            f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
            f'</w:tblBorders>'
        ))

    def p(text="", bold=False, italic=False, color=C_DARK, size=11, after=6, before=0, align=WD_ALIGN_PARAGRAPH.LEFT):
        para = doc.add_paragraph()
        para.alignment = align
        para.paragraph_format.space_after = Pt(after)
        para.paragraph_format.space_before = Pt(before)
        para.paragraph_format.line_spacing = 1.25
        if text:
            r = para.add_run(text)
            r.bold = bold
            r.italic = italic
            r.font.size = Pt(size)
            r.font.color.rgb = color
        return para

    def h1(text):
        para = doc.add_paragraph()
        para.paragraph_format.space_before = Pt(14)
        para.paragraph_format.space_after = Pt(8)
        para.paragraph_format.keep_with_next = True
        r = para.add_run(text)
        r.bold = True
        r.font.size = Pt(18)
        r.font.color.rgb = C_NAVY
        pBdr = parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="12" w:space="4" w:color="2563EB"/></w:pBdr>')
        para._p.get_or_add_pPr().append(pBdr)
        return para

    def h2(text):
        para = doc.add_paragraph()
        para.paragraph_format.space_before = Pt(12)
        para.paragraph_format.space_after = Pt(5)
        para.paragraph_format.keep_with_next = True
        r = para.add_run(text)
        r.bold = True
        r.font.size = Pt(13.5)
        r.font.color.rgb = C_BLUE
        return para

    def h3(text):
        para = doc.add_paragraph()
        para.paragraph_format.space_before = Pt(8)
        para.paragraph_format.space_after = Pt(3)
        para.paragraph_format.keep_with_next = True
        r = para.add_run(text)
        r.bold = True
        r.font.size = Pt(11.5)
        r.font.color.rgb = C_NAVY
        return para

    def bullet(lead, text):
        para = doc.add_paragraph(style='List Bullet')
        para.paragraph_format.space_after = Pt(4)
        para.paragraph_format.line_spacing = 1.2
        r1 = para.add_run(lead)
        r1.bold = True
        r1.font.size = Pt(10.5)
        r1.font.color.rgb = C_NAVY
        r2 = para.add_run(text)
        r2.font.size = Pt(10.5)
        r2.font.color.rgb = C_DARK
        return para

    def callout(title, body, bg="EFF6FF", border="2563EB"):
        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = tbl.cell(0, 0)
        set_bg(cell, bg)
        set_pad(cell, 130, 130, 180, 160)
        tcPr = cell._tc.get_or_add_tcPr()
        tcPr.append(parse_xml(
            f'<w:tcBorders {nsdecls("w")}>'
            f'<w:left w:val="single" w:sz="24" w:space="0" w:color="{border}"/>'
            f'<w:top w:val="none"/><w:right w:val="none"/><w:bottom w:val="none"/>'
            f'</w:tcBorders>'
        ))
        cp = cell.paragraphs[0]
        cp.paragraph_format.space_after = Pt(4)
        r1 = cp.add_run(title + "\n")
        r1.bold = True
        r1.font.size = Pt(11)
        r1.font.color.rgb = C_NAVY
        r2 = cp.add_run(body)
        r2.font.size = Pt(10.5)
        r2.font.color.rgb = C_DARK
        p("", after=4)

    def code_block(lines):
        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = tbl.cell(0, 0)
        set_bg(cell, "F1F5F9")
        set_pad(cell, 110, 110, 150, 150)
        set_borders(tbl, "CBD5E1")
        cp = cell.paragraphs[0]
        cp.paragraph_format.space_after = Pt(0)
        cp.paragraph_format.line_spacing = 1.15
        r = cp.add_run(lines)
        r.font.name = "Consolas"
        r.font.size = Pt(9.2)
        r.font.color.rgb = RGBColor(15, 23, 42)
        p("", after=5)

    def add_table(headers, rows, col_widths=None):
        tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_borders(tbl, "CBD5E1")
        for idx, htxt in enumerate(headers):
            c = tbl.cell(0, idx)
            set_bg(c, "1A365D")
            set_pad(c, 100, 100, 120, 120)
            cp = c.paragraphs[0]
            cp.paragraph_format.space_after = Pt(0)
            r = cp.add_run(htxt)
            r.bold = True
            r.font.size = Pt(10)
            r.font.color.rgb = RGBColor(255, 255, 255)
        for r_i, row in enumerate(rows):
            bg = "FFFFFF" if r_i % 2 == 0 else "F8FAFC"
            for c_i, val in enumerate(row):
                c = tbl.cell(r_i + 1, c_i)
                set_bg(c, bg)
                set_pad(c, 90, 90, 120, 120)
                cp = c.paragraphs[0]
                cp.paragraph_format.space_after = Pt(0)
                cp.paragraph_format.line_spacing = 1.15
                r = cp.add_run(val)
                r.font.size = Pt(9.8)
                r.font.color.rgb = C_DARK
        if col_widths:
            for row in tbl.rows:
                for i, w in enumerate(col_widths):
                    row.cells[i].width = Inches(w)
        p("", after=6)

    def add_diagram(path, caption):
        para = doc.add_paragraph()
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        para.paragraph_format.space_before = Pt(6)
        para.paragraph_format.space_after = Pt(3)
        para.add_run().add_picture(path, width=Inches(6.45))
        p(caption, italic=True, color=C_MUTED, size=9.5, after=10, align=WD_ALIGN_PARAGRAPH.CENTER)

    # =========================================================================
    # PAGE 1: FRONT PAGE (WITH EQUAL 25% TEAM CONTRIBUTION)
    # =========================================================================
    p("VISHWAKARMA INSTITUTE OF TECHNOLOGY (VIT PUNE)", bold=True, color=C_NAVY, size=14, after=4, align=WD_ALIGN_PARAGRAPH.CENTER)
    p("Department of Computer Engineering  •  Academic Year 2026–27", bold=True, color=C_BLUE, size=11, after=16, align=WD_ALIGN_PARAGRAPH.CENTER)

    p("COURSE PROJECT MASTER DOCUMENTATION", bold=True, color=C_MUTED, size=11, after=6, align=WD_ALIGN_PARAGRAPH.CENTER)
    p("SocketChat PRO", bold=True, color=C_NAVY, size=28, after=4, align=WD_ALIGN_PARAGRAPH.CENTER)
    p("Real-Time Multi-User Socket Chat Application with C++ Object-Oriented Architecture,\n"
      "Live Collaborative Fill-in Messages (LCFM), Adaptive Recovery & Modern Web UI",
      bold=True, color=C_BLUE, size=12.5, after=16, align=WD_ALIGN_PARAGRAPH.CENTER)

    callout(
        "Course & Mentorship",
        "Subject: Object Oriented Programming in C++ (Units 1 to 6)\n"
        "Faculty Guide: Prof. Vidya Gaikwad\n"
        "Live Deployment: https://socket-chat-application-advanced.onrender.com\n"
        "GitHub Repository: https://github.com/nachiketkul10-07/Socket-chat-application-advanced",
        bg="EFF6FF", border="1A365D"
    )

    p("EQUAL TEAM CONTRIBUTION MATRIX (25% EACH = 100%)", bold=True, color=C_NAVY, size=12, before=8, after=6, align=WD_ALIGN_PARAGRAPH.CENTER)
    add_table(
        ["Team Member", "Contribution %", "Core Modules & Equal Responsibilities"],
        [
            ["Amey Kulkarni", "25%", "C++ OOP Syllabus Architecture (oop_concepts.hpp / oop_concepts.cpp), Custom Exception Hierarchy, Generic Templates, SOLID Design & Automated Test Suites"],
            ["Aryan Kulkarni", "25%", "TCP Winsock2 & Node.js Socket Engine (server_enhanced.cpp, server.cpp, client.cpp), SQLite Persistence Layer (database.cpp / .hpp) & Message Recovery"],
            ["Nachiket Kulkarni", "25%", "WebSocket-TCP Bridge (bridge/server.js), Live Collaborative Fill-in Messages (LCFM), Security PIN Lock (PBKDF2), Profile Backend & Cloud Deployment"],
            ["Prathamesh", "25%", "React + TypeScript Web Dashboard (dashboard/src/), Light/Dark Mode Theme, Multi-Document/Image Sharing, Profile Modal, Sound Chime & Custom Domain Cursor"],
        ],
        col_widths=[1.45, 1.05, 4.1]
    )

    p("Kid-Friendly Master Guide: Designed so any beginner (or even a 5-year-old!) and every teammate can understand every single file, class, function, and live demo step.",
      italic=True, color=C_MUTED, size=9.5, before=6, align=WD_ALIGN_PARAGRAPH.CENTER)

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 1: TABLE OF CONTENTS & THE 5-YEAR-OLD STORY
    # =========================================================================
    h1("Chapter 1: What Is SocketChat PRO? (The 5-Year-Old Story)")
    p("Imagine you and your three best friends are sitting in different houses. You want to pass secret notes, share cool drawings, and fill out a shared picnic checklist together — INSTANTLY, without waiting for the mailman!", size=11)
    p("SocketChat PRO is like a magical digital walkie-talkie + shared sticky-note board + locked diary combined into one app!", bold=True, color=C_BLUE)

    callout(
        "The 4 Magic Helpers in Our App (Super Easy Analogy!)",
        "1. Your Screen (React Dashboard) = Your desk with crayons, buttons, and a mailbox.\n"
        "2. The Translator (WebSocket Bridge) = A bilingual friend who speaks both Browser-talk and C++/TCP-talk.\n"
        "3. The Post Office (TCP Server) = Checks your secret PIN lock and delivers notes to the right room in milliseconds.\n"
        "4. The Memory Box (SQLite chat.db) = A giant notebook that never forgets messages, pictures, or checklists even if the power goes out!",
        bg="ECFDF5", border="059669"
    )

    h2("1.1 Master Table of Contents (What You Will Learn)")
    add_table(
        ["Chapter", "Topic", "Who Should Read This?"],
        [
            ["Chapter 1", "The 5-Year-Old Story & Quick Overview", "Everyone (Great 2-minute warmup!)"],
            ["Chapter 2", "System Architecture & How Every Message Travels", "All Teammates (with Diagrams 1 & 4)"],
            ["Chapter 3", "Object-Oriented Programming (OOP) Deep Dive (Units 1–6)", "Examiners, C++ Viva & All Teammates (Diagrams 2 & 3)"],
            ["Chapter 4", "File-by-File Code & Function Guide (Backend & C++)", "Anyone explaining server, DB, or C++ classes"],
            ["Chapter 5", "File-by-File Code & Function Guide (Bridge & Frontend UI)", "Anyone explaining React, UI, Cursor, or Themes"],
            ["Chapter 6", "File-by-File Guide (Automated Tests & Deployment)", "Anyone showing tests, GitHub, or Render"],
            ["Chapter 7", "Special Innovations: LCFM, Recovery, PIN Lock & Files", "Patent / Viva / Innovation Showcase (Diagrams 5 & 6)"],
            ["Chapter 8", "Complete Step-by-Step Live Demonstration Guide", "Whole Team before presenting to Prof. Vidya Gaikwad"],
        ],
        col_widths=[1.2, 3.2, 2.2]
    )

    h2("1.2 All Features Inside SocketChat PRO")
    bullet("PIN-Protected Profiles: ", "Every user locks their username with a secret 4–8 character PIN (salted PBKDF2-SHA256). No friend can log in as you!")
    bullet("Public, Group & Direct Chats: ", "Talk in the open General room, create private Groups, or chat 1-on-1 in Directs.")
    bullet("Live Collaborative Fill-in Messages (LCFM): ", "Send one living sticky-note bubble that everyone (or Specific Participants) can fill in live, with Creator-Only Attribution Privacy!")
    bullet("Multi-Image & Document Sharing: ", "Attach up to 5 images or documents (PDF, Word, Excel, ZIP, TXT) at once, paste screenshots directly, and see them immediately with a WhatsApp-style 'Sending...' pill.")
    bullet("Delete for Me & Delete for Everyone: ", "Double-tap on PC or long-press on mobile (or click the 3-dot button) to remove messages.")
    bullet("Live Typing & Notification Sound: ", "See animated typing dots when friends type, and hear a soft Web Audio chime when new messages arrive.")
    bullet("Profile Settings Page: ", "Click your avatar in the top bar to change your Username, Full Name, Bio, Email, or Security PIN live without refreshing.")
    bullet("Light & Dark Mode + SocketChat Domain Cursor: ", "Smoothly toggle Light/Dark themes and enjoy a custom speech-bubble cursor that bursts into packet sparks when you click!")

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 2: SYSTEM ARCHITECTURE & MESSAGE JOURNEY
    # =========================================================================
    h1("Chapter 2: How All the Pieces Connect (System Architecture)")
    p("Why doesn't your web browser (Chrome or Edge) talk directly to a raw TCP socket server? Because web browsers have a safety rule: JavaScript inside a webpage can only speak HTTP and WebSocket — it cannot open raw C++ TCP sockets directly!", size=11)
    p("So we built a clean 3-tier pipeline where each layer has ONE clear job:")

    add_diagram(diagrams[0], "Figure 1: The 4-Stop Post Office Architecture — From React Browser to SQLite Database")

    h2("2.1 Why Each Port Exists (Like Apartment Numbers!)")
    add_table(
        ["Service", "Port Number", "Analogy", "What Happens Here?"],
        [
            ["React + Vite Dev UI", "5173 (Local)", "Front Door / Living Room", "Draws buttons, chat bubbles, Light/Dark themes, and custom cursor."],
            ["WebSocket Bridge", "3001 / 10000", "Bilingual Translator", "Listens for WebSocket JSON from browsers and forwards it as newline-delimited JSON to TCP 8080. Also serves built HTML/CSS/JS in production!"],
            ["TCP Chat Server", "8080", "Post Office Sorting Desk", "Verifies PINs, routes messages, manages LCFM permissions, runs Recovery, and talks to SQLite."],
            ["SQLite Database", "chat.db (File)", "Permanent Filing Cabinet", "Stores users, hashed PINs, rooms, messages, attachments, and revisions on disk."],
        ],
        col_widths=[1.45, 1.15, 1.5, 2.5]
    )

    h2("2.2 What Happens in 50 Milliseconds When You Press 'Send'?")
    p("Let's trace a message or a PDF document from your keyboard to your friend's screen:")
    add_diagram(diagrams[3], "Figure 2: WhatsApp-Style Optimistic Message & Document Lifecycle")

    bullet("Step 1 (Instant Optimistic UI): ", "The moment you click Send in App.tsx, your message (with images/documents) is put straight into the chat list with a temporary clientTempId and '⏳ Sending...' badge. Your files NEVER vanish from sight!")
    bullet("Step 2 (WebSocket Envelope): ", "websocket.ts sends the JSON packet over an open WebSocket tunnel to bridge/server.js.")
    bullet("Step 3 (TCP Forwarding): ", "bridge/server.js adds a newline '\\n' and writes it into the TCP socket connected to 127.0.0.1:8080.")
    bullet("Step 4 (Backend Validation & SQLite): ", "backend/server.js checks you are a member of the room, assigns an increasing seq number (1, 2, 3...), and saves it in chat.db.")
    bullet("Step 5 (Real-Time Broadcast): ", "The server loops over every connected member's socket and pushes the message. Your screen swaps '⏳ Sending...' to '✓✓', and your friend's screen plays the soft notification chime!")

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 3: OBJECT-ORIENTED PROGRAMMING (OOP) DEEP DIVE
    # =========================================================================
    h1("Chapter 3: Object-Oriented Programming (OOP) — Where & Why It Is Used")
    p("This is the heart of our C++ course project! Every single one of the 6 syllabus units of Object Oriented Programming in C++ is implemented in backend/oop_concepts.hpp, backend/oop_concepts.cpp, backend/database.hpp/.cpp, and backend/server_enhanced.cpp.", size=11)

    callout(
        "5-Year-Old Explanation of OOP:",
        "Instead of writing one giant messy 5,000-line instruction list, OOP lets us build smart LEGO blocks called CLASSES. Each LEGO block knows its own secrets (data) and its own tricks (functions). We can snap them together, protect their secrets, and even teach child LEGO blocks new tricks from parent blocks!",
        bg="FEF3C7", border="D97706"
    )

    add_diagram(diagrams[1], "Figure 3: Complete C++ OOP Class Hierarchy, Multiple Inheritance & Exception Family")

    h2("3.1 Unit 1: OOP Fundamentals vs. Old Procedural Code")
    p("In old C-style (procedural) code, functions and data float around separately — any function can accidentally break any variable. In SocketChat PRO's C++ backend, we bundle data and behavior together into cohesive objects: User, Conversation, Message, DatabaseManager, ClientSession, Logger, ChatServer, TextMessage, CollaborativeMessage, RecoveryPlan, AuditFileStore, and CircularBacklogBuffer.")

    h2("3.2 Unit 2: Classes, Objects, Encapsulation, Static & Friend")
    add_diagram(diagrams[2], "Figure 4: Encapsulation (Locked Lunchbox) & Polymorphism (One Button, Many Toys)")
    bullet("Encapsulation (Access Specifiers): ", "In BaseMessage, fields like id, conversationId, senderId, seq, and timestamp are protected, while private members in DatabaseManager (sqlite3* db) and AuditFileStore (filePath) cannot be corrupted from outside. Callers must use safe public methods like serialize() or authenticateUser().")
    bullet("Static Members (Shared Counter): ", "BaseMessage::totalMessagesCreated is a static counter shared across ALL message objects — every time any TextMessage or CollaborativeMessage is constructed, totalMessagesCreated++ counts it, and it decrements in ~BaseMessage()!")
    bullet("Friend Functions / Classes: ", "auditFriendPrinter(const BaseMessage&) and class AuditFileStore are declared as friends in oop_concepts.hpp so they can inspect internal metadata for diagnostic logging without exposing private fields to the rest of the world.")
    bullet("Dynamic Memory Management (RAII & Smart Pointers): ", "Polymorphic messages are managed via std::unique_ptr<BaseMessage> and std::shared_ptr so memory is automatically freed with zero leaks.")

    h2("3.3 Unit 3: Constructors & Destructors (How Objects Are Born & Cleaned Up)")
    add_table(
        ["Constructor Type", "Where Used in Our Code", "5-Year-Old Explanation"],
        [
            ["Default Constructor", "BaseMessage(), CircularBacklogBuffer()", "Builds a blank starter toy with safe empty values and seq = 0."],
            ["Parameterized Constructor", "TextMessage(id, conv, sender, text, seq)", "Builds a ready-to-use message with all details filled in at birth."],
            ["Copy Constructor", "BaseMessage(const BaseMessage& other)", "Photocopies an existing message safely and increments the static counter."],
            ["Constructor Overloading", "CollaborativeMessage (3 different constructors)", "Lets you build a form with just a title OR with pre-built fields and deadlines!"],
            ["Virtual Destructor", "virtual ~BaseMessage()", "Guarantees that when a child (CollaborativeMessage) is deleted through a parent pointer, BOTH child and parent clean up properly!"],
        ],
        col_widths=[1.55, 2.2, 2.85]
    )

    h2("3.4 Unit 4: Inheritance & Polymorphism (Parent-Child & Shape-Shifting)")
    bullet("Pure Virtual Interfaces (Abstract Classes): ", "ISerializable (forces serialize()), IAuditable (forces getAuditSummary()), and IRecoverable (forces nextBatch() & hasMore()).")
    bullet("Single & Hierarchical Inheritance: ", "TextMessage inherits from BaseMessage. Six custom exceptions inherit from ChatAppException (which inherits from std::exception).")
    bullet("Multiple Inheritance: ", "CollaborativeMessage inherits from BOTH BaseMessage AND IAuditable. RecoveryPlan inherits from BOTH IRecoverable AND ISerializable.")
    bullet("Runtime Polymorphism (virtual + override): ", "When we hold a BaseMessage* ptr and call ptr->getType() or ptr->serialize(), C++ checks the vtable at runtime and runs TextMessage's version or CollaborativeMessage's version automatically!")
    bullet("Compile-Time Polymorphism (Operator Overloading): ", "operator< compares messages by sequence number seq for sorting; operator<< prints any BaseMessage cleanly to std::cout.")

    code_block(
        "// Example from backend/oop_concepts.hpp (Runtime Polymorphism)\n"
        "std::unique_ptr<BaseMessage> msg1 = std::make_unique<TextMessage>(...);\n"
        "std::unique_ptr<BaseMessage> msg2 = std::make_unique<CollaborativeMessage>(...);\n"
        "std::cout << msg1->serialize(); // Outputs normal text JSON!\n"
        "std::cout << msg2->serialize(); // Outputs LCFM collaborative form JSON!"
    )

    h2("3.5 Unit 5: File Handling (fstream, Seek & Audit Logs)")
    p("Class AuditFileStore in backend/oop_concepts.hpp uses std::ofstream and std::ifstream to write permanent audit logs to disk (test_audit.log). It demonstrates append mode (std::ios::app), binary/text checks, file-size inspection using seekg(0, std::ios::end) + tellg(), and throws FileOperationException if a file cannot be opened.")

    h2("3.6 Unit 6: Exceptions, Templates & SOLID Principles")
    bullet("Custom Exception Hierarchy: ", "ChatAppException extends std::exception with an errorCode. Subclasses: AuthenticationException (1001), UnauthorizedEditException (1002), ConcurrencyConflictException (1003), MembershipRevokedException (1004), PlanExpiredException (1005), FileOperationException (1006).")
    bullet("Generic Function Template + Specialization: ", "template <typename T> toDisplayString(const T&) converts numbers, strings, or IDs into display text, with a specialized template<> for bool ('true'/'false').")
    bullet("Generic Class Template: ", "template <typename T, size_t MaxCapacity = 100> class CircularBacklogBuffer<T, MaxCapacity> creates a fixed-memory ring buffer that stores recent messages without ever running out of RAM!")
    bullet("SOLID Principles: ", "Single Responsibility (DatabaseManager only does SQL, Logger only logs), Open/Closed (add new message types without editing BaseMessage), Liskov Substitution (any BaseMessage* works anywhere), Interface Segregation (small ISerializable/IAuditable/IRecoverable interfaces), Dependency Inversion (high-level handlers depend on interfaces).")

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 4: FILE-BY-FILE GUIDE — ROOT & BACKEND (C++ & NODE.JS)
    # =========================================================================
    h1("Chapter 4: File-by-File Code Guide — Root & Backend")
    p("Every teammate should know what EVERY file in the folder does. Let's walk through them one by one in plain English!", size=11)

    h2("4.1 Root Project Files (The Launchpad)")
    add_table(
        ["File Name", "Simple 5-Year-Old Job", "Key Functions / Commands"],
        [
            ["package.json", "Master recipe card for the whole app.", "npm run postinstall (installs all folders & builds UI), npm start (production), npm run dev (local)."],
            ["run_all.js", "Local Play Button! Starts 3 programs together.", "Spawns backend/server.js (8080), bridge/server.js (3001), and Vite dev server (5173)."],
            ["run_production.js", "Cloud Play Button! Used on Render.", "Spawns backend/server.js (TCP 8080) and bridge/server.js (serves dist/ + WebSocket on PORT)."],
            ["start.ps1 / stop.ps1", "Windows PowerShell 1-click start & stop scripts.", "Checks Node/dependencies, frees ports, opens browser, or cleanly kills running PIDs."],
            ["Dockerfile & render.yaml", "Shipping container & free cloud blueprint.", "Multi-stage Node 20 Docker build that compiles React dist/ and runs run_production.js."],
            ["create_submission_zip.py", "Neat gift-wrapper script.", "Packs source code + dist/ into socket-chat-application.zip while skipping heavy node_modules."],
        ],
        col_widths=[1.7, 2.0, 2.9]
    )

    h2("4.2 Backend C++ Files (backend/)")
    h3("1. backend/oop_concepts.hpp & backend/oop_concepts.cpp")
    p("The C++ OOP Showcase! Defines all 6 syllabus units: ChatAppException hierarchy, templates (toDisplayString, CircularBacklogBuffer), interfaces (ISerializable, IAuditable, IRecoverable), BaseMessage, TextMessage, CollaborativeMessage, RecoveryPlan, and AuditFileStore. Running oop_concepts.cpp prints a live verification log proving constructors, polymorphism, templates, and file I/O all work.")

    h3("2. backend/database.hpp & backend/database.cpp")
    p("The C++ SQLite Librarian! Wraps sqlite3.c inside the DatabaseManager class. Key structs: User, Conversation, Message, Notification, RecoveryPlanRecord, CollaborativeMessageRecord. Key methods: initSchema(), createUser(), saveMessage(), getHistory(), createGroup(), addMember(), and recovery cursor helpers.")

    h3("3. backend/server_enhanced.cpp (45 KB) & backend/server.cpp")
    p("The Native C++ Winsock2 TCP Server! Uses OOP classes ClientSession (holds each user's socket & session generation), Logger (thread-safe timestamped logs), and ChatServer (accepts TCP connections on port 8080, spawns threads, parses json.hpp messages, and broadcasts to room members).")

    h3("4. backend/client.cpp & server_windows.cpp")
    p("Console/terminal C++ client for testing TCP connections directly from a command prompt without a web browser.")

    h2("4.3 Backend Node.js Runtime (backend/server.js & backend/lib/database.js)")
    p("This is the active production TCP + SQLite engine (2,500+ lines) that powers both local dev and Render cloud! Let's explain every major function inside backend/server.js:")
    add_table(
        ["Function Name", "What It Does (Simple Explanation)"],
        [
            ["initSchema()", "Creates SQLite tables (users, conversations, conversation_members, messages, deleted_messages_for_me, sessions, notifications, recovery_cursors, recovery_plans, collaborative_messages, fields, values, revisions) and safely adds new columns (pin_hash, display_name, bio, email, attachment_json) via ALTER TABLE."],
            ["hashPin() / verifyPin()", "Salts your secret PIN with 16 random bytes and runs PBKDF2-SHA256 (1,000 rounds), comparing hashes with crypto.timingSafeEqual so hackers cannot guess PINs."],
            ["handleAuth(session, msg)", "Logs in or registers a user. Checks PIN if the profile already has one; rejects wrong/missing PIN with auth_failed. Issues auth_success + auth_ok and broadcasts online presence."],
            ["handleUpdateProfile()", "Lets a user change username (checking uniqueness!), displayName, bio, email, or Security PIN (verifying current PIN first), then broadcasts user_updated live to everyone."],
            ["handleSendMessage()", "Validates text and up to 5 image/document attachments (5 MB each), allocates a monotonic seq number, stores attachment_json in SQLite, echoes clientTempId, and broadcasts to the room."],
            ["handleDeleteMessage()", "Supports 'for_me' (hides only for that user in deleted_messages_for_me) and 'for_everyone' (verifies sender/creator, replaces text with '🚫 This message was deleted', and wipes attachment_json)."],
            ["handleFetchHistory() / handleFetchConversations()", "Loads the latest 50 messages in chronological order (excluding deleted-for-me) and builds sidebar previews (including '🖼️ photo.png' or '📎 3 attachments')."],
            ["handleCreateDirect() / handleCreateGroup() / Members", "Creates 1-on-1 or group chats, increments membership_version on add/remove/leave, and sends isInitiator: true so the creator's UI opens the chat immediately."],
            ["LCFM Handlers (handleCreateFillable, handleAppendDetail, handleEditField, handleFinalize)", "Manages living collaborative sticky-notes: checks permissions (All / Creator / Specific Participants), enforces Creator-Only Attribution Privacy in formatMessageForUser(), records revision history, and locks on completion."],
            ["Recovery Handlers (handleSyncCheck, handleCreateRecoveryPlan, handleNextRecoveryBatch)", "Compares client seq + membership_version against server state and delivers missed messages in adaptive batches while blocking revoked members."],
        ],
        col_widths=[2.1, 4.5]
    )

    p("backend/lib/database.js is a lightweight compatibility wrapper around Node's SQLite driver (better-sqlite3 / sqlite) so prepared statements work identically across Windows and Linux Docker containers.")

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 5: FILE-BY-FILE GUIDE — BRIDGE & FRONTEND (REACT + TYPESCRIPT)
    # =========================================================================
    h1("Chapter 5: File-by-File Code Guide — Bridge & Frontend UI")

    h2("5.1 The Bridge: bridge/server.js")
    p("A clean 166-line Node.js server that does TWO jobs at once:")
    bullet("Job 1 (Static Web Server): ", "Serves the compiled React files from dashboard/dist/ (HTML, CSS, JS, images) so Render only needs ONE web port!")
    bullet("Job 2 (WebSocket ↔ TCP Translator): ", "When a browser connects via WebSocket, bridge/server.js opens a paired TCP connection to 127.0.0.1:8080, forwards every browser JSON message with a '\\n', and parses every TCP line back into a WebSocket frame.")

    h2("5.2 Core Frontend Files (dashboard/src/)")
    add_table(
        ["File", "What It Does (Kid-Friendly Explanation)"],
        [
            ["main.tsx", "The ignition key! Mounts the React <App /> component into index.html."],
            ["types.ts", "The dictionary! Defines exact TypeScript shapes for User, Conversation, Message, MessageAttachment, FillableMessagePayload, RecoveryBatch, and getAvatarGradient()."],
            ["websocket.ts", "The walkie-talkie manager (wsService)! Auto-connects to ws://localhost:3001 (dev) or wss:// (Render), sends 25s ping/pong heartbeats, and auto-reconnects if Wi-Fi blinks."],
            ["utils/notificationSound.ts", "The doorbell! Uses Web Audio API (AudioContext) to synthesize a pleasant two-tone E5 -> A5 chime whenever someone sends you a message — zero MP3 files needed!"],
            ["App.tsx", "The brain of the UI! Holds currentUser, conversations, messages, activeTab, Light/Dark theme, soundEnabled, pendingAttachments (up to 5 files), WhatsApp-style optimistic sending (⏳ Sending... -> ✓✓), live typing, and all server event handlers."],
            ["App.css & index.css", "The paintbrush! Defines the modern glassmorphic Dark Mode, smooth Light Mode (.theme-light), responsive breakpoints (320px phones to 2560px ultrawide), and custom SocketChat cursor styles."],
            ["RecoveryPanel.tsx", "Visualizes Membership-Bound Adaptive Recovery status and batch progress."],
        ],
        col_widths=[1.85, 4.75]
    )

    h2("5.3 Modular UI Components (dashboard/src/components/)")
    add_table(
        ["Component File", "Job in the Interface"],
        [
            ["TopNav.tsx", "Top bar with clickable SocketChat PRO logo, Engine Online badge, global Search bar, Sound toggle (🔊/🔇), Light/Dark toggle (☀️/🌙), Activity button (🔔), clickable Profile pill, and Logout button — powered by Framer Motion & Lucide icons."],
            ["WatermelonUI.tsx", "Watermelon UI-inspired motion library! Provides CursorSpotlight (speech-bubble + socket-node cursor with 4 context states & packet-burst click sparks) and MagneticButton (spring physics + sheen hover)."],
            ["ProfileModal.tsx", "My Profile & Settings page! Lets you update Username, Full Name, Bio, Email, and Security PIN live."],
            ["FillableMessageCard.tsx", "Renders a Living Sticky-Note (LCFM) bubble in chat, shows Creator-Only contributor names, progress bar, and Finalize/Reopen/History buttons."],
            ["FillableMessageBuilder.tsx", "Modal wizard to create Freeform or Structured collaborative messages, including the searchable Specific Participants checkbox picker."],
            ["FillableField.tsx", "Renders individual form fields (text, number, date, time, select, multiselect, checkbox) with inline concurrency lock indicators."],
            ["AppendDetailModal.tsx", "Popup to append a new freeform detail (Topic + Value) into a living message."],
            ["EditDetailModal.tsx", "Popup for a contributor or creator to edit or delete an existing detail."],
            ["FillableMessageHistoryModal.tsx", "Audit timeline modal showing every revision, timestamp, and editor (creator-only privacy respected)."],
            ["CreateGroupModal.tsx", "Modal to name a new group and pick members with search & checkboxes."],
            ["GroupMembersModal.tsx", "Shows group members, Creator badge, online dots, Remove button (for creator), and Leave Group button."],
            ["DeleteMessageModal.tsx", "WhatsApp-style confirmation popup offering 'Delete for Me' and sender-authorized 'Delete for Everyone'."],
            ["MessageContextMenu.tsx", "Floating right-click / context menu for quick message & LCFM actions."],
        ],
        col_widths=[2.15, 4.45]
    )

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 6: AUTOMATED TEST SUITES & DEPLOYMENT
    # =========================================================================
    h1("Chapter 6: Automated Tests & Cloud Deployment Guide")
    p("Instead of guessing whether features work, we wrote 12 automated Node.js test and benchmark scripts inside tests/ that act like robot users!", size=11)

    add_table(
        ["Test Script", "What Robot Test It Runs"],
        [
            ["test_pin_auth.js", "Registers Alice & Bob with PINs, verifies wrong PIN & missing PIN are rejected, and blocks cross-user login."],
            ["test_attachments.js", "Sends image + PDF over WebSocket, checks real-time delivery, SQLite history persistence, and Delete for Everyone cleanup."],
            ["test_profile_and_multi_attachments.js", "Sends 3 files in one message, blocks duplicate usernames on profile update, updates details + PIN, and broadcasts user_updated live."],
            ["test_delete_and_typing.js", "Tests live typing broadcast, Delete for Me (hidden only for Bob), and Delete for Everyone."],
            ["test_specific_participants_assignment.js", "Verifies assigned user Bob can append to a Specific Participants LCFM, while unassigned Charlie is blocked."],
            ["test_live_multiclient_ws.js", "End-to-end multi-client WebSocket test for messages, typing, LCFM creation, live append, and delete."],
            ["test_fillable_message.js", "Tests structured LCFM fields, validation, concurrency conflicts, and finalization locking."],
            ["test_dynamic_append_privacy.js", "Proves Creator sees contributor names while other participants see data anonymously."],
            ["test_recovery.js", "Simulates disconnect/reconnect and proves Membership-Bound Recovery blocks revoked users."],
            ["test_demo_scenario.js", "Runs a full multi-user classroom/trip coordination scenario end-to-end."],
            ["benchmark.js & benchmark_fillin.js", "Measures throughput and latency under heavy concurrent recovery and LCFM edits."],
        ],
        col_widths=[2.45, 4.15]
    )

    h2("6.1 How Deployment Works (GitHub + Render + Submission Zip)")
    bullet("GitHub Sync: ", "Every commit pushed to main on github.com/nachiketkul10-07/Socket-chat-application-advanced triggers Render automatically.")
    bullet("Render Free Cloud: ", "Uses render.yaml (npm run postinstall builds dashboard/dist/, then npm start runs node run_production.js).")
    bullet("Executable Submission Zip: ", "create_submission_zip.py packages all 120 project files + compiled dist/ into socket-chat-application.zip (~4.86 MB). Anyone can unzip, run 'npm install' and 'npm start' (or '.\\start.ps1'), and use it immediately!")

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 7: DEEP DIVE INTO SPECIAL INNOVATIONS
    # =========================================================================
    h1("Chapter 7: Our Core Innovations (Easy Visual Guide)")

    add_diagram(diagrams[4], "Figure 5: Live Collaborative Fill-in Messages (LCFM) & Membership-Bound Recovery")

    h2("7.1 Live Collaborative Fill-in Messages (LCFM) — Why It Is Patent-Worthy")
    p("Normal chat apps force 20 people to send 20 separate replies ('My PRN is 101', 'Pickup: Gate 2'), burying the chat! LCFM turns ONE message into a live collaborative container. Better yet, our Creator-Only Attribution Privacy ensures teammates can share details without broadcasting personal identity to the whole crowd, while the organizer (Creator) sees full audit provenance.")

    h2("7.2 Security PIN Lock & Anti-Impersonation")
    add_diagram(diagrams[5], "Figure 6: Cryptographic PIN Protection (PBKDF2-SHA256 + Salt)")
    p("When you pick a username and enter a 4–8 character PIN, the backend generates a unique 16-byte random salt, mixes it 1,000 times with SHA-256, and stores only salt:hash in SQLite. Even if someone knows your username or clicks your Quick-Connect chip, they cannot enter your profile without your secret PIN.")

    h2("7.3 Responsive Design + Domain Cursor + Optimistic Docs")
    bullet("Any Screen Size: ", "Works cleanly on 320px phones (icon-compacted TopNav & composer), 768px–1100px split-screen Edge/Chrome windows (two-row search + stacked list/activity + back button), 1366px laptops, and 1800px+ ultrawide monitors.")
    bullet("SocketChat Domain Cursor: ", "Features a speech-bubble frame + live socket-node core that morphs for buttons, messages, and text inputs, and emits 4-way packet sparks on every click.")
    bullet("WhatsApp-Style Optimistic Docs: ", "Attached documents and images appear immediately in chat with '⏳ Sending...' and switch to '✓✓' upon server confirmation.")

    doc.add_page_break()

    # =========================================================================
    # CHAPTER 8: COMPLETE LIVE PROJECT DEMONSTRATION GUIDE
    # =========================================================================
    h1("Chapter 8: Step-by-Step Project Demonstration Guide")
    p("Use this exact script when presenting SocketChat PRO to Prof. Vidya Gaikwad, external examiners, or hackathon judges!", size=11)

    h2("8.1 60-Second Pre-Demo Checklist")
    bullet("1. Start the App: ", "Run '.\\start.ps1' (or 'node run_all.js') in the project folder, OR open the live Render URL in two side-by-side browsers (e.g., Chrome on left, Edge on right).")
    bullet("2. Verify 'Engine Online': ", "Confirm the green pulsing dot says 'Engine Online' in both windows.")
    bullet("3. Optional Automated Proof: ", "Keep a terminal open ready to run 'node tests/test_pin_auth.js' or 'node tests/test_profile_and_multi_attachments.js' if asked for live test proof.")

    h2("8.2 The 7-Scene Live Demo Script (5 Minutes Total)")
    add_table(
        ["Scene", "Who Presents (Suggested)", "Exact Steps to Click on Screen", "What to Say Out Loud"],
        [
            ["Scene 1:\nPIN Security", "Nachiket", "1. Click 'Nachiket' chip, enter PIN '1234', click Secure Login.\n2. In Browser 2, try logging in as 'Nachiket' with wrong PIN '9999'.\n3. Show red rejection banner, then log in as 'Prathamesh' with PIN '5678'.", "\"Every profile is protected with salted PBKDF2-SHA256 PIN hashing so nobody can impersonate another user.\""],
            ["Scene 2:\nReal-Time Chat & Sound", "Aryan", "1. Open 'General' in both browsers.\n2. Type in Browser 1 -> show animated typing indicator in Browser 2.\n3. Send message -> hear the Web Audio chime & see instant delivery without refresh!", "\"Messages travel over WebSocket -> Bridge -> TCP Socket 8080 and persist in SQLite.\""],
            ["Scene 3:\nMulti-Docs & Images", "Prathamesh", "1. Click 📎 and select 2–3 images/PDFs at once.\n2. Click Send -> point out the immediate '⏳ Sending...' pill turning into '✓✓'.\n3. Click an image in Browser 2 to open the Lightbox and download a PDF.", "\"Just like WhatsApp, documents stay visible immediately while sending and support full-screen preview.\""],
            ["Scene 4:\nLCFM Living Bubble", "Nachiket", "1. Click '📋 Live Fill-in'.\n2. Choose 'Specific Participants' -> select Prathamesh.\n3. Send, then append a detail from Prathamesh.\n4. Show Nachiket (creator) sees Prathamesh's name, while others see data anonymously!", "\"This solves chat clutter and introduces our Creator-Only Attribution Privacy model.\""],
            ["Scene 5:\nDelete & Profile", "Prathamesh", "1. Double-tap a message on PC -> click 'Delete for Everyone'.\n2. Click top-right Profile pill -> change Display Name / Bio -> Save.\n3. Toggle ☀️ Light / 🌙 Dark mode and show our SocketChat speech-bubble cursor!", "\"Light/Dark mode, profile updates, and deletion all sync live across clients.\""],
            ["Scene 6:\nC++ OOP Code", "Amey", "1. Open backend/oop_concepts.hpp & oop_concepts.cpp.\n2. Point to BaseMessage, CollaborativeMessage (multiple inheritance), Templates, Exceptions & AuditFileStore.", "\"All 6 units of our C++ OOP syllabus are cleanly implemented with RAII, virtual polymorphism, templates, and SOLID design.\""],
            ["Scene 7:\nRecovery & Tests", "Aryan / Amey", "1. Run 'node tests/test_recovery.js' or 'node tests/test_pin_auth.js' in terminal.\n2. Show 100% PASS output.", "\"Our automated test suite proves security, recovery, and real-time concurrency work reliably.\""],
        ],
        col_widths=[1.05, 1.0, 2.35, 2.2]
    )

    h2("8.3 Viva & Examiner Q&A Cheat Sheet")
    bullet("Q: Why do you have both Node.js and C++ in backend/? ", "A: backend/oop_concepts.hpp/.cpp, database.cpp, and server_enhanced.cpp implement the complete C++ Winsock2 + OOP architecture (Units 1–6), while backend/server.js implements the identical JSON/TCP protocol for cross-platform cloud deployment on Render.")
    bullet("Q: Why is there a Bridge (port 3001) between React and TCP (port 8080)? ", "A: Browsers cannot open raw TCP sockets for security reasons. bridge/server.js translates browser WebSockets into newline-delimited TCP JSON.")
    bullet("Q: How do you prevent someone from reading messages after being kicked from a group? ", "A: Every add/remove increments conversations.membership_version. Recovery checks both the user's current membership and epoch before replaying any batch.")
    bullet("Q: How is the custom cursor built without slowing down the app? ", "A: WatermelonUI.tsx uses Framer Motion's GPU-accelerated MotionValues & Springs (bypassing React re-renders on mousemove) and automatically disables itself on touchscreens.")

    # Add a clean final sign-off box
    callout(
        "Project Ready for Evaluation & Submission!",
        "All 4 team members (Amey Kulkarni, Aryan Kulkarni, Nachiket Kulkarni, Prathamesh) contributed equally (25% each). "
        "The live application, GitHub repository, automated test suites, and executable submission archive (socket-chat-application.zip) are 100% verified and ready.",
        bg="ECFDF5", border="059669"
    )

    from master_doc_deep_dive import add_deep_dive_sections
    add_deep_dive_sections(doc, p, h1, h2, h3, bullet, callout, code_block, add_table, C_NAVY, C_BLUE, C_DARK, C_MUTED)

    doc.save(OUTPUT_DOCX)
    print("Generated Master Document:", OUTPUT_DOCX)


if __name__ == "__main__":
    diagrams = generate_diagrams()
    build_document(diagrams)


def append_deep_dive_chapters(doc, p, h1, h2, h3, bullet, callout, code_block, add_table, C_NAVY, C_BLUE, C_DARK, C_MUTED):
    # Insert right before saving by calling from a wrapper or rebuilding
    pass
