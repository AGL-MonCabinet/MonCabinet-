package ci.moncabinet.modules.medical.service;
import ci.moncabinet.modules.agenda.domain.Praticien;
import ci.moncabinet.modules.billing.domain.Facture;
import ci.moncabinet.modules.patient.domain.Patient;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.modules.medical.domain.LigneOrdonnance;
import ci.moncabinet.modules.medical.domain.Ordonnance;
import ci.moncabinet.modules.billing.domain.Paiement;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class PdfService {

    private static final Color PRIMARY_GREEN = new Color(8, 127, 99);
    private static final Color LIGHT_GREEN = new Color(221, 244, 233);
    private static final Color DARK_TEXT = new Color(17, 24, 39);
    private static final Color MUTED_TEXT = new Color(100, 116, 139);
    private static final Color BORDER_COLOR = new Color(226, 232, 240);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")
            .withZone(ZoneId.of("Africa/Abidjan"));

    public byte[] generateOrdonnancePdf(Ordonnance ordonnance) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 42, 42, 42, 42);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, PRIMARY_GREEN);
            Font subtitleFont = FontFactory.getFont(FontFactory.HELVETICA, 10, MUTED_TEXT);
            Font sectionTitle = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, DARK_TEXT);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10.5f, DARK_TEXT);
            Font boldBody = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10.5f, DARK_TEXT);

            // Header Cabinet & Praticien
            PdfPTable header = new PdfPTable(2);
            header.setWidthPercentage(100);
            header.setWidths(new float[]{60f, 40f});

            PdfPCell left = new PdfPCell();
            left.setBorder(Rectangle.NO_BORDER);
            left.addElement(new Paragraph(ordonnance.getCabinet().getNom(), titleFont));
            left.addElement(new Paragraph(ordonnance.getCabinet().getAdresse() + " — " + ordonnance.getCabinet().getCommune(), subtitleFont));
            left.addElement(new Paragraph("Tél : " + ordonnance.getCabinet().getTelephone() + " | " + ordonnance.getCabinet().getEmail(), subtitleFont));

            PdfPCell right = new PdfPCell();
            right.setBorder(Rectangle.NO_BORDER);
            right.setHorizontalAlignment(Element.ALIGN_RIGHT);
            Paragraph pName = new Paragraph(ordonnance.getPraticien().getNomComplet(), sectionTitle);
            pName.setAlignment(Element.ALIGN_RIGHT);
            right.addElement(pName);
            Paragraph pSpec = new Paragraph(ordonnance.getPraticien().getSpecialite(), subtitleFont);
            pSpec.setAlignment(Element.ALIGN_RIGHT);
            right.addElement(pSpec);
            if (ordonnance.getPraticien().getNumeroOrdre() != null) {
                Paragraph pOrd = new Paragraph("N° Ordre : " + ordonnance.getPraticien().getNumeroOrdre(), subtitleFont);
                pOrd.setAlignment(Element.ALIGN_RIGHT);
                right.addElement(pOrd);
            }
            header.addCell(left);
            header.addCell(right);
            doc.add(header);

            doc.add(new Paragraph(" "));

            // Bandeau Ordonnance
            PdfPTable banner = new PdfPTable(2);
            banner.setWidthPercentage(100);
            PdfPCell bLeft = new PdfPCell(new Phrase("ORDONNANCE MÉDICALE N° " + ordonnance.getNumeroOrdonnance(), FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, PRIMARY_GREEN)));
            bLeft.setBackgroundColor(LIGHT_GREEN);
            bLeft.setBorderColor(PRIMARY_GREEN);
            bLeft.setPadding(8);

            PdfPCell bRight = new PdfPCell(new Phrase("Date : " + ordonnance.getDateOrdonnance().format(DATE_FMT), boldBody));
            bRight.setBackgroundColor(LIGHT_GREEN);
            bRight.setBorderColor(PRIMARY_GREEN);
            bRight.setHorizontalAlignment(Element.ALIGN_RIGHT);
            bRight.setPadding(8);
            banner.addCell(bLeft);
            banner.addCell(bRight);
            doc.add(banner);

            doc.add(new Paragraph(" "));

            // Patient Info
            var patient = ordonnance.getDossierMedical().getPatient();
            Paragraph patientLine = new Paragraph("Patient : " + patient.getNomComplet() + "  |  Tél : " + patient.getTelephone(), boldBody);
            doc.add(patientLine);
            if (patient.getDateNaissance() != null) {
                doc.add(new Paragraph("Date de naissance : " + patient.getDateNaissance().format(DATE_FMT), subtitleFont));
            }

            doc.add(new Paragraph(" "));

            // Lignes de prescription
            PdfPTable rxTable = new PdfPTable(4);
            rxTable.setWidthPercentage(100);
            rxTable.setWidths(new float[]{34f, 26f, 16f, 24f});
            addTableHeader(rxTable, "Médicament", "Posologie", "Durée", "Instructions");

            for (LigneOrdonnance l : ordonnance.getLignes()) {
                addCell(rxTable, l.getOrdre() + ". " + l.getMedicament(), boldBody);
                addCell(rxTable, l.getPosologie(), bodyFont);
                addCell(rxTable, l.getDuree(), bodyFont);
                addCell(rxTable, l.getInstructions() != null ? l.getInstructions() : "—", bodyFont);
            }
            doc.add(rxTable);

            if (ordonnance.getInstructionsGenerales() != null && !ordonnance.getInstructionsGenerales().isBlank()) {
                doc.add(new Paragraph(" "));
                doc.add(new Paragraph("Recommandations générales :", sectionTitle));
                doc.add(new Paragraph(ordonnance.getInstructionsGenerales(), bodyFont));
            }

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph(" "));

            // Signature block — never show signed unless explicitly validated
            Paragraph sigBlock = new Paragraph();
            sigBlock.setAlignment(Element.ALIGN_RIGHT);
            if (ordonnance.isSignee()) {
                sigBlock.add(new Chunk("Signée électroniquement par " + ordonnance.getPraticien().getNomComplet() + "\n", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10.5f, PRIMARY_GREEN)));
                if (ordonnance.getDateSignature() != null) {
                    sigBlock.add(new Chunk("Validée le " + DT_FMT.format(ordonnance.getDateSignature()), subtitleFont));
                }
            } else {
                sigBlock.add(new Chunk("DOCUMENT NON SIGNÉ — BROUILLON À VALIDER PAR LE PRATICIEN", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(217, 75, 88))));
            }
            doc.add(sigBlock);

            doc.close();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new BusinessException("PDF_GENERATION_ERROR", "Impossible de générer le PDF de l'ordonnance.");
        }
    }

    public byte[] generateReceiptPdf(Paiement paiement) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A5, 30, 30, 30, 30);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 15, PRIMARY_GREEN);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, DARK_TEXT);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10, DARK_TEXT);
            Font mutedFont = FontFactory.getFont(FontFactory.HELVETICA, 9, MUTED_TEXT);

            var cabinet = paiement.getCabinet();
            var facture = paiement.getFacture();
            NumberFormat nf = NumberFormat.getInstance(Locale.FRANCE);

            doc.add(new Paragraph(cabinet.getNom(), titleFont));
            doc.add(new Paragraph(cabinet.getAdresse() + " — " + cabinet.getCommune() + " | " + cabinet.getTelephone(), mutedFont));
            doc.add(new Paragraph(" "));

            Paragraph recuTitle = new Paragraph("REÇU DE PAIEMENT N° REC-" + paiement.getId(), boldFont);
            doc.add(recuTitle);
            doc.add(new Paragraph("Date : " + DT_FMT.format(paiement.getDatePaiement()), bodyFont));
            doc.add(new Paragraph("Facture : " + facture.getNumeroFacture(), bodyFont));
            doc.add(new Paragraph("Patient : " + facture.getPatient().getNomComplet() + " (" + facture.getPatient().getTelephone() + ")", bodyFont));
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            addCell(table, "Montant encaissé", boldFont);
            addCell(table, nf.format(paiement.getMontantFcfa()) + " FCFA", boldFont);
            addCell(table, "Mode de paiement", bodyFont);
            addCell(table, paiement.getModePaiement().name().replace('_', ' '), bodyFont);
            addCell(table, "Total facture", bodyFont);
            addCell(table, nf.format(facture.getMontantTotalFcfa()) + " FCFA", bodyFont);
            addCell(table, "Cumul payé", bodyFont);
            addCell(table, nf.format(facture.getMontantPayeFcfa()) + " FCFA", bodyFont);
            long reste = Math.max(0L, facture.getMontantTotalFcfa() - facture.getMontantPayeFcfa());
            addCell(table, "Reste à payer", bodyFont);
            addCell(table, nf.format(reste) + " FCFA", boldFont);
            doc.add(table);

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Enregistré par : " + paiement.getEnregistreParNom(), mutedFont));
            doc.add(new Paragraph("Merci pour votre confiance — MonCabinet", mutedFont));

            doc.close();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new BusinessException("PDF_GENERATION_ERROR", "Impossible de générer le reçu PDF.");
        }
    }

    private void addTableHeader(PdfPTable table, String... headers) {
        Font hFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, Color.WHITE);
        for (String h : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(h, hFont));
            cell.setBackgroundColor(PRIMARY_GREEN);
            cell.setPadding(7);
            cell.setBorderColor(PRIMARY_GREEN);
            table.addCell(cell);
        }
    }

    private void addCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setPadding(6);
        cell.setBorderColor(BORDER_COLOR);
        table.addCell(cell);
    }
}
