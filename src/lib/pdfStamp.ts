import { jsPDF } from 'jspdf';
import type { CurrencyCode, MeetingRecord, ReceiptRecord } from '../types';
import { getCurrencyConfig } from './currencies';

export function formatPdfMoney(amountUsd: number, currencyCode: CurrencyCode, decimals = 2): string {
  const cfg = getCurrencyConfig(currencyCode);
  const converted = amountUsd * cfg.rateFromUsd;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.round(converted * Math.pow(10, decimals)) / Math.pow(10, decimals));

  const pdfSymbolMap: Record<CurrencyCode, string> = {
    USD: '$',
    GBP: 'GBP ',
    EUR: 'EUR ',
    NGN: 'NGN ',
    KES: 'KES ',
    GHS: 'GHS ',
    ZAR: 'ZAR ',
    AED: 'AED ',
  };
  return `${pdfSymbolMap[currencyCode] ?? `${cfg.code} `}${formatted}`;
}

export function drawCompanyStampOnPdf(
  doc: jsPDF,
  companyName: string,
  centerX: number,
  centerY: number,
  dateLabel?: string
): void {
  const cleanCompany = (companyName || 'NEOVOX BUSINESS').trim().toUpperCase().slice(0, 26);
  const stampDate = dateLabel || new Date().toLocaleDateString('en-US');

  // Outer corporate ink ring
  doc.setDrawColor(14, 116, 144);
  doc.setLineWidth(1.1);
  doc.circle(centerX, centerY, 21, 'S');

  // Inner concentric ring
  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.5);
  doc.circle(centerX, centerY, 17.5, 'S');

  // Center core circle
  doc.setDrawColor(14, 116, 144);
  doc.setLineWidth(0.4);
  doc.circle(centerX, centerY, 11.5, 'S');

  // Company name centered cleanly inside upper stamp zone
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  const companyLines = doc.splitTextToSize(cleanCompany, 28);
  doc.text(companyLines.slice(0, 2), centerX, centerY - 5, { align: 'center' });

  // Verified seal banner
  doc.setTextColor(14, 116, 144);
  doc.setFontSize(6.8);
  doc.text('OFFICIAL STAMP', centerX, centerY + 1.5, { align: 'center' });

  doc.setDrawColor(14, 116, 144);
  doc.setLineWidth(0.3);
  doc.line(centerX - 10, centerY + 3.2, centerX + 10, centerY + 3.2);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.4);
  doc.text(stampDate.slice(0, 14), centerX, centerY + 7, { align: 'center' });

  doc.setTextColor(30, 58, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.2);
  doc.text('VERIFIED', centerX, centerY + 14.5, { align: 'center' });
}

