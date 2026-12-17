import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import defaultStampSrc from "../assets/approved-stamp.png";

const DEFAULT_LOGO_SRC = "/dg-logo.png";

const cleanAmount = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num) || Math.abs(num) < 0.005) return 0;
  return Math.abs(num);
};

const formatCurrency = (val) =>
  cleanAmount(val).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDateTime = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso || "-";
  return d
    .toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
    .replace(",", "");
};

const formatDateOnly = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso || "-";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/**
 * Loads an image from a URL, /public path, or static asset import into a PNG data URL
 * plus natural dimensions so jsPDF draws it without stretching or distortion.
 */
export async function loadImageAsset(src) {
  if (!src) return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const naturalWidth = img.naturalWidth || img.width || 1;
        const naturalHeight = img.naturalHeight || img.height || 1;
        const canvas = document.createElement("canvas");
        canvas.width = naturalWidth;
        canvas.height = naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, naturalWidth, naturalHeight);
        resolve({
          dataUrl: canvas.toDataURL("image/png"),
          width: naturalWidth,
          height: naturalHeight,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Backward-compatible helper returning only the PNG data URL string.
 */
export async function loadImageAsDataUrl(src) {
  const asset = await loadImageAsset(src);
  return asset?.dataUrl || "";
}

/**
 * Fits an image proportionally inside a bounding box while preserving aspect ratio.
 */
function fitImageRect(asset, maxW, maxH, { fillWidth = false } = {}) {
  if (!asset?.dataUrl) return null;
  const ratio = (asset.width || 1) / (asset.height || 1);

  if (fillWidth) {
    const w = maxW;
    const h = Math.min(maxH, w / ratio);
    const finalW = h === maxH ? Math.min(maxW, h * ratio) : w;
    return { w: finalW, h };
  }

  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }
  return { w, h };
}

/**
 * Generates a structured Mexus Account Statement PDF with:
 * - Light header band suited for dark navy blue logos
 * - Full-width proportional logo rendering (/dg-logo.png)
 * - Absolute currency values
 * - Bottom approval seal image (../assets/approved-stamp.png)
 */
export async function generateBankStatementPdf({
  profile,
  transactions = [],
  startDate,
  endDate,
  openingBalance = 0,
  accountType = "Savings Account",
  currencySymbol = "$",
  logoAsset = null,
  stampAsset = null,
}) {
  const resolvedLogoAsset =
    logoAsset || (await loadImageAsset(DEFAULT_LOGO_SRC));
  const resolvedStampAsset =
    stampAsset || (await loadImageAsset(defaultStampSrc));

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 32;
  const contentWidth = pageWidth - marginX * 2;

  const sorted = [...transactions].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );

  const safeOpening = cleanAmount(openingBalance);
  let runningBalance = safeOpening;
  let totalDebit = 0;
  let totalCredit = 0;
  let debitCount = 0;
  let creditCount = 0;

  const rows = sorted.map((tx) => {
    const isDebit =
      tx.direction === "debit" ||
      tx.type === "debit" ||
      tx.type === "transfer_out" ||
      tx.sender_id === profile?.id;

    const amt = cleanAmount(tx.amount);

    if (isDebit) {
      totalDebit += amt;
      debitCount += 1;
      runningBalance = cleanAmount(runningBalance - amt);
    } else {
      totalCredit += amt;
      creditCount += 1;
      runningBalance = cleanAmount(runningBalance + amt);
    }

    const balanceAfter =
      tx.balance_after !== undefined && tx.balance_after !== null
        ? cleanAmount(tx.balance_after)
        : runningBalance;

    return [
      formatDateTime(tx.created_at),
      formatDateOnly(tx.value_date || tx.created_at),
      tx.description || tx.note || "Account Transaction",
      isDebit ? formatCurrency(amt) : "",
      !isDebit ? formatCurrency(amt) : "",
      formatCurrency(balanceAfter),
      tx.channel || "Mobile",
      tx.reference || tx.id?.slice(0, 16) || "-",
    ];
  });

  const closingBalance =
    rows.length > 0
      ? cleanAmount(safeOpening + totalCredit - totalDebit)
      : safeOpening;

  // --- Brand Header (Light tint so dark navy logo stands out clearly) ---
  const headerHeight = 68;
  doc.setFillColor(241, 245, 252);
  doc.rect(0, 0, pageWidth, headerHeight, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.line(0, headerHeight, pageWidth, headerHeight);

  const metaColWidth = 175;
  const logoMaxWidth = contentWidth - metaColWidth - 16;
  const logoMaxHeight = 44;

  const logoRect = fitImageRect(resolvedLogoAsset, logoMaxWidth, logoMaxHeight, {
    fillWidth: true,
  });

  if (logoRect) {
    try {
      const logoY = (headerHeight - logoRect.h) / 2;
      doc.addImage(
        resolvedLogoAsset.dataUrl,
        "PNG",
        marginX,
        logoY,
        logoRect.w,
        logoRect.h
      );
    } catch {
      // Fallback if image fails to draw
    }
  } else {
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("MEXUS BANK", marginX, 34);
  }

  // Right-side statement metadata in dark navy
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("ACCOUNT STATEMENT", pageWidth - marginX, 24, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Generated: ${formatDateTime(new Date().toISOString())}`,
    pageWidth - marginX,
    38,
    { align: "right" }
  );
  doc.text(
    `Period: ${formatDateOnly(startDate)} - ${formatDateOnly(endDate)}`,
    pageWidth - marginX,
    52,
    { align: "right" }
  );

  // --- Account Details Block ---
  let y = headerHeight + 18;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Account Name", marginX, y);
  doc.text("Account Number", pageWidth / 2, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    (profile?.full_name || "Account Holder").toUpperCase(),
    marginX,
    y + 14
  );
  doc.text(String(profile?.account_number || "-"), pageWidth / 2, y + 14);

  y += 32;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Account Type", marginX, y);
  doc.text("Address", pageWidth / 2, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(accountType, marginX, y + 14);
  const addressLines = doc.splitTextToSize(
    profile?.address || "N/A",
    pageWidth / 2 - marginX
  );
  doc.text(addressLines, pageWidth / 2, y + 14);

  y += Math.max(28, addressLines.length * 12 + 16);

  // --- 2x3 Summary Box ---
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: "grid",
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      lineColor: [215, 222, 234],
      lineWidth: 0.6,
      textColor: [15, 23, 42],
    },
    head: [["Opening Balance", "Total Debit", "Debit Count"]],
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [71, 85, 105],
      fontStyle: "bold",
    },
    body: [
      [
        `${currencySymbol}${formatCurrency(safeOpening)}`,
        `${currencySymbol}${formatCurrency(totalDebit)}`,
        String(debitCount),
      ],
      [
        {
          content: "Closing Balance",
          styles: {
            fillColor: [241, 245, 249],
            textColor: [71, 85, 105],
            fontStyle: "bold",
          },
        },
        {
          content: "Total Credit",
          styles: {
            fillColor: [241, 245, 249],
            textColor: [71, 85, 105],
            fontStyle: "bold",
          },
        },
        {
          content: "Credit Count",
          styles: {
            fillColor: [241, 245, 249],
            textColor: [71, 85, 105],
            fontStyle: "bold",
          },
        },
      ],
      [
        `${currencySymbol}${formatCurrency(closingBalance)}`,
        `${currencySymbol}${formatCurrency(totalCredit)}`,
        String(creditCount),
      ],
    ],
  });

  // --- Transactions Table ---
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 14,
    margin: { left: marginX, right: marginX, bottom: 115 },
    theme: "striped",
    styles: {
      fontSize: 6.8,
      cellPadding: 4,
      overflow: "linebreak",
      valign: "top",
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 66 },
      1: { cellWidth: 48 },
      2: { cellWidth: 132 },
      3: { cellWidth: 50, halign: "right" },
      4: { cellWidth: 50, halign: "right" },
      5: { cellWidth: 56, halign: "right" },
      6: { cellWidth: 38, halign: "center" },
      7: { cellWidth: 91 },
    },
    head: [
      [
        "Trans. Time",
        "Value Date",
        "Description",
        `Debit (${currencySymbol})`,
        `Credit (${currencySymbol})`,
        `Balance After (${currencySymbol})`,
        "Channel",
        "Transaction Reference",
      ],
    ],
    body: rows.length
      ? rows
      : [
          [
            "-",
            "-",
            "No transactions found for this period.",
            "-",
            "-",
            formatCurrency(safeOpening),
            "-",
            "-",
          ],
        ],
    didDrawPage: (data) => {
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.line(
        marginX,
        pageHeight - 32,
        pageWidth - marginX,
        pageHeight - 32
      );
      doc.text(
        "Mexus Digital Banking • System-generated Account Statement",
        marginX,
        pageHeight - 20
      );
      doc.text(
        `Page ${data.pageNumber}`,
        pageWidth - marginX,
        pageHeight - 20,
        { align: "right" }
      );
    },
  });

  // --- Bottom Approval Seal ---
  const stampRect = fitImageRect(resolvedStampAsset, 84, 84);
  const sealBoxHeight = stampRect ? Math.max(68, stampRect.h) : 68;
  let sealY = doc.lastAutoTable.finalY + 18;

  if (sealY + sealBoxHeight > pageHeight - 44) {
    doc.addPage();
    sealY = 48;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Statement Verification", marginX, sealY + 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Electronically verified and approved for account reporting.",
    marginX,
    sealY + 32
  );

  if (stampRect) {
    try {
      doc.addImage(
        resolvedStampAsset.dataUrl,
        "PNG",
        pageWidth - marginX - stampRect.w,
        sealY,
        stampRect.w,
        stampRect.h
      );
    } catch {
      // Ignore if stamp image fails to draw
    }
  }

  const fileName = `Mexus_Statement_${
    profile?.account_number || "account"
  }_${formatDateOnly(startDate).replace(/\s+/g, "_")}.pdf`;

  return {
    fileName,
    download: () => doc.save(fileName),
    getBase64: () => doc.output("datauristring").split(",")[1],
  };
}
