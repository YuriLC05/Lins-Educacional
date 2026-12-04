import test from 'node:test'
import assert from 'node:assert/strict'
import { avaliarResposta, encontrarOpcaoPorFala, encontrarOpcaoPorPonto, extrairTranscricoesFinais, interpretarComandoMateria, mapearAcaoGesto, mapearPontoCameraParaTela, mensagemErroMicrofone, normalizarResposta } from './learning.js'

test('normaliza acentos e pontuação', () => {
  assert.equal(normalizarResposta('  NÚMERO?!  '), 'numero')
})

test('aceita respostas curtas correspondentes', () => {
  const etapa = { respostas: ['6', 'seis'] }
  assert.equal(avaliarResposta('seis', etapa).correto, true)
  assert.equal(avaliarResposta('três', etapa).correto, false)
})

test('identifica opção falada sem confundir artigo com letra', () => {
  const opcoes = ['str, int e float', 'int, str e bool', 'float, int e str', 'bool, float e int']
  assert.equal(encontrarOpcaoPorFala('A resposta correta é a opção C', opcoes), 2)
  assert.equal(encontrarOpcaoPorFala('opção bê', opcoes), 1)
  assert.equal(encontrarOpcaoPorFala('alternativa cê', opcoes), 2)
  assert.equal(encontrarOpcaoPorFala('D', opcoes), 3)
  assert.equal(encontrarOpcaoPorFala('dois', opcoes), 1)
  assert.equal(encontrarOpcaoPorFala('alguma coisa que não é uma opção', opcoes), -1)
})

test('interpreta comandos falados para abrir disciplinas e atividades', () => {
  assert.deepEqual(interpretarComandoMateria('abrir Python'), {
    id: 'python',
    abrir: true,
    iniciarAtividade: false,
  })
  assert.deepEqual(interpretarComandoMateria('iniciar uma atividade de Matemática'), {
    id: 'matematica',
    abrir: true,
    iniciarAtividade: true,
  })
  assert.equal(interpretarComandoMateria('voltar ao início'), null)
})

test('descreve falhas de acesso ao microfone', () => {
  assert.equal(mensagemErroMicrofone({ name: 'NotAllowedError' }), 'Permissão do microfone negada')
  assert.equal(mensagemErroMicrofone({ name: 'NotFoundError' }), 'Microfone indisponível')
  assert.equal(mensagemErroMicrofone({ name: 'AbortError' }), 'Não foi possível acessar o microfone')
})

test('processa cada fala final nova do reconhecimento contínuo uma única vez', () => {
  const resultados = [
    { isFinal: true, 0: { transcript: 'resposta anterior' } },
    { isFinal: false, 0: { transcript: 'fala parcial' } },
    { isFinal: true, 0: { transcript: 'opção C ' } },
  ]

  assert.deepEqual(extrairTranscricoesFinais({ resultIndex: 1, results: resultados }), ['opção C'])
})

test('desativa gestos de navegação dentro das atividades', () => {
  assert.equal(mapearAcaoGesto('selecionar', 'atividade'), null)
  assert.equal(mapearAcaoGesto('abrir_mao', 'atividade'), null)
  assert.equal(mapearAcaoGesto('subir', 'atividade'), null)
  assert.equal(mapearAcaoGesto('abrir_mao', 'inicio'), 'voltar')
  assert.equal(mapearAcaoGesto('descer', 'inicio'), 'descer')
})

test('exige correspondência mínima em respostas longas', () => {
  const etapa = { respostas: ['str', 'int', 'float', 'texto', 'inteiro', 'decimal'] }
  assert.equal(avaliarResposta('str representa texto, int representa inteiro e float representa decimal', etapa).correto, true)
  assert.equal(avaliarResposta('talvez seja uma categoria diferente mas não lembro', etapa).correto, false)
})

test('mapeia a ponta espelhada para o vídeo em modo cover', () => {
  const ponto = mapearPontoCameraParaTela({
    x: 0.25,
    y: 0.5,
    larguraVideo: 640,
    alturaVideo: 480,
    retangulo: { left: 0, top: 0, width: 390, height: 844 },
  })

  assert.ok(ponto)
  assert.ok(Math.abs(ponto.x - 476.333) < 0.01)
  assert.ok(Math.abs(ponto.y - 422) < 0.01)
})

test('amplia a área de apontamento e escolhe a opção mais próxima', () => {
  const retangulos = [
    { left: 0, right: 100, top: 0, bottom: 100 },
    { left: 130, right: 230, top: 0, bottom: 100 },
  ]

  assert.equal(encontrarOpcaoPorPonto({ x: 112, y: 50 }, retangulos, 40), 0)
  assert.equal(encontrarOpcaoPorPonto({ x: 125, y: 50 }, retangulos, 40), 1)
  assert.equal(encontrarOpcaoPorPonto({ x: 280, y: 50 }, retangulos, 40), -1)
})
