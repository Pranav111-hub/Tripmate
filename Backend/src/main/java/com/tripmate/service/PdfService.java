package com.tripmate.service;

import com.itextpdf.text.*;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import com.tripmate.entity.Invoice;
import com.tripmate.entity.InvoiceSplit;
import com.tripmate.repository.InvoiceSplitRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Stream;

@Service
public class PdfService {

        @Autowired
        private InvoiceSplitRepository invoiceSplitRepository;

        @Autowired
        private com.tripmate.repository.HotelBookingRepository hotelBookingRepository;

        @Autowired
        private com.tripmate.repository.SightseeingBookingRepository sightseeingBookingRepository;

        public ByteArrayInputStream generateInvoicePdf(Invoice invoice) {
                Document document = new Document(PageSize.A4);
                ByteArrayOutputStream out = new ByteArrayOutputStream();

                try {
                        PdfWriter writer = PdfWriter.getInstance(document, out);
                        document.open();

                        // Colors
                        BaseColor PRIMARY_COLOR = new BaseColor(63, 81, 181); // Indigo
                        BaseColor ACCENT_COLOR = new BaseColor(240, 240, 240); // Light Grey
                        BaseColor TEXT_COLOR = BaseColor.BLACK;

                        // Fonts
                        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 24, PRIMARY_COLOR);
                        Font subTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, BaseColor.DARK_GRAY);
                        Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, BaseColor.WHITE);
                        Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, TEXT_COLOR);
                        Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, TEXT_COLOR);

                        // LOGO / BRANDING HEADER
                        PdfPTable headerTable = new PdfPTable(2);
                        headerTable.setWidthPercentage(100);

                        PdfPCell brandCell = new PdfPCell(new Phrase("Trip Mate", titleFont));
                        brandCell.setBorder(Rectangle.NO_BORDER);
                        headerTable.addCell(brandCell);

                        PdfPCell invoiceTitleCell = new PdfPCell(
                                        new Phrase("INVOICE", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20,
                                                        BaseColor.LIGHT_GRAY)));
                        invoiceTitleCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                        invoiceTitleCell.setBorder(Rectangle.NO_BORDER);
                        headerTable.addCell(invoiceTitleCell);

                        document.add(headerTable);

                        // Separator Line
                        com.itextpdf.text.pdf.draw.LineSeparator line = new com.itextpdf.text.pdf.draw.LineSeparator();
                        line.setLineColor(BaseColor.LIGHT_GRAY);
                        document.add(new Paragraph(" "));
                        document.add(line);
                        document.add(new Paragraph(" "));

                        // INFO SECTION (Two Columns)
                        PdfPTable infoTable = new PdfPTable(2);
                        infoTable.setWidthPercentage(100);
                        infoTable.setSpacingAfter(20);

                        // Left Column: Trip Details
                        PdfPCell tripInfoCell = new PdfPCell();
                        tripInfoCell.setBorder(Rectangle.NO_BORDER);
                        tripInfoCell.addElement(new Paragraph("TRIP DETAILS", subTitleFont));
                        tripInfoCell
                                        .addElement(new Paragraph(
                                                        "Location: " + invoice.getTrip().getLocation().getName(),
                                                        normalFont));
                        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd MMM yyyy");
                        String dates = invoice.getTrip().getStartDate().format(formatter) + " - "
                                        + invoice.getTrip().getEndDate().format(formatter);
                        tripInfoCell.addElement(new Paragraph("Dates: " + dates, normalFont));
                        tripInfoCell
                                        .addElement(new Paragraph(
                                                        "Organizer: " + invoice.getTrip().getOrganizer().getName(),
                                                        normalFont));
                        infoTable.addCell(tripInfoCell);

                        // Right Column: Invoice Meta
                        PdfPCell metaInfoCell = new PdfPCell();
                        metaInfoCell.setBorder(Rectangle.NO_BORDER);
                        metaInfoCell.setHorizontalAlignment(Element.ALIGN_RIGHT);

                        Paragraph pId = new Paragraph("Invoice ID: #" + invoice.getId(), boldFont);
                        pId.setAlignment(Element.ALIGN_RIGHT);
                        metaInfoCell.addElement(pId);

                        Paragraph pDate = new Paragraph("Date: " + java.time.LocalDate.now().format(formatter),
                                        normalFont);
                        pDate.setAlignment(Element.ALIGN_RIGHT);
                        metaInfoCell.addElement(pDate);

                        Paragraph pStatus = new Paragraph("Status: " + invoice.getStatus(), boldFont);
                        pStatus.setAlignment(Element.ALIGN_RIGHT);
                        metaInfoCell.addElement(pStatus);

                        infoTable.addCell(metaInfoCell);
                        document.add(infoTable);

                        // TABLE HEADER
                        PdfPTable table = new PdfPTable(3);
                        table.setWidthPercentage(100);
                        table.setWidths(new int[] { 4, 3, 3 });
                        table.setHeaderRows(1);

                        Stream.of("Participant", "Amount (INR)", "Payment Status")
                                        .forEach(headerTitle -> {
                                                PdfPCell header = new PdfPCell();
                                                header.setBackgroundColor(PRIMARY_COLOR);
                                                header.setHorizontalAlignment(Element.ALIGN_CENTER);
                                                header.setVerticalAlignment(Element.ALIGN_MIDDLE);
                                                header.setPadding(8);
                                                header.setPhrase(new Phrase(headerTitle, headerFont));
                                                table.addCell(header);
                                        });

                        // TABLE ROWS
                        List<InvoiceSplit> splits = invoiceSplitRepository.findByInvoiceId(invoice.getId());
                        boolean alternate = false;
                        for (InvoiceSplit split : splits) {
                                BaseColor bgColor = alternate ? ACCENT_COLOR : BaseColor.WHITE;

                                PdfPCell nameCell = new PdfPCell(new Phrase(split.getUser().getName(), normalFont));
                                nameCell.setPadding(8);
                                nameCell.setBackgroundColor(bgColor);
                                nameCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
                                table.addCell(nameCell);

                                PdfPCell amountCell = new PdfPCell(
                                                new Phrase("INR " + String.format("%.2f", split.getAmount()),
                                                                normalFont));
                                amountCell.setPadding(8);
                                amountCell.setBackgroundColor(bgColor);
                                amountCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                                amountCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
                                table.addCell(amountCell);

                                PdfPCell statusCell = new PdfPCell(new Phrase(split.getStatus().name(), boldFont));
                                statusCell.setPadding(8);
                                statusCell.setBackgroundColor(bgColor);
                                statusCell.setHorizontalAlignment(Element.ALIGN_CENTER);
                                statusCell.setVerticalAlignment(Element.ALIGN_MIDDLE);
                                table.addCell(statusCell);

                                alternate = !alternate;
                        }
                        document.add(table);

                        // BOOKED SERVICES SECTION
                        document.add(new Paragraph(" "));
                        PdfPCell servicesCell = new PdfPCell();
                        servicesCell.setBorder(Rectangle.NO_BORDER);
                        servicesCell.addElement(new Paragraph("BOOKED SERVICES", subTitleFont));
                        document.add(servicesCell);
                        document.add(new Paragraph(" "));

                        PdfPTable serviceTable = new PdfPTable(4);
                        serviceTable.setWidthPercentage(100);
                        serviceTable.setWidths(new int[] { 3, 5, 3, 3 });
                        serviceTable.setHeaderRows(1);

                        Stream.of("Type", "Details", "Date", "Cost").forEach(headerTitle -> {
                                PdfPCell header = new PdfPCell();
                                header.setBackgroundColor(PRIMARY_COLOR);
                                header.setHorizontalAlignment(Element.ALIGN_CENTER);
                                header.setVerticalAlignment(Element.ALIGN_MIDDLE);
                                header.setPadding(8);
                                header.setPhrase(new Phrase(headerTitle, headerFont));
                                serviceTable.addCell(header);
                        });

                        Long tripId = invoice.getTrip().getId();
                        List<com.tripmate.entity.HotelBooking> hotels = hotelBookingRepository.findByTripId(tripId);
                        List<com.tripmate.entity.SightseeingBooking> sightseeing = sightseeingBookingRepository
                                        .findByTripId(tripId);

                        boolean altService = false;
                        DateTimeFormatter dateFormatter = DateTimeFormatter.ofPattern("dd MMM");

                        for (com.tripmate.entity.HotelBooking h : hotels) {
                                BaseColor bg = altService ? ACCENT_COLOR : BaseColor.WHITE;

                                PdfPCell typeCell = new PdfPCell(new Phrase("Hotel", normalFont));
                                typeCell.setPadding(8);
                                typeCell.setBackgroundColor(bg);
                                serviceTable.addCell(typeCell);

                                PdfPCell detailCell = new PdfPCell(new Phrase(
                                                h.getHotel().getName() + "\n" + h.getHotel().getAddress(), normalFont));
                                detailCell.setPadding(8);
                                detailCell.setBackgroundColor(bg);
                                serviceTable.addCell(detailCell);

                                PdfPCell dateCell = new PdfPCell(new Phrase(
                                                h.getCheckInDate().format(dateFormatter) + " - "
                                                                + h.getCheckOutDate().format(dateFormatter),
                                                normalFont));
                                dateCell.setPadding(8);
                                dateCell.setBackgroundColor(bg);
                                serviceTable.addCell(dateCell);

                                PdfPCell costCell = new PdfPCell(new Phrase("INR " + h.getTotalCost(), normalFont));
                                costCell.setPadding(8);
                                costCell.setBackgroundColor(bg);
                                costCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                                serviceTable.addCell(costCell);

                                altService = !altService;
                        }

                        for (com.tripmate.entity.SightseeingBooking s : sightseeing) {
                                BaseColor bg = altService ? ACCENT_COLOR : BaseColor.WHITE;

                                PdfPCell typeCell = new PdfPCell(new Phrase("Sightseeing", normalFont));
                                typeCell.setPadding(8);
                                typeCell.setBackgroundColor(bg);
                                serviceTable.addCell(typeCell);

                                PdfPCell detailCell = new PdfPCell(
                                                new Phrase(s.getSightseeing().getLocation().getName(), normalFont));
                                detailCell.setPadding(8);
                                detailCell.setBackgroundColor(bg);
                                serviceTable.addCell(detailCell);

                                PdfPCell dateCell = new PdfPCell(
                                                new Phrase(s.getVisitDate().format(dateFormatter), normalFont));
                                dateCell.setPadding(8);
                                dateCell.setBackgroundColor(bg);
                                serviceTable.addCell(dateCell);

                                PdfPCell costCell = new PdfPCell(new Phrase("INR " + s.getCost(), normalFont));
                                costCell.setPadding(8);
                                costCell.setBackgroundColor(bg);
                                costCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                                serviceTable.addCell(costCell);

                                altService = !altService;
                        }
                        document.add(serviceTable);

                        // TOTAL SECTION
                        document.add(new Paragraph(" "));
                        PdfPTable totalTable = new PdfPTable(2);
                        totalTable.setWidthPercentage(40);
                        totalTable.setHorizontalAlignment(Element.ALIGN_RIGHT);

                        PdfPCell labelCell = new PdfPCell(new Phrase("Total Trip Budget:", boldFont));
                        labelCell.setBorder(Rectangle.NO_BORDER);
                        labelCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                        totalTable.addCell(labelCell);

                        PdfPCell valueCell = new PdfPCell(new Phrase(
                                        "INR " + String.format("%.2f", invoice.getTotalAmount()),
                                        FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, PRIMARY_COLOR)));
                        valueCell.setBorder(Rectangle.NO_BORDER);
                        valueCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                        totalTable.addCell(valueCell);

                        document.add(totalTable);

                        // FOOTER
                        document.add(new Paragraph("\n\n\n"));
                        Paragraph footer = new Paragraph("Thank you for choosing Trip Mate for your adventures!",
                                        FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 10, BaseColor.GRAY));
                        footer.setAlignment(Element.ALIGN_CENTER);
                        document.add(footer);

                        document.close();

                } catch (DocumentException ex) {
                        throw new RuntimeException("Error generating PDF", ex);
                }

                return new ByteArrayInputStream(out.toByteArray());
        }
}
