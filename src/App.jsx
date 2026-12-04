import { useCallback, useEffect, useRef, useState } from 'react'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { avaliarResposta, encontrarOpcaoPorFala, encontrarOpcaoPorPonto, extrairTranscricoesFinais, interpretarComandoMateria, mapearAcaoGesto, mapearPontoCameraParaTela, mensagemErroMicrofone } from './learning'
import './App.css'

const disciplinas = [
  { id: 'python', nome: 'Python', cor: '#4f8cff', codigo: 'PY', descricao: 'Lógica e programação', atividades: 3 },
  { id: 'matematica', nome: 'Matemática', cor: '#a66cff', codigo: 'MA', descricao: 'Números e raciocínio', atividades: 3 },
  { id: 'historia', nome: 'História', cor: '#d79856', codigo: 'HI', descricao: 'Tempo e sociedade', atividades: 0 },
  { id: 'portugues', nome: 'Português', cor: '#4dbb9a', codigo: 'PT', descricao: 'Linguagem e comunicação', atividades: 0 },
  { id: 'fisica', nome: 'Física', cor: '#ef7474', codigo: 'FI', descricao: 'Energia e movimento', atividades: 0 },
  { id: 'quimica', nome: 'Química', cor: '#65b3df', codigo: 'QU', descricao: 'Materiais e transformações', atividades: 0 },
  { id: 'biologia', nome: 'Biologia', cor: '#79ad62', codigo: 'BI', descricao: 'Vida e organismos', atividades: 0 },
  { id: 'geografia', nome: 'Geografia', cor: '#56b8b0', codigo: 'GE', descricao: 'Lugares e paisagens', atividades: 0 },
  { id: 'ingles', nome: 'Inglês', cor: '#e2769a', codigo: 'EN', descricao: 'Idioma e comunicação global', atividades: 0 },
  { id: 'artes', nome: 'Artes', cor: '#d99b55', codigo: 'AR', descricao: 'Expressão e criatividade', atividades: 0 },
  { id: 'filosofia', nome: 'Filosofia', cor: '#a58be0', codigo: 'FO', descricao: 'Ideias e pensamento crítico', atividades: 0 },
  { id: 'sociologia', nome: 'Sociologia', cor: '#7fa3c9', codigo: 'SO', descricao: 'Sociedade e convivência', atividades: 0 },
]

const segmentosApresentacao = [
  { texto: 'Bem-vindo ao LINS! Sua voz fica ativa enquanto o aplicativo estiver aberto.', visual: 'voz' },
  { texto: 'Diga o nome de uma matéria, como Python, para se localizar mais rapidamente.', visual: 'materia' },
  { texto: 'Nas atividades, você pode responder falando. Os gestos ajudam você a navegar e selecionar.', visual: 'gestos' },
  { texto: 'Em uma TV ou tela maior, aponte para uma resposta e mantenha o dedo ali por alguns segundos. Depois do feedback, faça pinça para continuar.', visual: 'tv' },
  { texto: 'Obrigado e tenha uma ótima imersão!', visual: 'fim' },
]

const atividades = {
  python: [
    {
      id: 'variaveis', titulo: 'Variáveis e tipos de dados', nivel: 'Iniciante', duracao: '12 min',
      resumo: 'Aprenda a guardar, identificar e combinar informações em um programa.',
      exemplo: 'idade = 15\nnome = "Ana"\nmedia = 8.5',
      etapas: [
        { nome: 'Compreensão inicial', pergunta: 'O que acontece se executarmos: nome = "LINS"?', respostas: ['armazena', 'guarda', 'atribui', 'cria', 'texto', 'string'], dica: 'Pense no sinal de igualdade como uma atribuição.', opcoes: [{ texto: 'Guarda o texto "LINS" na variável nome.', correta: true }, { texto: 'Mostra LINS na tela.', correta: false }, { texto: 'Apaga a variável nome.', correta: false }, { texto: 'Conta as letras de LINS.', correta: false }] },
        { nome: 'Recuperação ativa', pergunta: 'Quais tipos representam texto, número inteiro e número decimal, nessa ordem?', respostas: ['string', 'str', 'texto', 'inteiro', 'int', 'decimal', 'float'], dica: 'Relacione cada categoria ao formato do valor.', opcoes: [{ texto: 'str, int e float', correta: true }, { texto: 'int, str e bool', correta: false }, { texto: 'float, int e str', correta: false }, { texto: 'bool, float e int', correta: false }] },
        { nome: 'Aplicação prática', pergunta: 'Como guardar o nome "João" e o total de 3 livros em duas variáveis?', respostas: ['nome', 'joao', 'total', 'livros', '3'], dica: 'Use aspas para texto e o número 3 sem aspas.', opcoes: [{ texto: 'nome = "João"  |  livros = 3', correta: true }, { texto: 'nome = João  |  livros = "3"', correta: false }, { texto: 'João = nome  |  3 = livros', correta: false }, { texto: 'nome + livros = "João3"', correta: false }] },
      ],
    },
    {
      id: 'condicionais', titulo: 'Estruturas condicionais', nivel: 'Iniciante', duracao: '15 min',
      resumo: 'Use decisões para fazer um programa escolher caminhos.',
      exemplo: 'nota = 8\nif nota >= 7:\n    print("Aprovado")\nelse:\n    print("Estude mais")',
      etapas: [
        { nome: 'Compreensão inicial', pergunta: 'Qual palavra inicia uma condição alternativa após uma primeira condição não atendida?', respostas: ['elif', 'else', 'senão', 'alternativa'], dica: 'Uma palavra resume "se não, mas se".', opcoes: [{ texto: 'elif', correta: true }, { texto: 'for', correta: false }, { texto: 'print', correta: false }, { texto: 'def', correta: false }] },
        { nome: 'Recuperação ativa', pergunta: 'Para verificar se idade é maior ou igual a 18, qual comparação você escreveria?', respostas: ['idade >= 18', '>=', 'maior ou igual', 'idade', '18'], dica: 'Use o operador de maior ou igual.', opcoes: [{ texto: 'idade >= 18', correta: true }, { texto: 'idade => 18', correta: false }, { texto: 'idade = 18', correta: false }, { texto: 'idade < 18', correta: false }] },
        { nome: 'Aplicação prática', pergunta: 'Qual condição exibe "Maior de idade" quando idade for pelo menos 18?', respostas: ['if', 'idade', '>=', '18', 'maior de idade'], dica: 'A condição deve comparar idade com 18 e executar uma ação.', opcoes: [{ texto: 'if idade >= 18: print("Maior de idade")', correta: true }, { texto: 'if idade = 18: print("Maior de idade")', correta: false }, { texto: 'while idade < 18: print("Maior de idade")', correta: false }, { texto: 'print(if idade >= 18)', correta: false }] },
      ],
    },
    {
      id: 'repeticoes', titulo: 'Estruturas de repetição', nivel: 'Intermediário', duracao: '18 min',
      resumo: 'Automatize tarefas repetidas com contadores e condições de parada.',
      exemplo: 'for numero in range(1, 4):\n    print(numero)',
      etapas: [
        { nome: 'Compreensão inicial', pergunta: 'Qual estrutura percorre uma sequência conhecida de valores?', respostas: ['for', 'para', 'sequência', 'range'], dica: 'É uma palavra curta usada com in.', opcoes: [{ texto: 'for', correta: true }, { texto: 'if', correta: false }, { texto: 'def', correta: false }, { texto: 'else', correta: false }] },
        { nome: 'Recuperação ativa', pergunta: 'Em while contador < 5, o que acontece quando contador deixa de ser menor que 5?', respostas: ['para', 'termina', 'encerra', 'sai', 'while'], dica: 'Observe a condição da repetição.', opcoes: [{ texto: 'A repetição termina.', correta: true }, { texto: 'A repetição continua para sempre.', correta: false }, { texto: 'O contador volta a zero automaticamente.', correta: false }, { texto: 'O programa reinicia.', correta: false }] },
        { nome: 'Aplicação prática', pergunta: 'Qual repetição imprime os números de 1 a 5?', respostas: ['for', 'range', '1', '6', 'print', 'numero'], dica: 'range termina antes do limite final.', opcoes: [{ texto: 'for n in range(1, 6): print(n)', correta: true }, { texto: 'for n in range(1, 5): print(n)', correta: false }, { texto: 'while n = 1: print(5)', correta: false }, { texto: 'if n in 1..5: print(n)', correta: false }] },
      ],
    },
  ],
  matematica: [
    {
      id: 'operacoes', titulo: 'Operações fundamentais', nivel: 'Iniciante', duracao: '10 min',
      resumo: 'Domine adição, subtração, multiplicação, divisão e ordem das operações.',
      exemplo: '3 + 4 × 2 = 11\nMultiplicação antes da adição.',
      etapas: [
        { nome: 'Compreensão inicial', pergunta: 'Quanto é 18 dividido por 3?', respostas: ['6', 'seis'], dica: 'Pergunte quantos grupos de 3 cabem em 18.', opcoes: [{ texto: '6', correta: true }, { texto: '3', correta: false }, { texto: '9', correta: false }, { texto: '15', correta: false }] },
        { nome: 'Recuperação ativa', pergunta: 'Em 2 + 3 × 4, qual operação deve ser feita primeiro?', respostas: ['multiplicação', '3 x 4', '3 × 4', 'multiplicar'], dica: 'Multiplicação tem prioridade sobre adição.', opcoes: [{ texto: 'Multiplicação: 3 × 4', correta: true }, { texto: 'Adição: 2 + 3', correta: false }, { texto: 'Subtração: 4 − 2', correta: false }, { texto: 'As operações sempre são feitas da esquerda para a direita.', correta: false }] },
        { nome: 'Aplicação prática', pergunta: 'Um ingresso custa 25 reais e você compra 4 ingressos. Quanto paga no total?', respostas: ['100', 'cem', 'r$ 100'], dica: 'Multiplique o preço pela quantidade.', opcoes: [{ texto: 'R$ 100', correta: true }, { texto: 'R$ 29', correta: false }, { texto: 'R$ 75', correta: false }, { texto: 'R$ 125', correta: false }] },
      ],
    },
    {
      id: 'fracoes', titulo: 'Frações e porcentagem', nivel: 'Iniciante', duracao: '14 min',
      resumo: 'Conecte partes de um todo, frações equivalentes e porcentagens.',
      exemplo: '1/2 = 50%\nO denominador divide o todo.',
      etapas: [
        { nome: 'Compreensão inicial', pergunta: 'Que porcentagem representa a fração 1/2?', respostas: ['50%', '50', 'cinquenta'], dica: 'Uma metade corresponde a cinquenta partes de cem.', opcoes: [{ texto: '50%', correta: true }, { texto: '25%', correta: false }, { texto: '75%', correta: false }, { texto: '100%', correta: false }] },
        { nome: 'Recuperação ativa', pergunta: 'Duas frações são equivalentes quando representam...', respostas: ['a mesma quantidade', 'mesmo valor', 'mesma parte', 'mesma quantidade'], dica: 'Compare 1/2 e 2/4.', opcoes: [{ texto: 'A mesma quantidade, mesmo que escritas de forma diferente.', correta: true }, { texto: 'Sempre o mesmo numerador.', correta: false }, { texto: 'Sempre o mesmo denominador.', correta: false }, { texto: 'Quantidades necessariamente diferentes.', correta: false }] },
        { nome: 'Aplicação prática', pergunta: 'Uma mochila custa 200 reais e está com 25% de desconto. Qual é o valor do desconto?', respostas: ['50', '50 reais', 'r$ 50', 'cinquenta'], dica: '25% é um quarto do preço.', opcoes: [{ texto: 'R$ 50', correta: true }, { texto: 'R$ 25', correta: false }, { texto: 'R$ 75', correta: false }, { texto: 'R$ 150', correta: false }] },
      ],
    },
    {
      id: 'equacoes', titulo: 'Equações do primeiro grau', nivel: 'Intermediário', duracao: '16 min',
      resumo: 'Isolhe incógnitas usando operações inversas e confirme a solução.',
      exemplo: 'x + 5 = 12\nx = 12 - 5\nx = 7',
      etapas: [
        { nome: 'Compreensão inicial', pergunta: 'Em x + 7 = 15, qual é o valor de x?', respostas: ['8', 'x = 8', 'oito', 'subtrair 7'], dica: 'Use a operação inversa da adição: 15 − 7.', opcoes: [{ texto: 'x = 8', correta: true }, { texto: 'x = 7', correta: false }, { texto: 'x = 22', correta: false }, { texto: 'x = 105', correta: false }] },
        { nome: 'Recuperação ativa', pergunta: 'Resolva 3x = 21.', respostas: ['7', 'x = 7', 'sete'], dica: 'Divida os dois lados por 3.', opcoes: [{ texto: 'x = 7', correta: true }, { texto: 'x = 18', correta: false }, { texto: 'x = 24', correta: false }, { texto: 'x = 63', correta: false }] },
        { nome: 'Aplicação prática', pergunta: 'Em 2x + 4 = 18, qual é o valor de x?', respostas: ['7', 'x = 7', 'sete'], dica: 'Subtraia 4 e depois divida por 2.', opcoes: [{ texto: 'x = 7', correta: true }, { texto: 'x = 11', correta: false }, { texto: 'x = 9', correta: false }, { texto: 'x = 22', correta: false }] },
      ],
    },
  ],
}

