const fs = require('fs');

try {
  const content = fs.readFileSync('./error.log', 'utf8');
  const lines = content.split('\n');
  const lastLines = lines.slice(Math.max(lines.length - 100, 0));
  console.log(lastLines.join('\n'));
} catch (e) {
  console.error(e);
}
