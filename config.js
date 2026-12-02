// =====================================================================
//  CONFIGURAÇÃO DO JOGO
//  Mude os valores abaixo para ajustar o jogo. Depois de salvar,
//  reinicie o servidor (Ctrl+C e "npm start" de novo).
//  Os tempos estão em SEGUNDOS.
// =====================================================================

export default {
  // Nome que aparece na tela inicial e na placa da entrada da escola
  nomeDoJogo: 'Molesta Bruno',
  subtitulo: 'Esconde-Esconde da Escola',

  // Quantos jogadores precisam estar conectados para a rodada começar
  minimoJogadores: 2,

  // Máximo de jogadores ao mesmo tempo no servidor
  maximoJogadores: 30,

  // Contagem no lobby antes da rodada começar
  tempoContagem: 10,

  // Tempo para os escondidos se esconderem (o pegador fica com a tela preta)
  tempoEsconder: 60,

  // Tempo de caça (4 minutos = 240 segundos)
  tempoCacar: 240,

  // Tempo mostrando o resultado antes de voltar para o lobby
  tempoFimDeRodada: 8,

  // Cor da tinta (formato #RRGGBB). Ex.: '#ff2bd6' rosa, '#39ff14' verde-limão
  corDaTinta: '#ff2bd6',

  // Tempo de recarga entre um tiro e outro (em segundos)
  recargaTiro: 0.35,

  // Velocidade da bolinha de tinta (metros por segundo) e quanto ela "cai"
  velocidadeBolinha: 38,
  gravidadeBolinha: 3,

  // Quanto tempo a bolinha voa antes de sumir (segundos)
  vidaBolinha: 2.2,

  // Velocidade de andar dos jogadores (metros por segundo)
  velocidadeJogador: 5.5,

  // Até que distância (metros) dá para ver o apelido de quem é do outro time.
  // Assim o nome em cima da cabeça não entrega quem está escondido de longe.
  distanciaNomeInimigo: 9,

  // Quantas manchas de tinta ficam no mapa ao mesmo tempo
  maximoManchas: 250,
};