const CHAVE_REVISAO = 'lins-revisao'
const IA_LOCAL_ATIVADA = import.meta.env.VITE_LINS_OLLAMA === '1'

function IlustracaoMateria({ materia }) {
  const estilo = { color: 'var(--cor-disciplina, #4f8cff)' }
  return (
    <svg className="ilustracao-materia" style={estilo} viewBox="0 0 64 64" aria-hidden="true">
      {materia === 'python' && (
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 45c0-7 7-10 15-10h9c8 0 9-10 1-10H25c-8 0-8-10 0-10h11" strokeWidth="9" />
          <path d="M40 11c5 0 8 3 8 8v4M24 53c-5 0-8-3-8-8v-4" strokeWidth="3" opacity=".55" />
          <circle cx="34" cy="14" r="1.5" fill="#080b12" stroke="none" />
          <path d="M47 22l5 2-5 2" strokeWidth="2" />
          <circle cx="24" cy="50" r="1.5" fill="#080b12" stroke="none" />
        </g>
      )}
      {materia === 'matematica' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="9" width="36" height="46" rx="7" fill="currentColor" fillOpacity=".14" strokeWidth="3" />
          <rect x="20" y="15" width="24" height="10" rx="2" fill="currentColor" fillOpacity=".28" strokeWidth="2" />
          <path d="M23 33h5m-2.5-2.5v5m11-2.5h5m-18 10h5m-2.5-2.5v5m11-2.5h5m-18 10h5m8-2.5h5" fill="none" strokeWidth="2.5" />
        </g>
      )}
      {materia === 'historia' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 17c0-4 4-6 8-4l16 6v32l-16-6c-4-2-8 0-8 4V17Z" fill="currentColor" fillOpacity=".15" strokeWidth="3" />
          <path d="M48 17c0-4-4-6-8-4l-16 6v32l16-6c4-2 8 0 8 4V17Z" fill="currentColor" fillOpacity=".08" strokeWidth="3" />
          <path d="M28 25l9 3m-9 5 9 3m-9 5 9 3" fill="none" strokeWidth="2" />
        </g>
      )}
      {materia === 'portugues' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 17c9-4 16-2 20 2 4-4 11-6 20-2v31c-9-4-16-2-20 2-4-4-11-6-20-2V17Z" fill="currentColor" fillOpacity=".12" strokeWidth="3" />
          <path d="M19 25c4-1 7 0 9 1m-9 6c4-1 7 0 9 1m8-7c3-2 6-2 9-1m-9 7c3-2 6-2 9-1" fill="none" strokeWidth="2" />
          <path d="M32 19v29" fill="none" strokeWidth="2" opacity=".6" />
        </g>
      )}
      {materia === 'fisica' && (
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          <ellipse cx="32" cy="32" rx="22" ry="9" strokeWidth="2.5" />
          <ellipse cx="32" cy="32" rx="22" ry="9" strokeWidth="2.5" transform="rotate(60 32 32)" />
          <ellipse cx="32" cy="32" rx="22" ry="9" strokeWidth="2.5" transform="rotate(120 32 32)" />
          <circle cx="32" cy="32" r="4" fill="currentColor" stroke="none" />
          <circle cx="12" cy="32" r="2.5" fill="currentColor" stroke="none" />
        </g>
      )}
      {materia === 'quimica' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M25 10h14m-4 0v15l12 20c2 4 0 7-5 7H22c-5 0-7-3-5-7l12-20V10" fill="currentColor" fillOpacity=".1" strokeWidth="3" />
          <path d="M21 41h22l5 8c1 2 0 3-3 3H20c-3 0-4-1-3-3l4-8Z" fill="currentColor" fillOpacity=".45" stroke="none" />
          <circle cx="29" cy="36" r="2" fill="currentColor" stroke="none" />
          <circle cx="37" cy="33" r="1.5" fill="currentColor" stroke="none" />
        </g>
      )}
      {materia === 'biologia' && (
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M49 13C28 13 14 21 14 37c0 8 6 13 14 13 16 0 24-16 21-37Z" fill="currentColor" fillOpacity=".17" strokeWidth="3" />
          <path d="M15 52c8-13 16-20 29-29m-19 18-1-10m11 1 9 1" fill="none" strokeWidth="2.5" />
        </g>
      )}
      {materia === 'geografia' && (
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="32" r="23" strokeWidth="3" />
          <path d="M9 32h46M32 9c7 7 10 14 10 23s-3 16-10 23c-7-7-10-14-10-23S25 16 32 9Z" strokeWidth="2.5" />
        </g>
      )}
      {materia === 'ingles' && (
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 16c0-4 3-7 7-7h26c4 0 7 3 7 7v22c0 4-3 7-7 7H30L18 55v-10c-4 0-6-3-6-7V16Z" fill="currentColor" fillOpacity=".12" strokeWidth="3" />
          <circle cx="25" cy="27" r="2" fill="currentColor" stroke="none" />
          <circle cx="32" cy="27" r="2" fill="currentColor" stroke="none" />
          <circle cx="39" cy="27" r="2" fill="currentColor" stroke="none" />
        </g>
      )}
      {materia === 'artes' && (
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 9c-13 0-23 9-23 21 0 13 10 24 22 24h5c4 0 6-4 4-7-2-3-1-6 3-6h5c7 0 8-7 5-15C49 16 41 9 32 9Z" fill="currentColor" fillOpacity=".12" strokeWidth="3" />
          <circle cx="21" cy="27" r="2" fill="currentColor" />
          <circle cx="29" cy="19" r="2" fill="currentColor" />
          <circle cx="40" cy="21" r="2" fill="currentColor" />
        </g>
      )}
      {materia === 'filosofia' && (
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M23 39c0-3-6-7-6-15a15 15 0 0 1 30 0c0 8-6 12-6 15H23Zm2 6h14m-12 6h10" strokeWidth="3" />
          <path d="M29 27c0-3 2-5 5-5m0 12v.1" strokeWidth="3" />
        </g>
      )}
      {materia === 'sociologia' && (
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="20" r="8" fill="currentColor" fillOpacity=".14" strokeWidth="3" />
          <circle cx="15" cy="29" r="6" fill="currentColor" fillOpacity=".1" strokeWidth="2.5" />
          <circle cx="49" cy="29" r="6" fill="currentColor" fillOpacity=".1" strokeWidth="2.5" />
          <path d="M16 52c1-10 7-15 16-15s15 5 16 15M5 51c1-7 4-11 10-12m44 12c-1-7-4-11-10-12" strokeWidth="3" />
        </g>
      )}
    </svg>
  )
}

