import { jsPDF } from 'jspdf';
import { InspectionRecord, IntegrityIssue } from '../types';
import { renderAnnotatedImageDataUrl } from './visionEngine';

function fmtDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })} ${d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export async function generateInspectionPDF(
  record: InspectionRecord,
  issues: IntegrityIssue[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Top Header Band
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(10, 102, 214); // brand blue
  doc.rect(0, 28, pageW, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('FACTORY QUALITY INSPECTOR', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    'AI-Powered Quality Inspection Certificate  •  Team NexaTech',
    margin,
    18.5
  );
  doc.text(`Report No: ${record.reportNumber}`, pageW - margin, 12, {
    align: 'right',
  });
  doc.text(`Generated: ${fmtDate(new Date().toISOString())}`, pageW - margin, 18.5, {
    align: 'right',
  });

  // Disposition Badge
  const disp = (record.finalDisposition ?? record.recommendedDisposition).toUpperCase();
  const dispColors: Record<string, [number, number, number]> = {
    APPROVED: [5, 150, 105],
    REWORK: [217, 119, 6],
    REJECTED: [220, 38, 38],
    HOLD: [71, 85, 105],
  };
  const dc = dispColors[disp] ?? [71, 85, 105];
  doc.setFillColor(dc[0], dc[1], dc[2]);
  doc.roundedRect(pageW - margin - 34, 21, 34, 5.5, 1.2, 1.2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(disp, pageW - margin - 17, 24.8, { align: 'center' });

  y = 36;

  // Metadata Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentW, 28, 1.8, 1.8, 'FD');

  const metaItems: [string, string][] = [
    ['Product ID / Serial', record.productId || 'NOT PROVIDED'],
    ['Batch Number', record.batchNumber || 'NOT PROVIDED'],
    ['Product Category', record.categoryName],
    ['Inspection Type', record.inspectionType],
    ['Shift', record.shift],
    ['Inspector', `${record.inspectorName} (${record.inspectorCode})`],
  ];

  doc.setFontSize(7.2);
  metaItems.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = margin + 4 + col * (contentW / 3);
    const rowY = y + 7 + row * 12;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), x, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    const clipped = doc.splitTextToSize(value, contentW / 3 - 8)[0];
    doc.text(clipped, x, rowY + 4.8);
    doc.setFontSize(7.2);
  });

  y += 35;

  // Summary Strip
  const allDefects = record.images.flatMap((i) => i.defects);
  const activeDefects = allDefects.filter((d) => d.verification !== 'false_positive');
  const passCount = record.checklist.filter((c) => c.humanStatus === 'pass').length;
  const failCount = record.checklist.filter((c) => c.humanStatus === 'fail').length;
  const contraCount = issues.filter((i) => i.kind === 'contradiction').length;

  const stats: [string, string][] = [
    ['Images Captured', String(record.images.length)],
    ['Active Defects', String(activeDefects.length)],
    ['Checklist Pass/Fail', `${passCount} Pass / ${failCount} Fail`],
    ['Integrity Flags', contraCount > 0 ? `${contraCount} Contradiction` : 'Clean'],
  ];

  const boxW = (contentW - 9) / 4;
  stats.forEach(([lbl, val], idx) => {
    const bx = margin + idx * (boxW + 3);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(bx, y, boxW, 14, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(lbl.toUpperCase(), bx + 3.5, y + 5);
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(val, bx + 3.5, y + 10.5);
  });

  y += 21;

  // Annotated Images Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Annotated Inspection Imagery', margin, y);
  y += 4;

  const renderedImages = await Promise.all(
    record.images.map(async (img) => ({
      img,
      dataUrl: await renderAnnotatedImageDataUrl(img, { maxWidth: 960 }),
    }))
  );

  const imgCols = renderedImages.length > 1 ? 2 : 1;
  const imgW = imgCols === 2 ? (contentW - 4) / 2 : Math.min(contentW, 128);
  const imgH = imgW * 0.72;

  renderedImages.forEach(({ img, dataUrl }, idx) => {
    const col = idx % imgCols;
    if (col === 0) ensureSpace(imgH + 14);
    const ix = imgCols === 2 ? margin + col * (imgW + 4) : margin;
    doc.setDrawColor(203, 213, 225);
    doc.rect(ix, y, imgW, imgH);
    try {
      doc.addImage(dataUrl, 'JPEG', ix, y, imgW, imgH);
    } catch {
      doc.setFontSize(8);
      doc.text('Image embed unavailable', ix + 4, y + 10);
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const activeCount = img.defects.filter((d) => d.verification !== 'false_positive').length;
    doc.text(
      `${img.name} • ${img.angleLabel} • Quality: ${img.quality.status} (${img.quality.sharpness}%) • ${activeCount} defect(s)`,
      ix,
      y + imgH + 4
    );

    if (col === imgCols - 1 || idx === renderedImages.length - 1) {
      y += imgH + 10;
    }
  });

  // Defects Table
  ensureSpace(26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Detected Defect Findings', margin, y);
  y += 5;

  if (allDefects.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(5, 150, 105);
    doc.text('No defects detected across captured inspection imagery.', margin, y + 2);
    y += 9;
  } else {
    // Table Header
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentW, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(51, 65, 85);
    doc.text('DEFECT', margin + 2, y + 4.3);
    doc.text('LOCATION', margin + 46, y + 4.3);
    doc.text('SEVERITY', margin + 96, y + 4.3);
    doc.text('CONF.', margin + 120, y + 4.3);
    doc.text('STATUS', margin + 142, y + 4.3);
    y += 6.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    allDefects.forEach((d) => {
      ensureSpace(8);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 6.5, margin + contentW, y + 6.5);
      doc.setTextColor(15, 23, 42);
      doc.text(doc.splitTextToSize(d.label, 42)[0], margin + 2, y + 4.4);
      doc.text(doc.splitTextToSize(d.locationZone, 48)[0], margin + 46, y + 4.4);
      doc.text(d.severity.toUpperCase(), margin + 96, y + 4.4);
      doc.text(d.source === 'ai' ? `${d.confidence.toFixed(1)}%` : 'Manual', margin + 120, y + 4.4);
      doc.text(d.verification.replace('_', ' ').toUpperCase(), margin + 142, y + 4.4);
      y += 6.8;
    });
    y += 5;
  }

  // Quality Checklist Table
  ensureSpace(26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Quality Standard Checklist', margin, y);
  y += 5;

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentW, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(51, 65, 85);
  doc.text('CRITERION', margin + 2, y + 4.3);
  doc.text('REFERENCE', margin + 74, y + 4.3);
  doc.text('AI', margin + 126, y + 4.3);
  doc.text('HUMAN', margin + 148, y + 4.3);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  record.checklist.forEach((c) => {
    ensureSpace(8);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 6.5, margin + contentW, y + 6.5);
    doc.setTextColor(15, 23, 42);
    doc.text(doc.splitTextToSize(c.criterionName, 70)[0], margin + 2, y + 4.4);
    doc.setTextColor(71, 85, 105);
    doc.text(doc.splitTextToSize(c.standardRef, 48)[0], margin + 74, y + 4.4);
    doc.setTextColor(c.aiStatus === 'fail' ? 220 : 5, c.aiStatus === 'fail' ? 38 : 150, c.aiStatus === 'fail' ? 38 : 105);
    doc.text(c.aiStatus.toUpperCase(), margin + 126, y + 4.4);
    doc.setTextColor(c.humanStatus === 'fail' ? 220 : 5, c.humanStatus === 'fail' ? 38 : 150, c.humanStatus === 'fail' ? 38 : 105);
    doc.text(`${c.humanStatus.toUpperCase()}${c.overridden ? '*' : ''}`, margin + 148, y + 4.4);
    y += 6.8;
  });

  y += 6;

  // Data Integrity Audit
  ensureSpace(22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Data Integrity & Contradiction Audit', margin, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  if (issues.length === 0) {
    doc.setTextColor(5, 150, 105);
    doc.text('PASS — All required fields complete; zero contradictions detected.', margin, y + 2);
    y += 8;
  } else {
    issues.forEach((issue) => {
      ensureSpace(10);
      doc.setTextColor(issue.severity === 'critical' ? 185 : 180, issue.severity === 'critical' ? 28 : 83, issue.severity === 'critical' ? 28 : 9);
      const line = `[${issue.kind.replace('_', ' ').toUpperCase()}] ${issue.title}: ${issue.detail}`;
      const wrapped = doc.splitTextToSize(line, contentW - 4);
      doc.text(wrapped, margin + 2, y + 2);
      y += wrapped.length * 4 + 2.5;
    });
  }

  y += 4;

  // Observations & Signatures
  ensureSpace(44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('5. Human-in-the-Loop Observations & Signatures', margin, y);
  y += 5;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  const obsLines = doc.splitTextToSize(
    record.workerObservations || 'No observations recorded.',
    contentW - 8
  );
  const obsH = Math.max(12, obsLines.length * 4.5 + 6);
  doc.roundedRect(margin, y, contentW, obsH, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(obsLines, margin + 4, y + 6);
  y += obsH + 6;

  // Two Signature Cards
  const sigW = (contentW - 6) / 2;
  const drawSigBox = (
    x: number,
    title: string,
    block: InspectionRecord['workerSignOff']
  ) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, y, sigW, 28, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(title.toUpperCase(), x + 4, y + 5.5);

    if (block) {
      if (block.signatureDataUrl) {
        try {
          doc.addImage(block.signatureDataUrl, 'PNG', x + 4, y + 7.5, 38, 10);
        } catch {
          // fallback to typed text below
        }
      } else {
        doc.setFont('times', 'italic');
        doc.setFontSize(13);
        doc.setTextColor(15, 23, 42);
        doc.text(block.typedSignature || block.signerName, x + 4, y + 14);
      }
      doc.setDrawColor(203, 213, 225);
      doc.line(x + 4, y + 18.5, x + sigW - 4, y + 18.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(51, 65, 85);
      doc.text(`${block.signerName} (${block.signerCode})`, x + 4, y + 22.2);
      doc.text(fmtDate(block.timestamp), x + 4, y + 25.8);
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.2);
      doc.setTextColor(148, 163, 184);
      doc.text('Pending signature', x + 4, y + 16);
    }
  };

  drawSigBox(margin, 'Worker Review Sign-Off (Step 8)', record.workerSignOff);
  drawSigBox(margin + sigW + 6, 'Supervisor Final Approval (Step 9)', record.supervisorSignOff);

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      'Prototype Mode — Interactive AI-Assisted Inspection Demo • Factory Quality Inspector by Team NexaTech',
      margin,
      pageH - 7
    );
    doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 7, {
      align: 'right',
    });
  }

  doc.save(`${record.reportNumber}_${record.productId || 'REPORT'}.pdf`);
}
