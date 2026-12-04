export function normalizarResposta(resposta) {
  return resposta
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s%=.+<>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function avaliarResposta(resposta, etapa) {
  const texto = normalizarResposta(resposta)
  const acertos = etapa.respostas.filter((esperada) => {
    const alvo = normalizarResposta(esperada)
    if (!alvo) return false
    if (texto === alvo) return true
    if (texto.length <= 45 && texto.split(' ').includes(alvo)) return true
    return texto.includes(alvo)
  })

  const nota = acertos.length / Math.max(1, etapa.respostas.length)
  const textoComplicado = texto.length > 45
  const correto = acertos.length > 0 && (textoComplicado ? nota >= 0.18 : acertos.length > 0)

  return { correto, acertos: acertos.length }
}

export function encontrarOpcaoPorFala(fala, opcoes) {
  const texto = normalizarResposta(fala)
  const codigoFalado = '(?:[abcd1234]|um|uma|dois|duas|be|ce|de|tres|quatro)'
  const correspondenciaExplicita = texto.match(new RegExp(`\\b(?:opcao|alternativa|letra|resposta)\\s+(?:numero\\s+)?(${codigoFalado})\\b`))
  const correspondenciaVerbo = texto.match(new RegExp(`\\b(?:escolho|escolhi|quero|marco|seleciono)\\s+(?:a\\s+)?(?:opcao\\s+)?(${codigoFalado})\\b`))
  const correspondenciaDireta = texto.match(new RegExp(`^\\s*(${codigoFalado})\\s*$`))
  const codigo = correspondenciaExplicita?.[1] || correspondenciaVerbo?.[1] || correspondenciaDireta?.[1]

  if (codigo) {
    const indices = { a: 0, '1': 0, um: 0, uma: 0, b: 1, '2': 1, be: 1, dois: 1, duas: 1, c: 2, '3': 2, ce: 2, tres: 2, d: 3, '4': 3, de: 3, quatro: 3 }
    return indices[codigo] ?? -1
  }

  return opcoes.findIndex((opcao) => {
    const textoOpcao = normalizarResposta(opcao)
    return textoOpcao.length > 1 && (texto.includes(textoOpcao) || textoOpcao.includes(texto))
  })
}

export function interpretarComandoMateria(fala) {
  const texto = normalizarResposta(fala)
  const id = texto.includes('python')
    ? 'python'
    : texto.includes('matematica')
      ? 'matematica'
      : null
  if (!id) return null

  const abrir = /\b(?:abrir|iniciar|comecar|entrar|selecionar)\b/.test(texto)
  const iniciarAtividade = abrir && /\b(?:atividade|aula|conteudo)\b/.test(texto)
  return { id, abrir, iniciarAtividade }
}

export function mensagemErroMicrofone(erro) {
  if (erro?.name === 'NotAllowedError' || erro?.name === 'SecurityError') return 'Permissão do microfone negada'
  if (erro?.name === 'NotFoundError' || erro?.name === 'DevicesNotFoundError') return 'Microfone indisponível'
  return 'Não foi possível acessar o microfone'
}

export function extrairTranscricoesFinais(evento) {
  const primeiroResultado = Math.max(0, evento.resultIndex)
  return Array.from(
    { length: Math.max(0, evento.results.length - primeiroResultado) },
    (_, indice) => evento.results[primeiroResultado + indice],
  )
    .filter((resultado) => resultado.isFinal)
    .map((resultado) => resultado[0]?.transcript?.trim())
    .filter(Boolean)
}

export function mapearAcaoGesto(gesto, pagina) {
  if (pagina === 'atividade') return null
  if (gesto === 'descer' || gesto === 'subir') return gesto
  if (gesto === 'direita' || gesto === 'esquerda' || gesto === 'selecionar') return 'selecionar'
  if (gesto === 'abrir_mao') return 'voltar'
  return null
}

export function mapearPontoCameraParaTela({ x, y, larguraVideo, alturaVideo, retangulo }) {
  if (!larguraVideo || !alturaVideo || !retangulo.width || !retangulo.height) return null

  const escala = Math.max(retangulo.width / larguraVideo, retangulo.height / alturaVideo)
  const larguraRenderizada = larguraVideo * escala
  const alturaRenderizada = alturaVideo * escala
  const deslocamentoX = (retangulo.width - larguraRenderizada) / 2
  const deslocamentoY = (retangulo.height - alturaRenderizada) / 2

  return {
    x: retangulo.left + deslocamentoX + (1 - x) * larguraRenderizada,
    y: retangulo.top + deslocamentoY + y * alturaRenderizada,
  }
}

export function encontrarOpcaoPorPonto(ponto, retangulos, margem = 40) {
  if (!ponto) return -1

  let melhorIndice = -1
  let menorDistancia = Infinity
  let menorDistanciaDoCentro = Infinity

  retangulos.forEach((retangulo, indice) => {
    if (!retangulo) return
    const distanciaX = Math.max(retangulo.left - ponto.x, 0, ponto.x - retangulo.right)
    const distanciaY = Math.max(retangulo.top - ponto.y, 0, ponto.y - retangulo.bottom)
    const distancia = Math.hypot(distanciaX, distanciaY)
    if (distancia > margem) return

    const centroX = (retangulo.left + retangulo.right) / 2
    const centroY = (retangulo.top + retangulo.bottom) / 2
    const distanciaDoCentro = Math.hypot(centroX - ponto.x, centroY - ponto.y)
    if (distancia < menorDistancia || (distancia === menorDistancia && distanciaDoCentro < menorDistanciaDoCentro)) {
      melhorIndice = indice
      menorDistancia = distancia
      menorDistanciaDoCentro = distanciaDoCentro
    }
  })

  return melhorIndice
}