function IlustracaoApresentacao({ tipo }) {
  if (tipo === 'materia') return <IlustracaoMateria materia="python" />
  if (tipo === 'tv') {
    return (
      <svg className="ilustracao-televisao" viewBox="0 0 160 120" aria-hidden="true">
        <rect x="14" y="13" width="132" height="82" rx="12" className="tv-corpo" />
        <rect x="23" y="22" width="114" height="64" rx="6" className="tv-tela" />
        <path d="M66 96v10m28-10v10M55 108h50" className="tv-base" />
        <path d="M39 52c10-15 19-15 29 0s19 15 29 0 16-14 24 0" className="tv-onda" />
      </svg>
    )
  }
  if (tipo === 'gestos') {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M53 103V58c0-8 12-8 12 0v19-40c0-8 12-8 12 0v38-31c0-8 12-8 12 0v34-24c0-8 12-8 12 0v31c0 20-11 30-30 30H62c-13 0-22-8-30-20l-12-17c-5-7 5-15 11-9l22 21Z" className="mao-gesto" transform="translate(0 -14)" />
        <path d="M24 28h20m-10-10 10 10-10 10M96 92H76m10-10-10 10 10 10" className="setas-gesto" />
      </svg>
    )
  }
  if (tipo === 'fim') {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path d="M60 10v17m0 66v17M10 60h20m60 0h20M24 24l12 12m48 48 12 12m0-72L84 36M36 84 24 96" className="brilho-fim" />
        <path d="M60 47c-5-9-18-7-18 6 0 12 18 25 18 25s18-13 18-25c0-13-13-15-18-6Z" className="coracao-fim" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <rect x="31" y="22" width="58" height="68" rx="18" className="microfone-corpo" />
      <path d="M22 58v5a38 38 0 0 0 76 0v-5M60 101v10m-17 0h34" className="microfone-base" />
      <path d="M43 57v7a17 17 0 0 0 34 0v-7" className="microfone-grade" />
    </svg>
  )
}

