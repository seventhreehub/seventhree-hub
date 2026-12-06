/* global __dirname */
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const prefix = '/seventhree-hub/';
const pages = new Set(['index.html', 'privacy.html', 'terms.html', 'delete-account.html']);
const docs = path.resolve(__dirname, '../../docs');

createServer(async (request, response) => {
  const pathname = new URL(request.url || '/', 'http://127.0.0.1:4173').pathname;
  const page = pathname.startsWith(prefix) ? pathname.slice(prefix.length) || 'index.html' : '';
  if (!pages.has(page)) {
    response.writeHead(404).end();
    return;
  }

  try {
    const html = await readFile(path.join(docs, page));
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
  } catch {
    response.writeHead(500).end();
  }
}).listen(4173, '127.0.0.1');