export function downloadDebtOrSaleReceiptPdf(
  receipt: ReceiptRecord,
  currency: CurrencyCode
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const isOwing = receipt.amountOwingUsd > 0 || receipt.receiptType === 'debt';
  const formattedDate = new Date(receipt.dateIso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Top Header Band
  doc.setFillColor(2, 6, 23);
  doc.rect(0, 0, 210, 42, 'F');
  doc.setTextColor(232, 232, 237);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(receipt.companyName.toUpperCase(), 16, 18);

  doc.setTextColor(0, 229, 255);
  doc.setFontSize(10);
  doc.text(isOwing ? 'CUSTOMER OWING / DEBT RECEIPT' : 'OFFICIAL TRANSACTION RECEIPT', 16, 26);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Receipt No: ${receipt.receiptNumber}   •   Date: ${formattedDate}`, 16, 34);

  // Meta Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(16, 52, 178, 34, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('CUSTOMER DETAILS', 22, 61);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Customer Name: ${receipt.customerName}`, 22, 69);
  doc.text(`Phone: ${receipt.customerPhone || 'Not provided'}`, 22, 76);
  doc.text(`Payment Status: ${isOwing ? 'Balance Owing' : `Paid (${receipt.paymentMethod})`}`, 115, 69);
  doc.text(`Issue Date: ${new Date(receipt.dateIso).toLocaleDateString('en-US')}`, 115, 76);

  // Items Table Header
  doc.setFillColor(15, 23, 42);
  doc.rect(16, 95, 178, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('ITEMS BOUGHT / DESCRIPTION', 22, 101.5);
  doc.text('TOTAL', 168, 101.5);

  // Items Body
  const itemLines = doc.splitTextToSize(receipt.itemsSummary || 'General Business Purchase', 128);
  const rowHeight = Math.max(24, itemLines.length * 6 + 12);
  doc.setDrawColor(203, 213, 225);
  doc.rect(16, 105, 178, rowHeight, 'S');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(itemLines, 22, 114);
  doc.setFont('helvetica', 'bold');
  doc.text(formatPdfMoney(receipt.totalUsd, currency), 168, 114);

  // Financial Summary Box
  let summaryY = 105 + rowHeight + 12;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(102, summaryY, 92, 40, 2, 2, 'FD');

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Total Invoice Amount:', 108, summaryY + 11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(formatPdfMoney(receipt.totalUsd, currency), 188, summaryY + 11, { align: 'right' });

  const paidSoFar = Math.max(0, receipt.totalUsd - receipt.amountOwingUsd);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text('Amount Paid:', 108, summaryY + 20);
  doc.setTextColor(21, 128, 61);
  doc.text(formatPdfMoney(paidSoFar, currency), 188, summaryY + 20, { align: 'right' });

  doc.setDrawColor(203, 213, 225);
  doc.line(108, summaryY + 25, 188, summaryY + 25);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(isOwing ? 185 : 21, isOwing ? 28 : 128, isOwing ? 28 : 61);
  doc.text('Amount Owing:', 108, summaryY + 34);
  doc.text(formatPdfMoney(receipt.amountOwingUsd, currency), 188, summaryY + 34, { align: 'right' });

  // Automatic Round Company Stamp on every Receipt PDF
  drawCompanyStampOnPdf(
    doc,
    receipt.companyName,
    46,
    summaryY + 20,
    new Date(receipt.dateIso).toLocaleDateString('en-US')
  );

  // Footer
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Issued electronically by ${receipt.companyName} via Neovox Business • Verified Official Document`,
    16,
    280
  );

  const safeCust = receipt.customerName.replace(/[^a-z0-9]/gi, '-').toLowerCase();
  doc.save(`${receipt.receiptNumber.toLowerCase()}-${safeCust}.pdf`);
}

export function downloadMeetingMinutesPdf(meeting: MeetingRecord, companyName: string): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const dateStr = new Date(meeting.createdAtIso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  doc.setFillColor(2, 6, 23);
  doc.rect(0, 0, 210, 38, 'F');
  doc.setTextColor(232, 232, 237);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(companyName.toUpperCase(), 16, 16);
  doc.setTextColor(0, 229, 255);
  doc.setFontSize(10);
  doc.text(`MEETING AGENDA, SUMMARY & NEXT ACTIONS  •  ${dateStr}`, 16, 26);

  let y = 50;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const titleLines = doc.splitTextToSize(meeting.title, 135);
  doc.text(titleLines, 16, y);
  y += titleLines.length * 6 + 6;

  // Agenda
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(14, 116, 144);
  doc.text('1. MEETING AGENDA', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  for (const [idx, item] of (meeting.agenda || []).entries()) {
    const lines = doc.splitTextToSize(`${idx + 1}. ${item}`, 130);
    doc.text(lines, 18, y);
    y += lines.length * 5 + 2;
  }

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(14, 116, 144);
  doc.text('2. EXECUTIVE SUMMARY', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  const summaryLines = doc.splitTextToSize(meeting.summary || '', 176);
  doc.text(summaryLines, 16, y);
  y += summaryLines.length * 5 + 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(14, 116, 144);
  doc.text('3. NEXT ACTIONS', 16, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  for (const action of meeting.nextActions || []) {
    if (y > 245) {
      doc.addPage();
      y = 20;
    }
    const line = `• ${action.task}  [Owner: ${action.owner} | Due: ${action.deadline}]`;
    const wrapped = doc.splitTextToSize(line, 174);
    doc.text(wrapped, 18, y);
    y += wrapped.length * 5 + 2;
  }

  // Automatic Company Stamp on Meeting Minutes PDF
  drawCompanyStampOnPdf(doc, companyName, 174, 62, dateStr);

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8.5);
  doc.text(`Stamped Official Meeting Record • ${companyName}`, 16, 282);

  const safeTitle = meeting.title.replace(/[^a-z0-9]/gi, '-').toLowerCase().slice(0, 40);
  doc.save(`meeting-${safeTitle || 'notes'}.pdf`);
}