function App() {
  const [pagina, setPagina] = useState('apresentacao')
  const [disciplinaSelecionada, setDisciplinaSelecionada] = useState(null)
  const [atividadeAtual, setAtividadeAtual] = useState(null)
  const [etapaAtual, setEtapaAtual] = useState(0)
  const [resposta, setResposta] = useState('')
  const [feedback, setFeedback] = useState('')
  const [historico, setHistorico] = useState([])
  const [progresso, setProgresso] = useState(() => {
    try {
      const progressoSalvo = window.localStorage.getItem('lins-progresso')
      return progressoSalvo ? JSON.parse(progressoSalvo) : {}
    } catch {
      return {}
    }
  })
  const [vozAtiva, setVozAtiva] = useState(false)
  const [microfoneEstado, setMicrofoneEstado] = useState('Inativo')
  const [gestoEstado, setGestoEstado] = useState('Câmera desligada')
  const [gestoMensagem, setGestoMensagem] = useState('')
  const [opcaoApontada, setOpcaoApontada] = useState(-1)
  const [opcaoSelecionada, setOpcaoSelecionada] = useState(-1)
  const [progressoApontamento, setProgressoApontamento] = useState(0)
  const [pontoDedo, setPontoDedo] = useState(null)
  const [perguntaFalando, setPerguntaFalando] = useState(false)
  const [aguardandoResposta, setAguardandoResposta] = useState(false)
  const [cameraStream, setCameraStream] = useState(null)
  const [iaAtiva, setIaAtiva] = useState(false)
  const [iaMensagem, setIaMensagem] = useState('')
  const [revisaoInicial] = useState(() => {
    try {
      const revisao = JSON.parse(window.localStorage.getItem(CHAVE_REVISAO) || 'null')
      return revisao && typeof revisao.ate === 'number' ? revisao : null
    } catch {
      return null
    }
  })
  const [lembreteAte, setLembreteAte] = useState(() => revisaoInicial?.ate || null)
  const [lembreteDisparado, setLembreteDisparado] = useState(() => Boolean(revisaoInicial?.ate && revisaoInicial.ate <= Date.now()))
  const [lembreteIntervalo, setLembreteIntervalo] = useState(() => revisaoInicial?.intervalo || null)
  const [lembreteAtividadeId, setLembreteAtividadeId] = useState(() => revisaoInicial?.atividadeId || null)
  const [lembreteTitulo, setLembreteTitulo] = useState(() => revisaoInicial?.titulo || '')
  const [horaAtual, setHoraAtual] = useState(0)
  const [textoApresentacao, setTextoApresentacao] = useState('')
  const [visualApresentacao, setVisualApresentacao] = useState('voz')
  const [segmentoAtual, setSegmentoAtual] = useState(0)
  const [apresentacaoConcluida, setApresentacaoConcluida] = useState(false)
  const [apresentacaoAguardandoInteracao, setApresentacaoAguardandoInteracao] = useState(false)
  const videoRef = useRef(null)
  const videoPreviewRef = useRef(null)
  const landmarkerRef = useRef(null)
  const reconhecimentoVozRef = useRef(null)
  const permissaoMicrofoneRef = useRef(false)
  const solicitandoMicrofoneRef = useRef(false)
  const reiniciarVozRef = useRef(true)
  const narracaoAtivaRef = useRef(false)
  const sequenciaApresentacaoRef = useRef(0)
  const temporizadorTextoRef = useRef(null)
  const temporizadorAvancoRef = useRef(null)
  const temporizadorInicioRef = useRef(null)
  const temporizadorReinicioVozRef = useRef(null)
  const ultimoGestoRef = useRef({ nome: '', tempo: 0 })
  const posicaoAnteriorRef = useRef(null)
  const apontamentoRef = useRef({ indice: -1, inicio: 0, confirmado: false })
  const selecionarOpcaoRef = useRef(null)
  const navegarRef = useRef(null)
  const enviarIARef = useRef(null)
  const interpretarComandoRef = useRef(null)
  const abrirAtividadeRef = useRef(null)
  const cameraStreamRef = useRef(null)
  const painelAtividadeRef = useRef(null)
  const opcoesRespostaRefs = useRef([])
  const paginaAtualRef = useRef(pagina)
  const opcoesAtuaisRef = useRef([])
  const aguardandoRespostaRef = useRef(false)

  const falar = useCallback((texto, aoTerminar) => {
    if (!('speechSynthesis' in window)) {
      aoTerminar?.()
      return
    }
    window.speechSynthesis.cancel()
    narracaoAtivaRef.current = true
    if (reconhecimentoVozRef.current) {
      try { reconhecimentoVozRef.current.stop() } catch {}
    }
    const fala = new SpeechSynthesisUtterance(texto)
    fala.lang = 'pt-BR'
    fala.rate = 0.95
    const retomarVoz = () => {
      narracaoAtivaRef.current = false
      aoTerminar?.()
      if (reiniciarVozRef.current && reconhecimentoVozRef.current) {
        window.setTimeout(() => {
          try { reconhecimentoVozRef.current?.start() } catch {}
        }, 300)
      }
    }
    fala.onend = retomarVoz
    fala.onerror = retomarVoz
    window.speechSynthesis.speak(fala)
  }, [])

  const anunciarPergunta = useCallback((etapa) => {
    setPerguntaFalando(true)
    setAguardandoResposta(false)
    aguardandoRespostaRef.current = false
    falar(`Pergunta: ${etapa.pergunta} Escolha uma das quatro respostas apontando o dedo ou dizendo o número da opção.`, () => {
      setPerguntaFalando(false)
      setAguardandoResposta(true)
      aguardandoRespostaRef.current = true
    })
  }, [falar])

  useEffect(() => {
    window.localStorage.setItem('lins-progresso', JSON.stringify(progresso))
  }, [progresso])

  useEffect(() => {
    if (!lembreteAte || !lembreteAtividadeId) {
      window.localStorage.removeItem(CHAVE_REVISAO)
      return
    }
    window.localStorage.setItem(CHAVE_REVISAO, JSON.stringify({
      ate: lembreteAte,
      intervalo: lembreteIntervalo,
      atividadeId: lembreteAtividadeId,
      titulo: lembreteTitulo,
    }))
  }, [lembreteAte, lembreteIntervalo, lembreteAtividadeId, lembreteTitulo])

  useEffect(() => {
    if (!lembreteAte) return
    const temporizador = window.setTimeout(() => {
      setLembreteDisparado(true)
      falar(`Chegou a hora de revisar ${lembreteTitulo || 'a atividade'}. Vamos refazer juntos?`)
    }, Math.max(0, lembreteAte - Date.now()))
    return () => window.clearTimeout(temporizador)
  }, [lembreteAte, lembreteTitulo, falar])

  useEffect(() => {
    if (!lembreteAte || lembreteDisparado) return
    const temporizador = window.setInterval(() => setHoraAtual(Date.now()), 1000)
    return () => window.clearInterval(temporizador)
  }, [lembreteAte, lembreteDisparado])

  const selecionarOpcao = useCallback((indice) => {
    if (!aguardandoRespostaRef.current) return
    const etapa = atividadeAtual?.etapas[etapaAtual]
    const opcao = etapa?.opcoes?.[indice]
    if (!etapa || !opcao) return
    setAguardandoResposta(false)
    aguardandoRespostaRef.current = false
    setIaMensagem('')
    setOpcaoSelecionada(indice)
    setResposta(opcao.texto)
    const retornoInicial = opcao.correta
      ? `Resposta correta. ${etapa.dica}`
      : `Essa opção não está correta. ${etapa.dica}`
    setFeedback(retornoInicial)
    setHistorico((atual) => [...atual, { origem: 'estudante', texto: opcao.texto }])
    falar(retornoInicial)
    if (!IA_LOCAL_ATIVADA) {
      setIaAtiva(false)
      return
    }
    setIaAtiva(true)
    setIaMensagem('A IA está preparando o feedback...')

    const contexto = {
      pagina: 'atividade',
      disciplina: disciplinaSelecionada?.nome || null,
      atividade: atividadeAtual?.titulo || null,
      etapa: etapa.nome,
      pergunta: etapa.pergunta,
      respostaDoEstudante: opcao.texto,
      respostaCorreta: opcao.correta,
    }

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.2',
        stream: false,
        messages: [
          {
            role: 'system',
            content: 'Você é o tutor educativo LINS. Responda em português brasileiro. Reconheça brevemente o acerto ou explique por que a opção está incorreta, apresente a ideia correta e mantenha o foco em compreensão. Conheça este contexto: ' + JSON.stringify(contexto),
          },
          {
            role: 'user',
            content: opcao.correta
              ? 'O estudante escolheu esta opção correta. Explique por que ela está certa e incentive a próxima etapa.'
              : 'O estudante escolheu uma opção incorreta. Explique o raciocínio necessário sem apenas repetir a resposta.',
          },
        ],
      }),
    })
      .then(async (respostaRede) => {
        if (!respostaRede.ok) throw new Error('Modelo indisponível')
        const dados = await respostaRede.json()
        const texto = dados.message?.content?.trim()
        if (!texto) throw new Error('Resposta vazia')
        setFeedback(texto)
        setIaMensagem('')
        setHistorico((atual) => [...atual, { origem: 'lins', texto }])
        falar(texto)
      })
      .catch(() => {
        setIaMensagem('')
      })
      .finally(() => setIaAtiva(false))
  }, [atividadeAtual, etapaAtual, disciplinaSelecionada, falar])

  useEffect(() => {
    paginaAtualRef.current = pagina
    opcoesAtuaisRef.current = atividadeAtual?.etapas[etapaAtual]?.opcoes || []
    selecionarOpcaoRef.current = selecionarOpcao
    posicaoAnteriorRef.current = null
    ultimoGestoRef.current = { nome: '', tempo: 0 }
    apontamentoRef.current = { indice: -1, inicio: 0, confirmado: false }
  }, [pagina, atividadeAtual, etapaAtual, selecionarOpcao])

  const concluirEtapa = useCallback(() => {
    if (!atividadeAtual || !resposta.trim()) return
    const etapa = atividadeAtual.etapas[etapaAtual]
    const resultado = avaliarResposta(resposta, etapa)
    const retorno = resultado.correto
      ? `Resposta correta. ${etapa.dica}`
      : `Vamos revisar essa ideia. ${etapa.dica}`
    setFeedback(retorno)
    if (resultado.correto) {
      setHistorico((atual) => [...atual, { origem: 'lins', texto: retorno }])
    }
    falar(retorno)
  }, [atividadeAtual, resposta, etapaAtual, falar])

  const avancarEtapa = useCallback(() => {
    setOpcaoApontada(-1)
    setOpcaoSelecionada(-1)
    setProgressoApontamento(0)
    apontamentoRef.current = { indice: -1, inicio: 0, confirmado: false }
    if (etapaAtual < 2) {
      const proximaEtapa = etapaAtual + 1
      setEtapaAtual(proximaEtapa)
      setResposta('')
      setFeedback('')
      setIaMensagem('')
      window.setTimeout(() => anunciarPergunta(atividadeAtual.etapas[proximaEtapa]), 150)
    } else {
      const chave = atividadeAtual.id
      setProgresso((atual) => ({ ...atual, [chave]: 100 }))
      setPagina('conclusao')
      falar('Atividade concluída. Para aprender de verdade, é importante revisar o conteúdo em intervalos. Escolha um lembrete para refazer esta atividade em 10, 20 ou 30 minutos.')
    }
  }, [atividadeAtual, etapaAtual, falar, anunciarPergunta])

  const navegar = useCallback((acao) => {
    if (acao === 'descer') {
      window.scrollBy({ top: 280, behavior: 'smooth' })
      setGestoMensagem('Abaixo')
    } else if (acao === 'subir') {
      window.scrollBy({ top: -280, behavior: 'smooth' })
      setGestoMensagem('Acima')
    } else if (acao === 'voltar') {
      if (atividadeAtual) {
        setAtividadeAtual(null); setEtapaAtual(0); setPagina('disciplina')
      } else if (pagina === 'disciplina') {
        setPagina('inicio'); setDisciplinaSelecionada(null)
      } else if (pagina === 'atividade') {
        setPagina('disciplina')
      }
    } else if (acao === 'selecionar') {
      if (pagina === 'inicio' && disciplinaSelecionada) {
        setPagina('disciplina')
      } else if (pagina === 'disciplina') {
        const lista = atividades[disciplinaSelecionada?.id] || []
        if (lista[0]) abrirAtividadeRef.current?.(lista[0])
      } else if (pagina === 'atividade') {
        if (feedback) avancarEtapa()
        else if (resposta.trim()) concluirEtapa()
        else if (opcaoApontada >= 0) selecionarOpcao(opcaoApontada)
      }
    }
  }, [atividadeAtual, pagina, disciplinaSelecionada, feedback, resposta, opcaoApontada, avancarEtapa, concluirEtapa, selecionarOpcao])

  useEffect(() => {
    navegarRef.current = navegar
  }, [navegar])

  const interpretarComando = useCallback((textoOriginal) => {
    const texto = textoOriginal.toLowerCase()
    const comandoMateria = interpretarComandoMateria(texto)
    if (pagina !== 'atividade' && comandoMateria) {
      const materia = disciplinas.find((item) => item.id === comandoMateria.id)
      const listaAtividades = atividades[comandoMateria.id] || []
      if (comandoMateria.iniciarAtividade && listaAtividades[0]) {
        setDisciplinaSelecionada(materia)
        abrirAtividadeRef.current?.(listaAtividades[0])
      } else if (pagina === 'disciplina' && disciplinaSelecionada?.id === comandoMateria.id && comandoMateria.abrir) {
        navegar('selecionar')
      } else {
        setDisciplinaSelecionada(materia)
        setPagina('disciplina')
        falar(`${materia.nome} selecionada.`)
      }
    } else if (pagina === 'atividade' && (texto.includes('avaliar') || texto.includes('corrigir'))) {
      concluirEtapa()
    } else if (pagina === 'atividade' && feedback && (texto.includes('próxima') || texto.includes('proxima') || texto.includes('continuar'))) {
      avancarEtapa()
    } else if (pagina === 'atividade' && atividadeAtual && !texto.includes('dica') && !texto.includes('explicar') && !texto.includes('voltar')) {
      if (aguardandoRespostaRef.current) {
        const opcoes = atividadeAtual.etapas[etapaAtual]?.opcoes || []
        const indiceSelecionado = encontrarOpcaoPorFala(texto, opcoes.map((opcao) => opcao.texto))
        if (indiceSelecionado >= 0) {
          selecionarOpcao(indiceSelecionado)
        } else {
          setResposta(textoOriginal)
          setOpcaoSelecionada(-1)
        }
      } else {
        setResposta(textoOriginal)
      }
    } else if (pagina === 'apresentacao' && (texto.includes('começar') || texto.includes('comecar') || texto.includes('entrar'))) {
      setPagina('inicio')
    } else if (texto.includes('abaixa') || texto.includes('desce') || texto.includes('abaixo')) {
      navegar('descer'); falar('Descendo.')
    } else if (texto.includes('sobe') || texto.includes('acima') || texto.includes('cima')) {
      navegar('subir'); falar('Subindo.')
    } else if (texto.includes('voltar') || texto.includes('volta') || texto.includes('início')) {
      navegar('voltar'); falar('Voltando.')
    } else if (texto.includes('selecionar') || texto.includes('abrir conteúdo') || texto.includes('abrir')) {
      navegar('selecionar')
    } else if (texto.includes('dica') && atividadeAtual) {
      const dica = atividadeAtual.etapas[etapaAtual].dica
      setFeedback(`Dica: ${dica}`)
      falar(dica)
    } else if (texto.includes('explicar') && atividadeAtual) {
      setFeedback(`A explicação desta etapa está no conteúdo: ${atividadeAtual.resumo}`)
      falar(atividadeAtual.resumo)
    } else {
      enviarIARef.current?.(textoOriginal)
    }
  }, [pagina, atividadeAtual, etapaAtual, disciplinaSelecionada?.id, feedback, navegar, falar, concluirEtapa, avancarEtapa, selecionarOpcao])

  useEffect(() => {
    interpretarComandoRef.current = interpretarComando
  }, [interpretarComando])

  const iniciarVoz = useCallback(async () => {
    if (!permissaoMicrofoneRef.current) {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicrofoneEstado('Microfone indisponível')
        return
      }
      if (solicitandoMicrofoneRef.current) return

      solicitandoMicrofoneRef.current = true
      reiniciarVozRef.current = true
      setMicrofoneEstado('Solicitando permissão do microfone')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach((faixa) => faixa.stop())
        permissaoMicrofoneRef.current = true
      } catch (erro) {
        reiniciarVozRef.current = false
        setVozAtiva(false)
        setMicrofoneEstado(mensagemErroMicrofone(erro))
        return
      } finally {
        solicitandoMicrofoneRef.current = false
      }
    }

    const Reconhecimento = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Reconhecimento) {
      setVozAtiva(false)
      setMicrofoneEstado('Microfone autorizado, mas reconhecimento de voz indisponível neste navegador')
      return
    }

    let reconhecimento = reconhecimentoVozRef.current
    if (!reconhecimento) {
      const novaReconhecimento = new Reconhecimento()
      novaReconhecimento.lang = 'pt-BR'
      novaReconhecimento.continuous = true
      novaReconhecimento.interimResults = false
      novaReconhecimento.onstart = () => {
        setVozAtiva(true)
        setMicrofoneEstado('Ouvindo continuamente')
      }
      novaReconhecimento.onend = () => {
        setVozAtiva(false)
        if (!reiniciarVozRef.current || narracaoAtivaRef.current) return
        setMicrofoneEstado('Reconectando ao microfone')
        window.clearTimeout(temporizadorReinicioVozRef.current)
        temporizadorReinicioVozRef.current = window.setTimeout(() => {
          if (!reiniciarVozRef.current || narracaoAtivaRef.current) return
          try {
            novaReconhecimento.start()
          } catch (erro) {
            if (erro?.name !== 'InvalidStateError') {
              setMicrofoneEstado('Falha ao reiniciar o reconhecimento de voz')
            }
          }
        }, 500)
      }
      novaReconhecimento.onerror = (evento) => {
        setVozAtiva(false)
        if (evento.error === 'not-allowed' || evento.error === 'service-not-allowed') {
          reiniciarVozRef.current = false
          setMicrofoneEstado('Permissão do microfone negada')
        } else if (evento.error === 'audio-capture') {
          reiniciarVozRef.current = false
          setMicrofoneEstado('Microfone indisponível')
        } else if (evento.error === 'network') {
          setMicrofoneEstado('Reconhecimento de voz sem conexão')
        } else {
          setMicrofoneEstado('Aguardando fala')
        }
      }
      novaReconhecimento.onresult = (evento) => {
        if (narracaoAtivaRef.current) return
        for (const texto of extrairTranscricoesFinais(evento)) {
          setHistorico((atual) => [...atual, { origem: 'estudante', texto }])
          interpretarComandoRef.current?.(texto)
        }
      }
      reconhecimento = novaReconhecimento
      reconhecimentoVozRef.current = novaReconhecimento
    }

    window.clearTimeout(temporizadorReinicioVozRef.current)
    try {
      reconhecimento.start()
    } catch (erro) {
      if (erro?.name !== 'InvalidStateError') {
        setMicrofoneEstado('Não foi possível iniciar o reconhecimento de voz')
      }
    }
  }, [])

  const executarApresentacao = useCallback(() => {
    if (!('speechSynthesis' in window)) {
      setTextoApresentacao(segmentosApresentacao.map((segmento) => segmento.texto).join(' '))
      setApresentacaoConcluida(true)
      setVisualApresentacao('')
      return
    }

    const sequencia = ++sequenciaApresentacaoRef.current
    window.clearInterval(temporizadorTextoRef.current)
    window.clearTimeout(temporizadorAvancoRef.current)
    window.clearTimeout(temporizadorInicioRef.current)
    window.speechSynthesis.cancel()
    narracaoAtivaRef.current = true
    if (reconhecimentoVozRef.current) {
      try { reconhecimentoVozRef.current.stop() } catch {}
    }
    setTextoApresentacao('')
    setSegmentoAtual(0)
    setVisualApresentacao(segmentosApresentacao[0].visual)
    setApresentacaoConcluida(false)
    setApresentacaoAguardandoInteracao(false)

    const aguardarInteracao = () => {
      if (sequencia !== sequenciaApresentacaoRef.current) return
      sequenciaApresentacaoRef.current += 1
      window.clearInterval(temporizadorTextoRef.current)
      window.clearTimeout(temporizadorAvancoRef.current)
      window.speechSynthesis.cancel()
      narracaoAtivaRef.current = false
      setTextoApresentacao('Toque no botão para ativar o áudio e continuar a apresentação.')
      setApresentacaoAguardandoInteracao(true)
    }

    const terminar = () => {
      if (sequencia !== sequenciaApresentacaoRef.current) return
      window.clearTimeout(temporizadorInicioRef.current)
      narracaoAtivaRef.current = false
      setVisualApresentacao('')
      setApresentacaoConcluida(true)
      setApresentacaoAguardandoInteracao(false)
      if (reiniciarVozRef.current && reconhecimentoVozRef.current) {
        window.setTimeout(() => {
          try { reconhecimentoVozRef.current?.start() } catch {}
        }, 300)
      }
    }

    const narrarSegmento = (indice) => {
      if (sequencia !== sequenciaApresentacaoRef.current) return
      if (indice >= segmentosApresentacao.length) {
        terminar()
        return
      }

      const segmento = segmentosApresentacao[indice]
      const fala = new SpeechSynthesisUtterance(segmento.texto)
      fala.lang = 'pt-BR'
      fala.rate = 0.95
      let limiteVisivel = 0
      let recebeuLimiteDePalavra = false
      setSegmentoAtual(indice)
      setTextoApresentacao('')
      setVisualApresentacao(segmento.visual)

      fala.onstart = () => {
        if (sequencia !== sequenciaApresentacaoRef.current) return
        window.clearTimeout(temporizadorInicioRef.current)
        window.clearInterval(temporizadorTextoRef.current)
        temporizadorTextoRef.current = window.setInterval(() => {
          if (recebeuLimiteDePalavra) return
          limiteVisivel = Math.min(segmento.texto.length, limiteVisivel + 1)
          setTextoApresentacao(segmento.texto.slice(0, limiteVisivel))
        }, 58)
      }
      fala.onboundary = (evento) => {
        if (sequencia !== sequenciaApresentacaoRef.current || !Number.isInteger(evento.charIndex)) return
        recebeuLimiteDePalavra = true
        window.clearInterval(temporizadorTextoRef.current)
        const resto = segmento.texto.slice(evento.charIndex)
        const palavra = resto.match(/^\S+/)?.[0] || ''
        limiteVisivel = Math.max(limiteVisivel, evento.charIndex + (evento.charLength || palavra.length))
        setTextoApresentacao(segmento.texto.slice(0, limiteVisivel))
      }
      fala.onend = () => {
        if (sequencia !== sequenciaApresentacaoRef.current) return
        window.clearInterval(temporizadorTextoRef.current)
        setTextoApresentacao(segmento.texto)
        temporizadorAvancoRef.current = window.setTimeout(() => narrarSegmento(indice + 1), 450)
      }
      fala.onerror = () => {
        if (sequencia !== sequenciaApresentacaoRef.current) return
        window.clearTimeout(temporizadorInicioRef.current)
        if (indice === 0) {
          aguardarInteracao()
          return
        }
        setTextoApresentacao(segmento.texto)
        terminar()
      }
      if (indice === 0) {
        temporizadorInicioRef.current = window.setTimeout(() => {
          if (sequencia !== sequenciaApresentacaoRef.current || !narracaoAtivaRef.current) return
          aguardarInteracao()
        }, 5000)
      }
      window.speechSynthesis.speak(fala)
    }

    narrarSegmento(0)
  }, [])

  const encerrarApresentacao = useCallback(() => {
    sequenciaApresentacaoRef.current += 1
    window.clearInterval(temporizadorTextoRef.current)
    window.clearTimeout(temporizadorAvancoRef.current)
    window.clearTimeout(temporizadorInicioRef.current)
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    narracaoAtivaRef.current = false
    setVisualApresentacao('')
    setApresentacaoConcluida(true)
    iniciarVoz()
    setPagina('inicio')
  }, [iniciarVoz])

  useEffect(() => {
    reiniciarVozRef.current = true
    return () => {
      reiniciarVozRef.current = false
      window.clearTimeout(temporizadorReinicioVozRef.current)
      if (reconhecimentoVozRef.current) {
        try { reconhecimentoVozRef.current.stop() } catch {}
      }
    }
  }, [])

  useEffect(() => {
    const tarefa = window.setTimeout(() => executarApresentacao(), 0)
    return () => window.clearTimeout(tarefa)
  }, [executarApresentacao])

  const enviarIA = useCallback(async (mensagem) => {
    if (!IA_LOCAL_ATIVADA) {
      const texto = 'A IA Ollama está preparada para ser ativada posteriormente. Por enquanto, continue usando a avaliação local e as explicações da atividade.'
      setIaAtiva(false)
      setIaMensagem(texto)
      setFeedback(texto)
      falar(texto)
      return
    }
    setIaAtiva(true)
    setIaMensagem('Conectando ao modelo local...')
    const contexto = {
      pagina,
      disciplina: disciplinaSelecionada?.nome || null,
      atividade: atividadeAtual?.titulo || null,
      etapa: atividadeAtual?.etapas[etapaAtual]?.nome || null,
      resposta,
    }
    try {
      const respostaRede = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3.2',
          stream: false,
          messages: [
            { role: 'system', content: 'Você é o tutor educativo LINS. Responda em português brasileiro, de forma breve, acolhedora e pedagógica. Conheça este contexto: ' + JSON.stringify(contexto) },
            { role: 'user', content: mensagem },
          ],
        }),
      })
      if (!respostaRede.ok) throw new Error('Modelo indisponível')
      const dados = await respostaRede.json()
      const texto = dados.message?.content || 'Não consegui formular uma resposta.'
      setIaMensagem('')
      setFeedback(texto)
      setHistorico((atual) => [...atual, { origem: 'lins', texto }])
      falar(texto)
    } catch {
      const texto = 'O modelo local Ollama não está disponível neste momento. Verifique se o Ollama está aberto e se o modelo llama3.2 está instalado.'
      setIaMensagem(texto)
      setFeedback(texto)
      falar(texto)
    } finally {
      setIaAtiva(false)
    }
  }, [pagina, disciplinaSelecionada, atividadeAtual, etapaAtual, resposta, falar])

  useEffect(() => {
    enviarIARef.current = enviarIA
  }, [enviarIA])

  const iniciarCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setGestoEstado('Nenhuma câmera encontrada')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      cameraStreamRef.current = stream
      if (!videoRef.current) {
        stream.getTracks().forEach((faixa) => faixa.stop())
        return
      }
      videoRef.current.srcObject = stream
      setCameraStream(stream)
      setGestoEstado('Iniciando reconhecimento')
      await videoRef.current.play()
      const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm')
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      })
      landmarkerRef.current = landmarker
      setGestoEstado('Mão não detectada')

      let ultimoQuadro = 0
      const analisar = () => {
        if (!landmarkerRef.current || !videoRef.current) return
        const agora = performance.now()
        if (agora - ultimoQuadro > 100) {
          ultimoQuadro = agora
          const resultado = landmarker.detectForVideo(videoRef.current, agora)
          if (resultado.landmarks?.length) {
            const pontos = resultado.landmarks[0]
            const palma = pontos[9]
            setGestoEstado('Mão reconhecida')
            const indicador = pontos[8]
            const juntaIndicador = pontos[6]
            const polegar = pontos[4]
            const distanciaPinca = Math.hypot(polegar.x - indicador.x, polegar.y - indicador.y)
            const pulso = pontos[0]
            const indicadorEstendido = Math.hypot(indicador.x - pulso.x, indicador.y - pulso.y) >
              Math.hypot(juntaIndicador.x - pulso.x, juntaIndicador.y - pulso.y) * 1.04
            const pontas = [4, 8, 12, 16, 20]
            const juntas = [3, 6, 10, 14, 18]
            const dedosEstendidos = pontas.filter((indicePonta, posicao) => {
              const distanciaPonta = Math.hypot(pontos[indicePonta].x - pulso.x, pontos[indicePonta].y - pulso.y)
              const distanciaJunta = Math.hypot(pontos[juntas[posicao]].x - pulso.x, pontos[juntas[posicao]].y - pulso.y)
              return distanciaPonta > distanciaJunta * 1.08
            }).length
            const palmaAberta = dedosEstendidos >= 4 && distanciaPinca > 0.075
            const emAtividade = paginaAtualRef.current === 'atividade'
            let gesto = !emAtividade
              ? distanciaPinca < 0.045 ? 'selecionar' : palmaAberta ? 'abrir_mao' : ''
              : ''
            const retanguloPainel = painelAtividadeRef.current?.getBoundingClientRect()
            const pontoTela = videoRef.current.videoWidth && retanguloPainel
              ? mapearPontoCameraParaTela({
                  x: indicador.x,
                  y: indicador.y,
                  larguraVideo: videoRef.current.videoWidth,
                  alturaVideo: videoRef.current.videoHeight,
                  retangulo: retanguloPainel,
                })
              : null
            setPontoDedo(pontoTela)

            if (paginaAtualRef.current === 'atividade' && aguardandoRespostaRef.current && opcoesAtuaisRef.current.length === 4 && !palmaAberta) {
              const apontando = indicadorEstendido && distanciaPinca >= 0.045
              const indice = apontando && pontoTela
                ? encontrarOpcaoPorPonto(
                    pontoTela,
                    opcoesRespostaRefs.current.map((opcao) => opcao?.getBoundingClientRect() || null),
                    40,
                  )
                : -1
              if (indice >= 0) {
                if (apontamentoRef.current.indice !== indice) {
                  apontamentoRef.current = { indice, inicio: agora, confirmado: false }
                  setOpcaoApontada(indice)
                  setProgressoApontamento(0)
                } else if (!apontamentoRef.current.confirmado) {
                  const progresso = Math.min(100, ((agora - apontamentoRef.current.inicio) / 1400) * 100)
                  setProgressoApontamento(progresso)
                  if (progresso >= 100) {
                    apontamentoRef.current.confirmado = true
                    selecionarOpcaoRef.current?.(indice)
                    setGestoMensagem('Opção selecionada pela câmera')
                  }
                }
              } else {
                apontamentoRef.current = { indice: -1, inicio: 0, confirmado: false }
                setOpcaoApontada(-1)
                setProgressoApontamento(0)
              }
            } else {
              apontamentoRef.current = { indice: -1, inicio: 0, confirmado: false }
              setOpcaoApontada(-1)
              setProgressoApontamento(0)
              if (!emAtividade && !palmaAberta) {
                const anterior = posicaoAnteriorRef.current
                if (anterior) {
                  const dx = palma.x - anterior.x
                  const dy = palma.y - anterior.y
                  if (Math.abs(dy) > 0.09 && Math.abs(dy) > Math.abs(dx)) gesto = dy > 0 ? 'descer' : 'subir'
                  else if (Math.abs(dx) > 0.09) gesto = dx > 0 ? 'direita' : 'esquerda'
                }
              }
            }

            const acaoGesto = mapearAcaoGesto(gesto, paginaAtualRef.current)
            if (gesto && acaoGesto) {
              const ultimo = ultimoGestoRef.current
              if (ultimo.nome !== gesto || agora - ultimo.tempo > 1800) {
                ultimoGestoRef.current = { nome: gesto, tempo: agora }
                setGestoMensagem(gesto === 'selecionar' ? 'Pinça: continuar' : gesto === 'abrir_mao' ? 'Mão aberta: voltar' : `Movimento: ${gesto}`)
                navegarRef.current?.(acaoGesto)
              }
            }
            posicaoAnteriorRef.current = { x: palma.x, y: palma.y }
          } else {
            setPontoDedo(null)
            posicaoAnteriorRef.current = null
            apontamentoRef.current = { indice: -1, inicio: 0, confirmado: false }
            setOpcaoApontada(-1)
            setProgressoApontamento(0)
            setGestoEstado('Mão não detectada')
          }
        }
        requestAnimationFrame(analisar)
      }
      analisar()
    } catch (erro) {
      cameraStreamRef.current?.getTracks().forEach((faixa) => faixa.stop())
      cameraStreamRef.current = null
      if (erro?.name === 'NotFoundError' || erro?.name === 'DevicesNotFoundError') {
        setCameraStream(null)
        setGestoEstado('Nenhuma câmera encontrada')
      } else if (erro?.name === 'NotAllowedError' || erro?.name === 'PermissionDeniedError') {
        setCameraStream(null)
        setGestoEstado('Permissão da câmera negada')
      } else {
        setGestoEstado('Falha ao iniciar reconhecimento')
      }
    }
  }, [])

  useEffect(() => {
    const videoElement = videoRef.current
    const tarefa = window.setTimeout(() => iniciarCamera(), 0)
    return () => {
      window.clearTimeout(tarefa)
      if (videoElement?.srcObject) {
        videoElement.srcObject.getTracks().forEach((faixa) => faixa.stop())
        videoElement.srcObject = null
      }
    }
  }, [iniciarCamera])

  useEffect(() => {
    if (pagina !== 'atividade' || !cameraStream || !videoPreviewRef.current) return
    const video = videoPreviewRef.current
    video.srcObject = cameraStream
    video.play().catch(() => setGestoEstado('Não foi possível exibir a câmera'))
    return () => { video.srcObject = null }
  }, [pagina, cameraStream])

  const selecionarDisciplina = (disciplina) => {
    setDisciplinaSelecionada(disciplina)
    setPagina('disciplina')
  }

  const abrirAtividade = useCallback((atividade) => {
    if (lembreteAtividadeId === atividade.id) {
      setLembreteAte(null)
      setLembreteIntervalo(null)
      setLembreteAtividadeId(null)
      setLembreteTitulo('')
      setLembreteDisparado(false)
    }
    setAtividadeAtual(atividade)
    setEtapaAtual(0)
    setResposta('')
    setFeedback('')
    setIaMensagem('')
    setOpcaoApontada(-1)
    setOpcaoSelecionada(-1)
    setPerguntaFalando(false)
    setAguardandoResposta(false)
    aguardandoRespostaRef.current = false
    apontamentoRef.current = { indice: -1, inicio: 0, confirmado: false }
    setPagina('atividade')
    falar(`Vamos estudar ${atividade.titulo}. ${atividade.resumo}`, () => {
      window.setTimeout(() => anunciarPergunta(atividade.etapas[0]), 300)
    })
  }, [lembreteAtividadeId, falar, anunciarPergunta])

  useEffect(() => {
    abrirAtividadeRef.current = abrirAtividade
  }, [abrirAtividade])

  const agendarRevisao = (minutos) => {
    setLembreteAte(Date.now() + minutos * 60 * 1000)
    setLembreteIntervalo(minutos)
    setLembreteAtividadeId(atividadeAtual.id)
    setLembreteTitulo(atividadeAtual.titulo)
    setLembreteDisparado(false)
    setHoraAtual(Date.now())
    falar(`Combinado. Vou avisar você em ${minutos} minutos para revisar ${atividadeAtual.titulo}. Mantenha o LINS aberto para receber o lembrete.`)
  }

  const segundosParaRevisao = lembreteAte ? Math.max(0, Math.ceil((lembreteAte - horaAtual) / 1000)) : 0
  const tempoRevisao = `${Math.floor(segundosParaRevisao / 60)}:${String(segundosParaRevisao % 60).padStart(2, '0')}`
  const estadoDisciplina = disciplinaSelecionada && (disciplinaSelecionada.id === 'python' || disciplinaSelecionada.id === 'matematica')

  return (
    <div className="aplicativo">
      <video ref={videoRef} className="camera-video" muted playsInline />
      {pagina !== 'apresentacao' && pagina !== 'atividade' && pagina !== 'conclusao' && (
        <aside className="barra-lateral">
          <nav className="navegacao">
            <button className={pagina === 'inicio' ? 'ativo' : ''} onClick={() => setPagina('inicio')}><span>⌂</span><small>Início</small></button>
          </nav>
          <div className="avatar-mini" aria-label="Assistente de inteligência artificial">IA</div>
        </aside>
      )}

      <main className={`conteudo ${pagina === 'apresentacao' ? 'conteudo-apresentacao' : ''} ${pagina === 'atividade' ? 'conteudo-atividade' : ''} ${pagina === 'conclusao' ? 'conteudo-conclusao' : ''}`}>
        {pagina !== 'apresentacao' && pagina !== 'atividade' && pagina !== 'conclusao' && (
          <header className="cabecalho">
            <div>
              <p className="saudacao">Espaço de aprendizagem</p>
              <h1>{pagina === 'inicio' ? 'O que vamos aprender hoje?' : pagina === 'disciplina' ? disciplinaSelecionada.nome : atividadeAtual?.titulo || 'LINS'}</h1>
            </div>
            <div className="indicadores">
              <button className={`indicador ${vozAtiva ? 'ativo' : ''}`} onClick={iniciarVoz}><span>♩</span><div><small>Voz</small><strong>{microfoneEstado}</strong></div></button>
              <button className="indicador" onClick={iniciarCamera}><span>◉</span><div><small>Gestos</small><strong>{gestoEstado}</strong></div></button>
            </div>
          </header>
        )}

        {pagina === 'apresentacao' && (
          <section className="tela-apresentacao">
            <div className={`palco-apresentacao ${visualApresentacao ? `visual-${visualApresentacao}` : ''}`}>
              {visualApresentacao && <IlustracaoApresentacao tipo={visualApresentacao} />}
            </div>
            <div className="legenda-apresentacao">
              <div className="progresso-apresentacao" aria-label={`Frase ${Math.min(segmentoAtual + 1, segmentosApresentacao.length)} de ${segmentosApresentacao.length}`}>
                {segmentosApresentacao.map((segmento, indice) => (
                  <span key={segmento.visual} className={indice <= segmentoAtual ? 'percorrida' : ''} />
                ))}
              </div>
              <p className="texto-narrado" aria-live="polite">
                {textoApresentacao}
                {!apresentacaoConcluida && !apresentacaoAguardandoInteracao && <span className="cursor-narracao" aria-hidden="true" />}
              </p>
              {(apresentacaoConcluida || apresentacaoAguardandoInteracao) && (
                <div className="acoes-apresentacao">
                  <button className="botao-ouvir" onClick={executarApresentacao}>
                    {apresentacaoAguardandoInteracao ? 'Ativar áudio e continuar' : 'Ouvir novamente'}
                  </button>
                  <button className="botao-entrar" onClick={encerrarApresentacao}>Entrar no LINS</button>
                </div>
              )}
            </div>
          </section>
        )}

        {pagina === 'inicio' && (
          <section className="pagina-inicio">
            <div className="boas-vindas">
              <svg className="linhas-boas-vindas" viewBox="0 0 520 180" preserveAspectRatio="none" aria-hidden="true">
                <path d="M75-20C15 35 45 115 120 190M260-20C180 35 205 125 300 190M-15 20C120 60 290 80 535 190M-20 68C130 100 310 120 535 225" />
              </svg>
              <div>
                <span className="tag">Aprenda no seu ritmo</span>
                <h2>Escolha uma disciplina</h2>
                <p>Python e Matemática oferecem atividades completas. Você pode navegar por voz ou gestos.</p>
              </div>
              <button className="marca marca-destaque" onClick={() => { setPagina('inicio'); setDisciplinaSelecionada(null); setAtividadeAtual(null) }} aria-label="Página inicial LINS">
                <span className="marca-icone">
                  <svg viewBox="0 0 40 40" aria-hidden="true">
                    <path d="M13 8v23h16" />
                  </svg>
                </span>
                <span>LINS</span>
              </button>
            </div>
            <div className="grade-disciplinas">
              {disciplinas.map((disciplina) => (
                <button
                  key={disciplina.id}
                  className={`cartao-disciplina ${disciplinaSelecionada?.id === disciplina.id ? 'selecionada' : ''}`}
                  onClick={() => selecionarDisciplina(disciplina)}
                  style={{ '--cor-disciplina': disciplina.cor }}
                >
                  <span className="codigo-disciplina">{disciplina.codigo}</span>
                  <span className="icone-disciplina"><IlustracaoMateria materia={disciplina.id} /></span>
                  <strong>{disciplina.nome}</strong>
                  <small>{disciplina.descricao}</small>
                  <span className="quantidade">{disciplina.atividades ? `${disciplina.atividades} atividades` : 'Em preparação'}</span>
                </button>
              ))}
            </div>
            {gestoMensagem && <div className="notificacao-gesto">Gesto identificado: {gestoMensagem}</div>}
          </section>
        )}

        {pagina === 'disciplina' && disciplinaSelecionada && (
          <section className="pagina-disciplina">
            <button className="voltar" onClick={() => setPagina('inicio')}>← Todas as disciplinas</button>
            <div className="titulo-disciplina" style={{ '--cor-disciplina': disciplinaSelecionada.cor }}>
              <span className="codigo-grande">{disciplinaSelecionada.codigo}</span>
              <div><p>Disciplina</p><h2>{disciplinaSelecionada.nome}</h2><span>{disciplinaSelecionada.descricao}</span></div>
            </div>
            {estadoDisciplina ? (
              <div className="lista-atividades">
                {atividades[disciplinaSelecionada.id].map((atividade, indice) => (
                  <article className={`cartao-atividade ${lembreteAtividadeId === atividade.id && lembreteAte && !lembreteDisparado ? 'revisao-aguardando' : ''}`} key={atividade.id}>
                    <div className="numero-atividade">{String(indice + 1).padStart(2, '0')}</div>
                    <div className="dados-atividade">
                      <div className="metadados"><span>{atividade.nivel}</span><span>{atividade.duracao}</span></div>
                      <h3>{atividade.titulo}</h3>
                      <p>{atividade.resumo}</p>
                      <div className="progresso-linha"><span style={{ width: `${progresso[atividade.id] || 0}%` }} /></div>
                    </div>
                    <button
                      disabled={lembreteAtividadeId === atividade.id && Boolean(lembreteAte) && !lembreteDisparado}
                      onClick={() => abrirAtividade(atividade)}
                    >
                      {lembreteAtividadeId === atividade.id && lembreteAte
                        ? lembreteDisparado ? 'Refazer agora' : `Revisão em ${tempoRevisao}`
                        : 'Iniciar'}
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="sem-atividade">
                <span>· · ·</span>
                <h3>Conteúdos em preparação</h3>
                <p>{disciplinaSelecionada.nome} está organizada para receber novos conteúdos completos.</p>
                <button onClick={() => setPagina('inicio')}>Voltar às disciplinas</button>
              </div>
            )}
          </section>
        )}

        {pagina === 'atividade' && atividadeAtual && (
          <section className="pagina-atividade">
            <button className="voltar" onClick={() => setPagina('disciplina')}>← Conteúdos de {disciplinaSelecionada.nome}</button>
            <div className="painel-atividade" ref={painelAtividadeRef}>
              {cameraStream && <video ref={videoPreviewRef} className="video-camera-painel" muted playsInline />}
              <aside className="painel-informacoes">
                <span className="etiqueta">{disciplinaSelecionada.nome}</span>
                <h2>{atividadeAtual.titulo}</h2>
                <div className="etapas">
                  {atividadeAtual.etapas.map((etapa, indice) => (
                    <div key={etapa.nome} className={indice === etapaAtual ? 'atual' : indice < etapaAtual ? 'concluida' : ''}>
                      <span>{indice < etapaAtual ? '✓' : indice + 1}</span>
                      <small>{etapa.nome}</small>
                    </div>
                  ))}
                </div>
                <div className="progresso-circular" style={{ '--progresso': `${((etapaAtual + 1) / 3) * 360}deg` }}>
                  <span>{etapaAtual + 1}/3</span>
                </div>
              </aside>
              <div className={`painel-aprendizado ${feedback ? 'feedback-visivel' : ''}`}>
                <div className="cabecalho-etapa">
                  <strong>Etapa {etapaAtual + 1} de 3</strong>
                  {!vozAtiva && ['Microfone autorizado, mas reconhecimento de voz indisponível neste navegador', 'Permissão do microfone negada', 'Microfone indisponível', 'Reconhecimento de voz sem conexão', 'Não foi possível iniciar o reconhecimento de voz', 'Não foi possível acessar o microfone'].includes(microfoneEstado) && (
                    <small className="aviso-voz" role="status">Voz: {microfoneEstado}</small>
                  )}
                </div>
                {etapaAtual === 0 && (
                  <details className="conteudo-explicacao">
                    <summary>Ver explicação</summary>
                    <p>{atividadeAtual.resumo}</p>
                    <pre>{atividadeAtual.exemplo}</pre>
                  </details>
                )}
                {historico.length > 0 && <div className="historico-atividade">{historico.length} interação{historico.length === 1 ? '' : 'es'} nesta sessão</div>}
                <h3>{atividadeAtual.etapas[etapaAtual].pergunta}</h3>
                {opcaoSelecionada === -1 && !feedback && (
                  <div className="camera-interacao">
                    {cameraStream ? (
                      <div className="camera-instrucao">
                        <strong>{perguntaFalando ? 'O LINS está perguntando' : aguardandoResposta ? 'Aponte ou diga A, B, C ou D' : 'Preparando a pergunta'}</strong>
                        <small>{perguntaFalando ? 'Responda depois que a pergunta terminar.' : 'Segure o dedo sobre um balão por 1,4 segundo.'}</small>
                      </div>
                    ) : (
                      <div className="camera-indisponivel">
                        <strong>Câmera indisponível</strong>
                        <small>Você ainda pode responder por voz ou toque.</small>
                        <button onClick={iniciarCamera}>Tentar abrir câmera</button>
                      </div>
                    )}
                  </div>
                )}
                {resposta && opcaoSelecionada === -1 && <div className="resposta-reconhecida recebida" aria-live="polite">Resposta reconhecida: {resposta}</div>}
                {feedback && <div className="feedback">{feedback}</div>}
                {iaMensagem && <div className="feedback">{iaMensagem}</div>}
                {(IA_LOCAL_ATIVADA || (resposta && opcaoSelecionada === -1) || feedback) && (
                  <div className="acoes-resposta">
                    {IA_LOCAL_ATIVADA && <button className="botao-secundario" disabled={iaAtiva} onClick={() => enviarIA('Explique a dúvida do estudante nesta etapa e dê uma dica.')}>{iaAtiva ? 'Consultando...' : 'Perguntar à IA'}</button>}
                    {resposta && opcaoSelecionada === -1 && <button className="botao-primario" onClick={concluirEtapa}>Avaliar resposta</button>}
                    {feedback && <button className="botao-avancar" onClick={avancarEtapa}>{etapaAtual === 2 ? 'Concluir atividade' : 'Próxima etapa'} →</button>}
                  </div>
                )}
              </div>
              {opcaoSelecionada === -1 && !feedback && (
                <div className="opcoes-resposta" aria-label="Balões de resposta">
                  {atividadeAtual.etapas[etapaAtual].opcoes.map((opcao, indice) => (
                    <button
                      key={opcao.texto}
                      ref={(elemento) => { opcoesRespostaRefs.current[indice] = elemento }}
                      className={`opcao-resposta ${opcaoApontada === indice ? 'apontada' : ''}`}
                      style={{ '--progresso-apontamento': `${opcaoApontada === indice ? progressoApontamento : 0}%` }}
                      onClick={() => selecionarOpcao(indice)}
                      aria-pressed={opcaoSelecionada === indice}
                    >
                      <span className="numero-opcao">{String.fromCharCode(65 + indice)}</span>
                      <span>{opcao.texto}</span>
                    </button>
                  ))}
                </div>
              )}
              {pontoDedo && cameraStream && aguardandoResposta && opcaoSelecionada === -1 && (
                <div
                  className={`marcador-dedo ${aguardandoResposta ? 'marcador-dedo-ativo' : ''}`}
                  style={{ left: `${pontoDedo.x}px`, top: `${pontoDedo.y}px` }}
                  aria-hidden="true"
                />
              )}
            </div>
          </section>
        )}

        {pagina === 'conclusao' && atividadeAtual && (
          <section className="pagina-conclusao">
            <div className="conclusao-cabecalho">
              <div className="selo-conclusao">✓</div>
              <span className="rotulo-conclusao">ATIVIDADE CONCLUÍDA</span>
              <h1>Mandou bem!</h1>
              <h2>{atividadeAtual.titulo}</h2>
              <p>Você passou pelas três etapas e concluiu esta jornada de aprendizagem.</p>
            </div>
            <div className="resumo-conclusao">
              <div><strong>03</strong><span>etapas concluídas</span></div>
              <div><strong>100%</strong><span>atividade completa</span></div>
            </div>
            <section className="cartao-revisao">
              <div className="revisao-cabecalho">
                <span className="icone-revisao">↻</span>
                <div>
                  <h3>Aprender também é revisar</h3>
                  <p>Para consolidar o que você aprendeu, escolha quando quer refazer esta atividade.</p>
                </div>
              </div>
              <div className="opcoes-lembrete" aria-label="Intervalo para revisão">
                {[10, 20, 30].map((minutos) => (
                  <button
                    key={minutos}
                    className={lembreteIntervalo === minutos ? 'selecionado' : ''}
                    onClick={() => agendarRevisao(minutos)}
                    aria-pressed={lembreteIntervalo === minutos}
                  >
                    <strong>{minutos}</strong>
                    <span>minutos</span>
                  </button>
                ))}
              </div>
              {lembreteAte && !lembreteDisparado && (
                <p className="estado-lembrete" aria-live="polite">
                  Lembrete em <strong>{tempoRevisao}</strong>. Deixe o LINS aberto para receber o aviso.
                </p>
              )}
              {lembreteDisparado && (
                <p className="aviso-revisao" aria-live="polite">Chegou a hora da sua revisão. Que tal refazer a atividade?</p>
              )}
            </section>
            <div className="acoes-conclusao">
              <button
                className="botao-refazer"
                disabled={lembreteAtividadeId === atividadeAtual.id && Boolean(lembreteAte) && !lembreteDisparado}
                onClick={() => {
                  setLembreteAte(null)
                  setLembreteIntervalo(null)
                  setLembreteAtividadeId(null)
                  setLembreteTitulo('')
                  setLembreteDisparado(false)
                  abrirAtividade(atividadeAtual)
                }}
              >
                {lembreteAtividadeId === atividadeAtual.id && lembreteAte && !lembreteDisparado
                  ? `Revisão em ${tempoRevisao}`
                  : 'Refazer atividade agora'}
              </button>
              <button className="botao-conteudos" onClick={() => { setPagina('disciplina'); setAtividadeAtual(null) }}>
                Voltar aos conteúdos
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
