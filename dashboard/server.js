const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);
const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN || 'http://127.0.0.1:3000';
const MQTT_WS_URL = process.env.MQTT_WS_URL || 'ws://127.0.0.1:8888';
const MQTT_USERNAME = process.env.MQTT_USERNAME || 'datos';
const MQTT_PASSWORD = process.env.MQTT_PASSWORD || 'datos@2026';
const MQTT_TOPIC = process.env.MQTT_TOPIC || 'devices/+/readings';
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function serveFile(req, res, pathname) {
  const normalized = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(normalized).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Acceso denegado' });
    return;
  }

  fs.readFile(filePath, (error, buffer) => {
    if (error) {
      if (error.code === 'ENOENT') {
        sendJson(res, 404, { error: 'Archivo no encontrado' });
        return;
      }

      sendJson(res, 500, { error: 'Error al leer el archivo' });
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[extension] || 'application/octet-stream' });
    res.end(buffer);
  });
}

function proxyRequest(req, res, pathname, search) {
  const targetUrl = new URL(`${pathname}${search}`, BACKEND_ORIGIN);
  const transport = targetUrl.protocol === 'https:' ? https : http;

  const proxyReq = transport.request(
    {
      protocol: targetUrl.protocol,
      hostname: targetUrl.hostname,
      port: targetUrl.port,
      path: `${targetUrl.pathname}${targetUrl.search}`,
      method: req.method,
      headers: {
        ...req.headers,
        host: targetUrl.host
      }
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', (error) => {
    sendJson(res, 502, {
      error: 'No se pudo conectar con Hotel_IoT',
      detail: error.message,
      backend: BACKEND_ORIGIN
    });
  });

  req.pipe(proxyReq);
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);

  if (requestUrl.pathname === '/config.json') {
    sendJson(res, 200, {
      backendOrigin: BACKEND_ORIGIN,
      mqtt: {
        url: MQTT_WS_URL,
        username: MQTT_USERNAME,
        password: MQTT_PASSWORD,
        topic: MQTT_TOPIC
      }
    });
    return;
  }

  if (requestUrl.pathname.startsWith('/api/')) {
    proxyRequest(req, res, requestUrl.pathname, requestUrl.search);
    return;
  }

  serveFile(req, res, requestUrl.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`Dashboard disponible en http://${HOST}:${PORT}`);
  console.log(`Proxy API apuntando a ${BACKEND_ORIGIN}`);
});
