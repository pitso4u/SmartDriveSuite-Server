const fs = require('fs');
const path = require('path');
const db = require('../db');

function getPngSize(buffer) {
  // PNG: width/height at bytes 16-24 (big-endian)
  if (buffer.length >= 24) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return { width, height };
  }
  return null;
}

function getJpegSize(buffer) {
  // Minimal JPEG SOF parser
  let i = 2; // skip 0xFFD8
  while (i < buffer.length) {
    if (buffer[i] !== 0xFF) return null;
    const marker = buffer[i+1];
    i += 2;
    // Skip padding
    while (marker === 0xFF) {
      marker = buffer[i++];
    }
    // 0xC0..0xC3 SOF markers contain height/width
    if (marker >= 0xC0 && marker <= 0xC3) {
      const blockLen = buffer.readUInt16BE(i);
      const height = buffer.readUInt16BE(i+3);
      const width = buffer.readUInt16BE(i+5);
      return { width, height };
    } else {
      // skip block
      const blockLen = buffer.readUInt16BE(i);
      i += blockLen;
    }
  }
  return null;
}

function getImageSize(filePath) {
  try {
    const buffer = fs.readFileSync(filePath);
    // PNG signature
    if (buffer.slice(0,8).toString('hex') === '89504e470d0a1a0a') {
      return getPngSize(buffer);
    }
    // JPEG signature
    if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
      return getJpegSize(buffer);
    }
    return null;
  } catch (e) {
    return null;
  }
}

(async ()=>{
  try{
    const uploadsDir = path.join(__dirname, '..', 'uploads');
    const res = await db.query('SELECT * FROM questions ORDER BY question_id');
    const rows = res.rows;
    let flagged = 0, ok = 0;
    for(const r of rows) {
      const issues = [];
      const notes = [];
      const qid = r.question_id;

      const qtext = String(r.question_text || '').trim();
      if (!qtext || qtext.length < 10 || qtext.endsWith('...') || qtext.includes('...')) {
        issues.push('Question text too vague');
        notes.push('Question text is short or contains ellipsis');
      }

      // Options (K53 expects 3 options: A, B, C)
      const opt1 = r.option1 || r.option_a || null;
      const opt2 = r.option2 || r.option_b || null;
      const opt3 = r.option3 || r.option_c || null;
      if (!opt1 || !opt2 || !opt3) {
        const missing = [];
        if (!opt1) missing.push('A');
        if (!opt2) missing.push('B');
        if (!opt3) missing.push('C');
        issues.push(`Missing options: ${missing.join(',')}`);
        notes.push('One or more answer options are null or empty');
      }

      // Image checks
      const img = r.image_url && String(r.image_url).trim() ? String(r.image_url).trim() : null;
      if (img) {
        const filePath = path.join(uploadsDir, img);
        if (!fs.existsSync(filePath)) {
          issues.push('Image file missing');
          notes.push(`Expected file: ${filePath} not found`);
        } else {
          const size = getImageSize(filePath);
          if (size && size.height && size.width) {
            const ratio = size.height / size.width;
            if (ratio > 1.5) {
              issues.push('Image aspect ratio suggests stacked/concatenated signs');
              notes.push(`Image dimensions ${size.width}x${size.height} (h/w=${ratio.toFixed(2)})`);
            }
          }
        }
      } else {
        issues.push('No image provided');
        notes.push('image_url is null or empty');
      }

      // correct_option format
      const corr = r.correct_option;
      if (!corr || (!/^[1-4]$/.test(String(corr)) && !/^[ABCD]$/i.test(String(corr)))) {
        issues.push('Correct option missing or invalid');
        notes.push(`correct_option value: ${corr}`);
      } else if (/^[1-4]$/.test(String(corr))) {
        notes.push('correct_option is numeric; UI expects letter (A-D)');
      }

      if (issues.length === 0) {
        // mark ok
        await db.query(`UPDATE questions SET audit_status = $1, audit_issues = $2, audit_notes = $3, audited_at = CURRENT_TIMESTAMP WHERE question_id = $4`, ['ok', [], 'Verified by automated audit', qid]);
        ok++;
      } else {
        // Classify status: if only image-related issues, set to 'needs_image', else 'needs_review'
        const onlyImageIssues = issues.every(issue => issue === 'No image provided' || issue === 'Image file missing');
        const status = onlyImageIssues ? 'needs_image' : 'needs_review';
        await db.query(`UPDATE questions SET audit_status = $1, audit_issues = $2, audit_notes = $3, audited_at = CURRENT_TIMESTAMP WHERE question_id = $4`, [status, issues, notes.join(' | '), qid]);
        flagged++;
      }
    }
    console.log('Completed audit. flagged=', flagged, 'ok=', ok, 'total=', rows.length);
    process.exit(0);
  }catch(e){
    console.error('Audit failed', e.message);
    process.exit(2);
  }
})();
