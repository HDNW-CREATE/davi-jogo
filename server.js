// =====================================================================
//  SERVIDOR DO JOGO
//  - Entrega os arquivos do site (pasta "public")
//  - Conecta os jogadores em tempo real com Socket.IO
//  - A lógica das rodadas fica em servidor/jogo.js
//  Para rodar:  npm install   e depois   npm start
// =====================================================================
import express from 'express';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import config from './config.js';
import { Jogo } from './servidor/jogo.js';

const pasta = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const servidor = http.createServer(app);
const io = new Server(servidor, {
  cors: { origin: '*' },
  pingInterval: 10000,
  pingTimeout: 20000,
});

// Arquivos do site
app.use(express.static(path.join(pasta, 'public')));
// Biblioteca 3D (Three.js) vem da pasta node_modules
app.use('/vendor/three', express.static(path.join(pasta, 'node_modules/three')));
// Rota simples para saber se o servidor está vivo (usada pelo Render)
app.get('/saude', (req, res) => res.send('ok'));

const jogo = new Jogo(io, config);
jogo.iniciar();

const porta = process.env.PORT || 3000;
servidor.listen(porta, () => {
  console.log('');
  console.log(`  ${config.nomeDoJogo} está rodando!`);
  console.log(`  Neste computador:   http://localhost:${porta}`);
  // Mostra o endereço para abrir no celular (mesma rede Wi-Fi)
  for (const lista of Object.values(os.networkInterfaces())) {
    for (const r of lista || []) {
      if (r.family === 'IPv4' && !r.internal) console.log(`  No celular (Wi-Fi): http://${r.address}:${porta}`);
    }
  }
  console.log('');
});
