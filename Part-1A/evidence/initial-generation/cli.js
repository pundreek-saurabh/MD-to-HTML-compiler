// CLI wrapper: reads stdin, calls compile(), writes to stdout
import { compile } from './parser.js';
import { createInterface } from 'node:readline';

const lines = [];
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => lines.push(line));
rl.on('close', () => {
  process.stdout.write(compile(lines.join('\n')));
});
