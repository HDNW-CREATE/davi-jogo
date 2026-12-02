# Molesta Bruno — Esconde-Esconde da Escola

Jogo 3D multiplayer de navegador (celular e computador, sem instalar nada) em que o mapa é a escola.
Feito com **Three.js** (3D) e **Node.js + Socket.IO** (multiplayer).

## Como funciona uma rodada
1. **Lobby**: espera ter pelo menos 2 jogadores. Depois, contagem de 10 s.
2. Um jogador é sorteado como **PEGADOR** (boné vermelho).
3. **Escondendo (60 s)**: o pegador fica parado na praça com a tela preta.
4. **Caçando (4 min)**: o pegador é liberado com uma **arma de tinta**.
5. Quem é pintado vira **AJUDANTE** (fica da cor da tinta) e também ganha uma arma.
6. Se todos forem pintados, os caçadores vencem. Se alguém sobreviver até o fim, os escondidos vencem.
7. Volta para o lobby e começa outra rodada com outro pegador.

O **servidor** decide o tempo, quem foi pintado e a troca de time (as bolinhas são simuladas no servidor).

## Controles
| | PC | Celular |
|---|---|---|
| Andar | W A S D / setas | joystick (lado esquerdo) |
| Olhar | mouse (clique na tela primeiro) | arrastar o lado direito |
| Atirar | clique | botão ATIRAR (segure e arraste para mirar) |
| Pular | espaço | botão PULAR |
| Placar | TAB | botão 🏆 |

## O mapa
- **Entrada = 2º andar** (mesmo nível): praça, hall de entrada com pé-direito duplo, recepção, auditório,
  banheiros, corredor das salas e laboratórios, corredor do Departamento de Ensino, corredor das janelas,
  sala de apoio e terraços.
- **3º andar**: mezanino em volta do vão do hall (sobe pela escada do hall). Vai crescer com o vídeo do 3º andar.
- **Cantina**: desce pela escada ao lado dos banheiros (posição provisória).

## Rodar no seu computador
1. Instale o **Node.js** (versão LTS) em https://nodejs.org
2. Baixe este projeto (no GitHub: botão verde **Code → Download ZIP**) e descompacte.
3. Abra o terminal **dentro da pasta do projeto** e rode:
   ```
   npm install
   npm start
   ```
4. Abra **http://localhost:3000** em duas ou mais abas (cada aba é um jogador).
5. No celular (mesmo Wi-Fi), abra o endereço "No celular" que aparece no terminal.

## Mudar as regras
Tudo fica no arquivo **`config.js`**: tempo de esconder, tempo de caçar, cor da tinta,
mínimo de jogadores, nome do jogo etc. Depois de salvar, reinicie o servidor.

## Organização do código
```
config.js              -> configurações fáceis de mudar
server.js              -> liga o servidor
servidor/jogo.js       -> regras das rodadas (fases, pegador, tinta, placar)
public/shared/mapa.js  -> o MAPA da escola (paredes, salas, móveis)  <- edite aqui
public/shared/colisao.js -> colisão (ninguém atravessa parede)
public/js/main.js      -> jogo no navegador (câmera, HUD, rede)
public/js/mundo.js     -> desenha o mapa em 3D
public/js/personagem.js-> bonequinhos
public/js/controles.js -> teclado, mouse e toque
public/js/efeitos.js   -> bolinhas, manchas de tinta e sons
fotos/                 -> fotos e quadros dos vídeos usados como referência
```

## Publicar de graça (Render)
Veja o passo a passo na conversa ou em https://render.com — o arquivo `render.yaml` já está pronto.
Build: `npm install` · Start: `npm start` · Plano: Free.
