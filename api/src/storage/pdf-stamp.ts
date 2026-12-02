// rigor: small (leaf worker under repo-root .rigor.md)
// api/src/storage/pdf-stamp.ts
// PDF cryptographic signature detector (/Type /Sig | /ByteRange) +
// pdf-lib version banner stamper for unsigned PDFs (DM-W153, DM-W154, 15-files §5.4).
// Signed PDFs (Melento lease 9323, e-signed licence 9303/9330, e-signed NDC 9328) are NEVER rewritten.

import { INDIA_OFFSET_MS, type UuidV7, type UtcInstant } from '@tvastar/core';
import { PDFDocument, PDFName, StandardFonts, degrees, rgb } from 'pdf-lib';

export const FILE_STAMP_STATUS = {
  APPROVED: 7910,
  PENDING: 7920,
  RETURNED: 7930,
  SUPERSEDED: 7940,
  RECORDED_EVIDENCE: 7950,
} as const;

export type FileStampStatusCode =
  (typeof FILE_STAMP_STATUS)[keyof typeof FILE_STAMP_STATUS];

export const FILE_STAMP_STATUS_ALIAS: Readonly<Record<FileStampStatusCode, string>> = {
  7910: 'Approved - use this',
  7920: 'Pending upstream approval - do not use yet',
  7930: 'Returned for revision - do not use yet',
  7940: 'Superseded - do not use',
  7950: 'Recorded evidence - no approval chain',
};

export interface FileVersionStamp {
  file_id: UuidV7;
  version_no: number;
  uploaded_by_name: string;
  uploaded_by_email: string | null;
  uploaded_at_utc: UtcInstant;
  stamp_status_code: FileStampStatusCode;
  stamp_status_alias: string;
  approved_by_name: string | null;
  approved_at_utc: UtcInstant | null;
  not_approved_reason: string | null;
  replaced_by_version_no: number | null;
  replaced_by_file_id: UuidV7 | null;
  action_line: string;
}

