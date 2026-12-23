import os
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "receipts")
os.makedirs(UPLOAD_DIR, exist_ok=True)


class PDFService:

    @staticmethod
    def generate_bill_pdf(order) -> str:
        pdf_filename = f"bill_{order.id}.pdf"
        file_path = os.path.join(UPLOAD_DIR, pdf_filename)

        doc = SimpleDocTemplate(
            file_path,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'DocTitle',
            parent=styles['Heading1'],
            fontSize=22,
            leading=26,
            alignment=TA_CENTER,
            textColor=colors.HexColor('#F97316'),
            fontName='Helvetica-Bold'
        )

        subtitle_style = ParagraphStyle(
            'DocSubTitle',
            parent=styles['Normal'],
            fontSize=10,
            leading=12,
            alignment=TA_CENTER,
            textColor=colors.HexColor('#6B7280')
        )

        header_right = ParagraphStyle(
            'HeaderRight',
            parent=styles['Normal'],
            fontSize=9,
            leading=12,
            alignment=TA_RIGHT,
            textColor=colors.HexColor('#374151')
        )

        table_header_style = ParagraphStyle(
            'TableHeader',
            parent=styles['Normal'],
            fontSize=9,
            leading=11,
            alignment=TA_LEFT,
            textColor=colors.white,
            fontName='Helvetica-Bold'
        )

        table_body_style = ParagraphStyle(
            'TableBody',
            parent=styles['Normal'],
            fontSize=9,
            leading=12,
            textColor=colors.HexColor('#111827')
        )

        table_body_right = ParagraphStyle(
            'TableBodyRight',
            parent=styles['Normal'],
            fontSize=9,
            leading=12,
            alignment=TA_RIGHT,
            textColor=colors.HexColor('#111827')
        )

        elements = []

        # Restaurant Header
        restaurant_name = order.restaurant.restaurant_name if order.restaurant else "ServIQ Fine Dining"
        currency_label = "INR"
        symbol = "₹"
        bill_no = f"INV-{datetime.now().year}-{order.id[:6].upper()}"

        elements.append(Paragraph(restaurant_name.upper(), title_style))
        elements.append(Paragraph("104 Grand Culinary Avenue, Metro City • Ph: +91 98765 43210", subtitle_style))
        elements.append(Paragraph("GSTIN: 27AAAAA0000A1Z5 | FSSAI Lic No: 11521000001234", subtitle_style))
        elements.append(Spacer(1, 10))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E5E7EB'), spaceAfter=10))

        waiter_name = order.waiter.full_name if order.waiter else "Staff"

        # Invoice Metadata Header
        meta_data = [
            [
                Paragraph(f"<b>TAX INVOICE / BILL</b><br/>Invoice #: <b>{bill_no}</b><br/>Date: <b>{datetime.now().strftime('%d-%b-%Y %I:%M %p')}</b>", table_body_style),
                Paragraph(f"Table #: <b>Table {order.table.table_number if order.table else 'N/A'}</b><br/>Guests: <b>{order.table.capacity if order.table else 2} Diners</b><br/>Waiter: <b>{waiter_name}</b>", header_right)
            ]
        ]
        meta_table = Table(meta_data, colWidths=[270, 270])
        meta_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('PADDING', (0, 0), (-1, -1), 0),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 15))

        # Items Table Header & Body
        table_data = [
            [
                Paragraph("QTY", table_header_style),
                Paragraph("ITEM DESCRIPTION", table_header_style),
                Paragraph(f"PRICE ({currency_label})", ParagraphStyle('THRight', parent=table_header_style, alignment=TA_RIGHT)),
                Paragraph(f"AMOUNT ({currency_label})", ParagraphStyle('THRight', parent=table_header_style, alignment=TA_RIGHT))
            ]
        ]

        for item in order.items:
            d_name = item.dish.name if item.dish else "Item"
            if item.special_instructions:
                d_name += f"<br/><font size=7 color='#F97316'><i>* Note: {item.special_instructions}</i></font>"

            table_data.append([
                Paragraph(str(item.quantity), table_body_style),
                Paragraph(d_name, table_body_style),
                Paragraph(f"{item.unit_price:.2f}", table_body_right),
                Paragraph(f"{item.subtotal:.2f}", table_body_right)
            ])

        items_table = Table(table_data, colWidths=[40, 320, 90, 90])
        items_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1F2937')),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#F3F4F6')),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#E5E7EB')),
            ('PADDING', (0, 0), (-1, -1), 6),
        ]))
        elements.append(items_table)
        elements.append(Spacer(1, 15))

        # Totals Section
        subtotal = round(order.total_amount - order.tax_amount, 2)
        total_tax = order.tax_amount
        cgst = round(total_tax / 2, 2)
        sgst = round(total_tax / 2, 2)
        grand_total = order.total_amount

        totals_data = [
            [Paragraph("Subtotal:", table_body_right), Paragraph(f"{symbol}{subtotal:.2f}", table_body_right)],
            [Paragraph("CGST @ 2.5%:", table_body_right), Paragraph(f"{symbol}{cgst:.2f}", table_body_right)],
            [Paragraph("SGST @ 2.5%:", table_body_right), Paragraph(f"{symbol}{sgst:.2f}", table_body_right)],
            [Paragraph("Total Taxes (5%):", table_body_right), Paragraph(f"{symbol}{total_tax:.2f}", table_body_right)],
            [Paragraph("<b>GRAND TOTAL ({currency_label}):</b>", ParagraphStyle('GT', parent=table_body_right, fontSize=11, fontName='Helvetica-Bold')), Paragraph(f"<b>{symbol}{grand_total:.2f}</b>", ParagraphStyle('GTV', parent=table_body_right, fontSize=11, fontName='Helvetica-Bold', textColor=colors.HexColor('#F97316')))]
        ]
        totals_table = Table(totals_data, colWidths=[420, 120])
        totals_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('PADDING', (0, 0), (-1, -1), 3),
            ('LINEABOVE', (0, 4), (-1, 4), 1, colors.HexColor('#111827')),
        ]))
        elements.append(totals_table)
        elements.append(Spacer(1, 20))

        # Footer Notes
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E5E7EB'), spaceAfter=10))
        elements.append(Paragraph("<b>THANK YOU FOR DINING WITH US! PLEASE VISIT AGAIN.</b>", ParagraphStyle('FooterText', parent=subtitle_style, fontName='Helvetica-Bold', textColor=colors.HexColor('#111827'))))
        elements.append(Paragraph("Powered by ServIQ AI Restaurant Operating System", subtitle_style))

        doc.build(elements)
        return f"/uploads/receipts/{pdf_filename}"

    @staticmethod
    def generate_bill_pdf_from_bill(db, bill) -> str:
        pdf_filename = f"official_bill_{bill.id}.pdf"
        file_path = os.path.join(UPLOAD_DIR, pdf_filename)

        doc = SimpleDocTemplate(
            file_path,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'BillDocTitle',
            parent=styles['Heading1'],
            fontSize=22,
            leading=26,
            alignment=TA_CENTER,
            textColor=colors.HexColor('#F97316'),
            fontName='Helvetica-Bold'
        )

        subtitle_style = ParagraphStyle(
            'BillDocSubTitle',
            parent=styles['Normal'],
            fontSize=9,
            leading=12,
            alignment=TA_CENTER,
            textColor=colors.HexColor('#6B7280')
        )

        table_header_style = ParagraphStyle(
            'BillTableHeader',
            parent=styles['Normal'],
            fontSize=9,
            leading=11,
            alignment=TA_LEFT,
            textColor=colors.white,
            fontName='Helvetica-Bold'
        )

        table_body_style = ParagraphStyle(
            'BillTableBody',
            parent=styles['Normal'],
            fontSize=9,
            leading=12,
            textColor=colors.HexColor('#111827')
        )

        table_body_right = ParagraphStyle(
            'BillTableBodyRight',
            parent=styles['Normal'],
            fontSize=9,
            leading=12,
            alignment=TA_RIGHT,
            textColor=colors.HexColor('#111827')
        )

        elements = []

        # Restaurant Metadata Header
        restaurant_name = bill.restaurant.restaurant_name if bill.restaurant else "ServIQ Fine Dining"
        currency = "₹"  # Enforce INR currency formatting as requested
        bill_no = bill.bill_number

        elements.append(Paragraph(restaurant_name.upper(), title_style))
        elements.append(Paragraph("104 Grand Culinary Avenue, Metro City • Ph: +91 98765 43210", subtitle_style))
        elements.append(Paragraph("GSTIN: 27AAAAA0000A1Z5 | FSSAI Lic No: 11521000001234", subtitle_style))
        elements.append(Spacer(1, 10))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E5E7EB'), spaceAfter=10))

        # Session & Waiter Info
        table_number = bill.table.table_number if bill.table else "N/A"
        waiter_name = "Staff"
        guest_count = 2
        if hasattr(bill, "session") and bill.session:
            guest_count = bill.session.guest_count or 2
            if bill.session.waiter:
                waiter_name = bill.session.waiter.full_name

        created_str = bill.created_at.strftime('%d-%b-%Y %I:%M %p') if bill.created_at else datetime.now().strftime('%d-%b-%Y %I:%M %p')

        meta_data = [
            [
                Paragraph(f"<b>TAX INVOICE / BILL</b><br/>Bill #: <b>{bill_no}</b><br/>Date: <b>{created_str}</b>", table_body_style),
                Paragraph(f"Table #: <b>Table {table_number}</b><br/>Guests: <b>{guest_count} Diners</b><br/>Status: <b>{bill.status}</b>", ParagraphStyle('HR', parent=table_body_right, alignment=TA_RIGHT))
            ]
        ]
        meta_table = Table(meta_data, colWidths=[270, 270])
        meta_table.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('PADDING', (0, 0), (-1, -1), 0)]))
        elements.append(meta_table)
        elements.append(Spacer(1, 15))

        # Ordered Items Table
        table_data = [
            [
                Paragraph("QTY", table_header_style),
                Paragraph("ITEM DESCRIPTION", table_header_style),
                Paragraph(f"PRICE ({currency})", ParagraphStyle('THRight', parent=table_header_style, alignment=TA_RIGHT)),
                Paragraph(f"AMOUNT ({currency})", ParagraphStyle('THRight', parent=table_header_style, alignment=TA_RIGHT))
            ]
        ]

        for item in bill.items:
            table_data.append([
                Paragraph(str(item.quantity), table_body_style),
                Paragraph(item.dish_name_snapshot, table_body_style),
                Paragraph(f"{item.unit_price:.2f}", table_body_right),
                Paragraph(f"{item.subtotal:.2f}", table_body_right)
            ])

        items_table = Table(table_data, colWidths=[40, 320, 90, 90])
        items_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1F2937')),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#F3F4F6')),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#E5E7EB')),
            ('PADDING', (0, 0), (-1, -1), 6),
        ]))
        elements.append(items_table)
        elements.append(Spacer(1, 15))

        # Financial Calculations (in INR)
        totals_data = [
            [Paragraph("Subtotal:", table_body_right), Paragraph(f"{currency}{bill.subtotal:.2f}", table_body_right)]
        ]

        if bill.discount_amount > 0:
            totals_data.append([Paragraph(f"Discount ({bill.discount_reason or bill.discount_type}):", table_body_right), Paragraph(f"-{currency}{bill.discount_amount:.2f}", table_body_right)])

        totals_data.append([Paragraph("Taxable Amount:", table_body_right), Paragraph(f"{currency}{bill.taxable_amount:.2f}", table_body_right)])

        if bill.tax_breakdown:
            for t in bill.tax_breakdown:
                totals_data.append([Paragraph(f"{t.get('name', 'Tax')} ({t.get('rate', 0)}%):", table_body_right), Paragraph(f"{currency}{t.get('amount', 0):.2f}", table_body_right)])
        else:
            totals_data.append([Paragraph("Taxes (5% GST):", table_body_right), Paragraph(f"{currency}{bill.tax_amount:.2f}", table_body_right)])

        if bill.service_charge_amount > 0:
            totals_data.append([Paragraph(f"Service Charge ({bill.service_charge_rate}%):", table_body_right), Paragraph(f"{currency}{bill.service_charge_amount:.2f}", table_body_right)])

        if bill.rounding_amount != 0:
            totals_data.append([Paragraph("Rounding Adjustment:", table_body_right), Paragraph(f"{currency}{bill.rounding_amount:.2f}", table_body_right)])

        totals_data.append([
            Paragraph("<b>GRAND TOTAL (INR):</b>", ParagraphStyle('GT', parent=table_body_right, fontSize=11, fontName='Helvetica-Bold')),
            Paragraph(f"<b>{currency}{bill.grand_total:.2f}</b>", ParagraphStyle('GTV', parent=table_body_right, fontSize=11, fontName='Helvetica-Bold', textColor=colors.HexColor('#F97316')))
        ])

        totals_table = Table(totals_data, colWidths=[420, 120])
        totals_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('PADDING', (0, 0), (-1, -1), 3),
            ('LINEABOVE', (0, -1), (-1, -1), 1, colors.HexColor('#111827')),
        ]))
        elements.append(totals_table)
        elements.append(Spacer(1, 20))

        # Footer Notes & Barcode Preview
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E5E7EB'), spaceAfter=10))
        elements.append(Paragraph("<b>THANK YOU FOR DINING WITH US! PLEASE VISIT AGAIN.</b>", ParagraphStyle('FooterText', parent=subtitle_style, fontName='Helvetica-Bold', textColor=colors.HexColor('#111827'))))
        elements.append(Paragraph("Powered by ServIQ AI Restaurant Operating System", subtitle_style))

        doc.build(elements)
        return f"/uploads/receipts/{pdf_filename}"

