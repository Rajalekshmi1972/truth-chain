const fs = require('fs');
const PDFDocument = require('pdfkit');

const doc = new PDFDocument();
doc.pipe(fs.createWriteStream('FeatureSourceCode.pdf'));

doc.fontSize(18).text('TruthChain Feature Source Code', { align: 'center' });
doc.moveDown();

function addFileToPdf(title, path) {
  doc.fontSize(14).text(title, { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).font('Courier');
  
  try {
    const code = fs.readFileSync(path, 'utf8');
    doc.text(code);
  } catch (err) {
    doc.text(`Error reading file: ${err.message}`);
  }
  
  doc.addPage();
}

addFileToPdf('Backend Scraping Logic (app/api/verify/route.ts)', 'app/api/verify/route.ts');
addFileToPdf('Frontend UI Additions (app/page.tsx)', 'app/page.tsx');

doc.end();

console.log("PDF generation complete!");