export interface BuildFileStampInput {
  fileId: UuidV7;
  versionNo: number;
  uploadedByName: string;
  uploadedByEmail?: string | null;
  uploadedAtUtc: UtcInstant;
  stampStatusCode: FileStampStatusCode;
  approvedByName?: string | null;
  approvedAtUtc?: UtcInstant | null;
  notApprovedReason?: string | null;
  replacedByVersionNo?: number | null;
  replacedByFileId?: UuidV7 | null;
  replacedAtUtc?: UtcInstant | null;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

/** Format a UTC ISO instant as deterministic IST "DD MMM YYYY" (no host-TZ dependence, E4). */
export function formatIstDateLabel(utcIso: string): string {
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return utcIso;
  const shifted = new Date(d.getTime() + INDIA_OFFSET_MS);
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const mon = MONTH_NAMES[shifted.getUTCMonth()] ?? 'Jan';
  const yyyy = shifted.getUTCFullYear();
  return `${dd} ${mon} ${yyyy}`;
}

/** Format a UTC ISO instant as deterministic IST "DD MMM YYYY HH:MM IST". */
export function formatIstDateTimeLabel(utcIso: string): string {
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return utcIso;
  const shifted = new Date(d.getTime() + INDIA_OFFSET_MS);
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const mon = MONTH_NAMES[shifted.getUTCMonth()] ?? 'Jan';
  const yyyy = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${dd} ${mon} ${yyyy} ${hh}:${mm} IST`;
}

/** Format a UTC ISO instant as deterministic IST "DD MMM YYYY HH:MM:SS IST" (DM-W465). */
export function formatIstDateTimeSecondsLabel(utcIso: string): string {
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return utcIso;
  const shifted = new Date(d.getTime() + INDIA_OFFSET_MS);
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const mon = MONTH_NAMES[shifted.getUTCMonth()] ?? 'Jan';
  const yyyy = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${dd} ${mon} ${yyyy} ${hh}:${mm}:${ss} IST`;
}

/** Puts login email FIRST so long display names never truncate the uploader's email (M6). */
export function formatUploaderIdentity(name: string, email?: string | null): string {
  const cleanName = toAsciiSafe(name.trim()) || 'Tvastar User';
  const cleanEmail = toAsciiSafe(email?.trim() ?? '');
  if (!cleanEmail) return cleanName;
  if (cleanEmail.toLowerCase() === cleanName.toLowerCase()) return cleanEmail;
  return `${cleanEmail} (${cleanName})`;
}

/** Build a FileVersionStamp with exact DM-W153 action_line text + DM-W465 uploader identity (place 79). */
export function buildFileVersionStamp(input: BuildFileStampInput): FileVersionStamp {
  const statusCode = input.stampStatusCode;
  const alias = FILE_STAMP_STATUS_ALIAS[statusCode];
  const approvedBy = input.approvedByName ?? null;
  const approvedAt = input.approvedAtUtc ?? null;
  const notApprovedReason = input.notApprovedReason ?? null;
  const replacedByVer = input.replacedByVersionNo ?? null;
  const replacedByFile = input.replacedByFileId ?? null;
  const uploaderEmail = input.uploadedByEmail ?? null;
  const uploaderFull = formatUploaderIdentity(input.uploadedByName, uploaderEmail);

  let actionLine: string;
  switch (statusCode) {
    case FILE_STAMP_STATUS.SUPERSEDED: {
      const dateStr = formatIstDateLabel(input.replacedAtUtc ?? input.uploadedAtUtc);
      actionLine = `Do not use, replaced by version ${replacedByVer ?? input.versionNo + 1} (${dateStr})`;
      break;
    }
    case FILE_STAMP_STATUS.RETURNED: {
      const reason = notApprovedReason?.trim() || 'revision requested';
      actionLine = `Do not use yet, returned for revision: ${reason}`;
      break;
    }
    case FILE_STAMP_STATUS.PENDING: {
      const waiting = notApprovedReason?.trim() || 'upstream approval';
      actionLine = `Do not use yet, waiting on ${waiting}`;
      break;
    }
    case FILE_STAMP_STATUS.APPROVED: {
      const dateStr = formatIstDateLabel(approvedAt ?? input.uploadedAtUtc);
      const approver = approvedBy?.trim() || 'Approver';
      actionLine = `Use this (v${input.versionNo}, approved by ${approver} on ${dateStr})`;
      break;
    }
    case FILE_STAMP_STATUS.RECORDED_EVIDENCE: {
      const dateStr = formatIstDateTimeSecondsLabel(input.uploadedAtUtc);
      actionLine = `Recorded evidence (v${input.versionNo}, uploaded by ${uploaderFull} on ${dateStr})`;
      break;
    }
  }

  return {
    file_id: input.fileId,
    version_no: input.versionNo,
    uploaded_by_name: input.uploadedByName,
    uploaded_by_email: uploaderEmail,
    uploaded_at_utc: input.uploadedAtUtc,
    stamp_status_code: statusCode,
    stamp_status_alias: alias,
    approved_by_name: approvedBy,
    approved_at_utc: approvedAt,
    not_approved_reason: notApprovedReason,
    replaced_by_version_no: replacedByVer,
    replaced_by_file_id: replacedByFile,
    action_line: actionLine,
  };
}

/** Sanitize text to printable ASCII / WinAnsi safe string for HTTP headers and pdf-lib Helvetica. */
export function toAsciiSafe(raw: string): string {
  return raw
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u20b9/g, 'Rs.')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7e]/g, '')
    .trim();
}

export function formatStampHttpHeader(stamp: FileVersionStamp): string {
  const uploaderFull = formatUploaderIdentity(stamp.uploaded_by_name, stamp.uploaded_by_email);
  const parts = [
    `v${stamp.version_no}`,
    `status=${stamp.stamp_status_code}`,
    `received=${formatIstDateTimeSecondsLabel(stamp.uploaded_at_utc)}`,
    `uploaded_by=${uploaderFull}`,
    `action=${stamp.action_line}`,
  ];
  return toAsciiSafe(parts.join(' | ')).slice(0, 512);
}

// ---------------------------------------------------------------------------
// Cryptographic signature detection (PKCS#7 / PAdES signature dictionary, §5.4, M3)
// ---------------------------------------------------------------------------

