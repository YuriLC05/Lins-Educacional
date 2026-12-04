# LINS

Aplicação educacional integrada com navegação por voz, reconhecimento de gestos e inteligência artificial local.

## Executar

```powershell
npm install
npm run dev
```

Acesse a URL exibida pelo Vite. Câmera e microfone exigem acesso local em `localhost` e autorização do navegador.
Para usar a câmera e o microfone em um celular, abra o app por um endereço HTTPS e permita o acesso no navegador.
O reconhecimento de fala tenta manter a escuta contínua pela Web Speech API; o suporte depende do navegador e pode ser limitado no Safari do iPhone. Sem essa API, o app não envia áudio a serviços externos e não consegue transcrever a fala.

## Testar no iPhone pela rede local

1. No computador Windows, execute `npm run ios:setup` para criar certificados locais para o endereço da rede Wi-Fi.
2. Em um terminal, execute `npm run ios:profile`. Ele disponibiliza somente o perfil de confiança do certificado.
3. Conecte o iPhone à mesma rede Wi-Fi e abra no Safari o endereço `http://<IP-DO-COMPUTADOR>:5174/lins-local-ca.mobileconfig`.
4. Instale o perfil baixado em **Ajustes > Perfil Baixado**. Depois, habilite a confiança em **Ajustes > Geral > Sobre > Ajustes de Confiança de Certificados**.
5. Execute `npm run dev:ios` e abra `https://<IP-DO-COMPUTADOR>:5175` no Safari.

O IP usado e as URLs são exibidos por `npm run ios:setup`. O perfil e a chave do servidor ficam em `.local-https/`, ignorada pelo Git; não compartilhe a chave. A configuração serve apenas para teste na rede local. Se o IP mudar, execute `npm run ios:setup` novamente.

## Inteligência artificial local

A integração está preparada para a API compatível com Ollama em `http://localhost:11434/api/chat` e solicita o modelo `llama3.2`.

Neste momento a IA permanece desativada. Para ativá-la posteriormente, configure `VITE_LINS_OLLAMA=1` em um arquivo `.env.local` e mantenha Ollama aberto com o modelo instalado. A avaliação pedagógica local continua funcionando sem dependência externa.

## Recursos

- Interface responsiva para celular, tablet e desktop.
- Página inicial com 12 disciplinas, incluindo conteúdos em preparação.
- Navegação por voz em português brasileiro.
- Síntese de voz.
- Camada AR de tela com câmera frontal, balões e seleção por rastreamento do dedo; gestos de navegação ficam desativados durante as atividades.
- Atividades completas de Python e Matemática.
- Três etapas pedagógicas por atividade.
- Avaliação local das respostas.
- Progresso armazenado durante a sessão.
- Atividades interativas com pergunta narrada, balões de resposta e seleção por voz ou apontamento da mão.

No iPhone, a experiência AR sobrepõe os balões ao vídeo da câmera e acompanha o dedo em coordenadas da tela. Durante as atividades, a mão só seleciona opções ao apontar; voltar e navegar por gestos permanecem fora desse fluxo. A experiência não usa profundidade nem âncoras espaciais 3D; o modo espacial para outros dispositivos poderá ser acrescentado depois.
