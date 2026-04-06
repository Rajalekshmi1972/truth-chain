const fs = require('fs');
const readline = require('readline');
const path = require('path');

const csvPath = 'c:\\Users\\shajipillai\\Downloads\\project\\lib\\WELFake_Dataset.csv';

const stopwords = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'from', 'by', 'on', 'off',
  'too', 'with', 'in', 'out', 'up', 'down', 'is', 'was', 'were', 'am', 'are', 'be', 'been', 'being',
  'to', 'of', 'for', 'about', 'as', 'into', 'over', 'after', 'before', 'where', 'why', 'how', 'all',
  'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
  'own', 'same', 'so', 'than', 'this', 'that', 'these', 'those', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should', 'now',
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 'yourself', 'yourselves',
  'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves',
  'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing',
  'http', 'https', 'com', 'edu', 'gov', 'org', 'net', 'info', 'biz', 'us', 'uk', 'ca', 'de', 'jp', 'fr', 'ru', 'br', 'in', 'it', 'nl', 'se', 'no'
]);

async function analyze() {
  const fileStream = fs.createReadStream(csvPath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  const wordFreq = new Map();
  let rowCount = 0;
  let fakeCount = 0;

  console.log('--- STARTING ANALYSIS ---');

  for await (const line of rl) {
    rowCount++;
    if (rowCount === 1) continue; // skip header

    // Simple CSV parser for index,title,text,label
    // Format is tricky if there are commas in title/text.
    // However, the labels are at the end: ,1 or ,0
    const labelMatch = line.match(/,([01])$/);
    if (!labelMatch) continue;
    const label = parseInt(labelMatch[1]);

    if (label === 1) { // Fake
      fakeCount++;
      // Extract title. Title is between the first comma and the second comma
      // or if it's quoted: "Title",text,label
      let title = "";
      const commaIdx = line.indexOf(',');
      const rest = line.substring(commaIdx + 1);
      if (rest.startsWith('"')) {
        const endQuoteIdx = rest.indexOf('",');
        title = rest.substring(1, endQuoteIdx);
      } else {
        const nextCommaIdx = rest.indexOf(',');
        title = rest.substring(0, nextCommaIdx);
      }

      // Tokenize title
      const words = title.toLowerCase().split(/[^a-z0-9]/).filter(w => w.length > 2 && !stopwords.has(w));
      for (const word of words) {
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
      }
    }

    if (rowCount % 10000 === 0) {
      console.log(`Processed ${rowCount} rows...`);
    }
  }

  const sorted = [...wordFreq.entries()].sort((a, b) => b[1] - a[1]);
  console.log('\n--- TOP 30 TRIGGER WORDS ---');
  console.log(JSON.stringify(sorted.slice(0, 30), null, 2));
  console.log(`\nTotal rows: ${rowCount}`);
  console.log(`Fake news rows: ${fakeCount}`);
}

analyze().catch(err => console.error(err));