const PDF_SIG_DICT_RE = /\/(?:Type\s*\/Sig|FT\s*\/Sig|SubFilter\s*\/(?:adbe\.pkcs7|ETSI\.CAdES))(?=[\s/<>[\]()\x00.]|$)/;
const PDF_BYTERANGE_ARRAY_RE = /\/ByteRange\s*\[\s*\d+\s+\d+\s+\d+\s+\d+/;
const PDF_CONTENTS_HEX_RE = /\/Contents\s*<[0-9A-Fa-f\s]{32,}/;

/**
 * Returns true only when the PDF contains an actual cryptographic signature dictionary
 * (`/ByteRange [n n n n]` + `/Contents <hex>` + `/Type /Sig` | `/FT /Sig` | `/SubFilter`),
 * decoding `#xx` PDF name escapes so obfuscated markers are caught while stray `/ByteRange [` text
 * inside comments or body prose cannot spoof a signature (M3).
 * Signed PDFs MUST NEVER be modified in place (modifying breaks PKCS#7 / Aadhaar eSign, DM-W154).
 */
export function isPdfCryptographicallySigned(bytes: Buffer): boolean {
  const checkText = (s: string): boolean =>
    PDF_BYTERANGE_ARRAY_RE.test(s) && PDF_SIG_DICT_RE.test(s) && PDF_CONTENTS_HEX_RE.test(s);

  const latin1 = bytes.toString('latin1');
  if (checkText(latin1)) {
    return true;
  }
  if (latin1.includes('#')) {
    const decoded = latin1.replace(/#([0-9a-f]{2})/gi, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
    return checkText(decoded);
  }
  return false;
}

export interface PdfStampResult {
  readonly bytes: Buffer;
  readonly signed: boolean;
  readonly stamped: boolean;
}

function bannerColorsForStatus(statusCode: FileStampStatusCode): {
  bg: ReturnType<typeof rgb>;
  border: ReturnType<typeof rgb>;
  text: ReturnType<typeof rgb>;
} {
  if (statusCode === FILE_STAMP_STATUS.APPROVED) {
    return {
      bg: rgb(0.91, 0.97, 0.94),
      border: rgb(0.09, 0.52, 0.37),
      text: rgb(0.05, 0.34, 0.24),
    };
  }
  if (statusCode === FILE_STAMP_STATUS.SUPERSEDED || statusCode === FILE_STAMP_STATUS.RETURNED) {
    return {
      bg: rgb(0.99, 0.92, 0.92),
      border: rgb(0.76, 0.16, 0.16),
      text: rgb(0.55, 0.1, 0.1),
    };
  }
  if (statusCode === FILE_STAMP_STATUS.PENDING) {
    return {
      bg: rgb(1.0, 0.96, 0.88),
      border: rgb(0.84, 0.49, 0.08),
      text: rgb(0.56, 0.31, 0.03),
    };
  }
  return {
    bg: rgb(0.94, 0.95, 0.97),
    border: rgb(0.38, 0.42, 0.48),
    text: rgb(0.18, 0.21, 0.26),
  };
}

/**
 * Stamps an unsigned PDF with a top version banner carrying version, IST timestamp,
 * uploader, status, and DM-W153 action_line.
 * Cryptographically signed PDFs are returned byte-for-byte untouched (`signed: true, stamped: false`).
 */
export async function stampPdfBuffer(
  bytes: Buffer,
  stamp: FileVersionStamp,
): Promise<PdfStampResult> {
  if (isPdfCryptographicallySigned(bytes)) {
    return { bytes, signed: true, stamped: false };
  }

  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
    const colors = bannerColorsForStatus(stamp.stamp_status_code);

    const uploaderFull = formatUploaderIdentity(stamp.uploaded_by_name, stamp.uploaded_by_email);
    const receivedIst = formatIstDateTimeSecondsLabel(stamp.uploaded_at_utc);
    const line1 = toAsciiSafe(
      `TVASTAR RECEIVED: ${receivedIst} | UPLOADED BY: ${uploaderFull} | v${stamp.version_no}`,
    );
    const line2 = toAsciiSafe(
      `File: ${stamp.file_id} | ${stamp.stamp_status_alias} | ${stamp.action_line}`,
    );

    const priorSubject = doc.getSubject()?.trim();
    doc.setSubject(priorSubject ? `${priorSubject} | ${line1}` : line1);

    const pages = doc.getPages();
    const bannerHeight = 32;
    const topExtension = bannerHeight + 10;

    if (pages.length === 0) {
      const cover = doc.addPage([595, 842]);
      const { width, height } = cover.getSize();
      cover.drawRectangle({
        x: 16,
        y: height - bannerHeight - 16,
        width: width - 32,
        height: bannerHeight,
        color: colors.bg,
        borderColor: colors.border,
        borderWidth: 1,
      });
      cover.drawText(line1.slice(0, 120), {
        x: 24,
        y: height - 30,
        size: 8.5,
        font: fontBold,
        color: colors.text,
      });
      cover.drawText(line2.slice(0, 130), {
        x: 24,
        y: height - 42,
        size: 8,
        font: fontRegular,
        color: colors.text,
      });
    } else {
      for (let idx = 0; idx < pages.length; idx++) {
        const targetPage = pages[idx]!;
        const mb = targetPage.getMediaBox();
        const hasExplicitCropBox = Boolean(targetPage.node.lookup(PDFName.of('CropBox')));
        const origBox = hasExplicitCropBox ? targetPage.getCropBox() : mb;
        const rot = ((targetPage.getRotation().angle % 360) + 360) % 360;
        const pageTag = pages.length > 1 ? ` [p.${idx + 1}/${pages.length}]` : '';

        // Extend ONLY the visual TOP edge for /Rotate 0 | 90 | 180 | 270 so zero original content is covered (M2 + N3)
        if (rot === 90) {
          // 90° CW viewer rotation: visual UP is -X, visual RIGHT is +Y
          const newLeft = Math.min(mb.x, origBox.x) - topExtension;
          const mbRight = mb.x + mb.width;
          targetPage.setMediaBox(newLeft, mb.y, mbRight - newLeft, mb.height);
          if (hasExplicitCropBox) {
            const cbRight = origBox.x + origBox.width;
            targetPage.setCropBox(origBox.x - topExtension, origBox.y, cbRight - (origBox.x - topExtension), origBox.height);
          }
          const pad = Math.min(12, Math.max(6, origBox.height * 0.025));
          const barLen = Math.max(100, origBox.height - pad * 2);
          const stripX = origBox.x - topExtension + 5;
          const stripY = origBox.y + pad;
          targetPage.drawRectangle({
            x: stripX,
            y: stripY,
            width: bannerHeight,
            height: barLen,
            color: colors.bg,
            borderColor: colors.border,
            borderWidth: 0.75,
          });
          const maxChars = Math.max(40, Math.floor((barLen - 16) / 4.6));
          targetPage.drawText((line1 + pageTag).slice(0, maxChars), {
            x: origBox.x - 24,
            y: stripY + 8,
            size: 8,
            font: fontBold,
            color: colors.text,
            rotate: degrees(90),
          });
          targetPage.drawText(line2.slice(0, maxChars), {
            x: origBox.x - 12,
            y: stripY + 8,
            size: 7.5,
            font: fontRegular,
            color: colors.text,
            rotate: degrees(90),
          });
        } else if (rot === 180) {
          // 180° viewer rotation: visual UP is -Y, visual RIGHT is -X
          const newBottom = Math.min(mb.y, origBox.y) - topExtension;
          const mbTop = mb.y + mb.height;
          targetPage.setMediaBox(mb.x, newBottom, mb.width, mbTop - newBottom);
          if (hasExplicitCropBox) {
            const cbTop = origBox.y + origBox.height;
            targetPage.setCropBox(origBox.x, origBox.y - topExtension, origBox.width, cbTop - (origBox.y - topExtension));
          }
          const pad = Math.min(12, Math.max(6, origBox.width * 0.025));
          const barLen = Math.max(100, origBox.width - pad * 2);
          const stripX = origBox.x + pad;
          const stripY = origBox.y - topExtension + 5;
          targetPage.drawRectangle({
            x: stripX,
            y: stripY,
            width: barLen,
            height: bannerHeight,
            color: colors.bg,
            borderColor: colors.border,
            borderWidth: 0.75,
          });
          const maxChars = Math.max(40, Math.floor((barLen - 16) / 4.6));
          targetPage.drawText((line1 + pageTag).slice(0, maxChars), {
            x: origBox.x + origBox.width - pad - 8,
            y: origBox.y - 24,
            size: 8,
            font: fontBold,
            color: colors.text,
            rotate: degrees(180),
          });
          targetPage.drawText(line2.slice(0, maxChars), {
            x: origBox.x + origBox.width - pad - 8,
            y: origBox.y - 12,
            size: 7.5,
            font: fontRegular,
            color: colors.text,
            rotate: degrees(180),
          });
        } else if (rot === 270) {
          // 270° CW viewer rotation: visual UP is +X, visual RIGHT is -Y
          const origRight = origBox.x + origBox.width;
          const newRight = Math.max(mb.x + mb.width, origRight) + topExtension;
          targetPage.setMediaBox(mb.x, mb.y, newRight - mb.x, mb.height);
          if (hasExplicitCropBox) {
            targetPage.setCropBox(origBox.x, origBox.y, origBox.width + topExtension, origBox.height);
          }
          const pad = Math.min(12, Math.max(6, origBox.height * 0.025));
          const barLen = Math.max(100, origBox.height - pad * 2);
          const stripX = origRight + 5;
          const stripY = origBox.y + pad;
          targetPage.drawRectangle({
            x: stripX,
            y: stripY,
            width: bannerHeight,
            height: barLen,
            color: colors.bg,
            borderColor: colors.border,
            borderWidth: 0.75,
          });
          const maxChars = Math.max(40, Math.floor((barLen - 16) / 4.6));
          targetPage.drawText((line1 + pageTag).slice(0, maxChars), {
            x: origRight + 24,
            y: origBox.y + origBox.height - pad - 8,
            size: 8,
            font: fontBold,
            color: colors.text,
            rotate: degrees(270),
          });
          targetPage.drawText(line2.slice(0, maxChars), {
            x: origRight + 12,
            y: origBox.y + origBox.height - pad - 8,
            size: 7.5,
            font: fontRegular,
            color: colors.text,
            rotate: degrees(270),
          });
        } else {
          // Default 0° portrait/unrotated: visual UP is +Y, visual RIGHT is +X
          const origTop = origBox.y + origBox.height;
          const newTop = Math.max(mb.y + mb.height, origTop) + topExtension;
          targetPage.setMediaBox(mb.x, mb.y, mb.width, newTop - mb.y);
          if (hasExplicitCropBox) {
            targetPage.setCropBox(origBox.x, origBox.y, origBox.width, origBox.height + topExtension);
          }
          const padX = Math.min(12, Math.max(6, origBox.width * 0.025));
          const barW = Math.max(100, origBox.width - padX * 2);
          const barX = origBox.x + padX;
          const barY = origTop + 5;
          targetPage.drawRectangle({
            x: barX,
            y: barY,
            width: barW,
            height: bannerHeight,
            color: colors.bg,
            borderColor: colors.border,
            borderWidth: 0.75,
          });
          const maxChars = Math.max(40, Math.floor((barW - 16) / 4.6));
          targetPage.drawText((line1 + pageTag).slice(0, maxChars), {
            x: barX + 8,
            y: barY + 19,
            size: 8,
            font: fontBold,
            color: colors.text,
          });
          targetPage.drawText(line2.slice(0, maxChars), {
            x: barX + 8,
            y: barY + 7,
            size: 7.5,
            font: fontRegular,
            color: colors.text,
          });
        }
      }
    }

    const outBytes = await doc.save();
    return {
      bytes: Buffer.from(outBytes),
      signed: false,
      stamped: true,
    };
  } catch {
    // Encrypted or malformed PDF: return untouched bytes cleanly rather than throwing 500 (M2)
    return { bytes, signed: false, stamped: false };
  }
}

/**
 * Generates a standalone 1-page printable stamp cover sheet PDF for signed documents
 * whose original bytes cannot be rewritten (GET /api/v1/files/:fileId/stamp-sheet.pdf).
 */
export async function generateStampSheetPdf(
  stamp: FileVersionStamp,
  meta: { originalFilename: string; sha256: string; mime: string },
): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const colors = bannerColorsForStatus(stamp.stamp_status_code);

  page.drawRectangle({
    x: 40,
    y: 710,
    width: 515,
    height: 82,
    color: colors.bg,
    borderColor: colors.border,
    borderWidth: 1.5,
  });

  page.drawText(toAsciiSafe(`TVASTAR DOCUMENT VERSION STAMP - v${stamp.version_no}`), {
    x: 54,
    y: 766,
    size: 13,
    font: fontBold,
    color: colors.text,
  });
  page.drawText(toAsciiSafe(stamp.stamp_status_alias), {
    x: 54,
    y: 746,
    size: 10.5,
    font: fontBold,
    color: colors.text,
  });
  page.drawText(toAsciiSafe(stamp.action_line).slice(0, 95), {
    x: 54,
    y: 726,
    size: 9.5,
    font: fontRegular,
    color: colors.text,
  });

  const rows: Array<[string, string]> = [
    ['File ID', stamp.file_id],
    ['Version', `v${stamp.version_no}`],
    ['Filename', meta.originalFilename],
    ['MIME Type', meta.mime],
    ['SHA-256', meta.sha256],
    ['Tvastar Received At (IST)', formatIstDateTimeSecondsLabel(stamp.uploaded_at_utc)],
    ['Uploaded By (User)', stamp.uploaded_by_name],
    ['Uploaded By (Email)', stamp.uploaded_by_email ?? 'N/A'],
    ['Approved By', stamp.approved_by_name ?? 'Not approved'],
    ['Approved At (IST)', stamp.approved_at_utc ? formatIstDateTimeSecondsLabel(stamp.approved_at_utc) : 'N/A'],
    ['Status Code', `${stamp.stamp_status_code} (${stamp.stamp_status_alias})`],
  ];

  let y = 670;
  for (const [label, value] of rows) {
    page.drawText(toAsciiSafe(`${label}:`), {
      x: 44,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0.15, 0.17, 0.2),
    });
    page.drawText(toAsciiSafe(value).slice(0, 82), {
      x: 175,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.15, 0.17, 0.2),
    });
    y -= 24;
  }

  return Buffer.from(await doc.save());
}
