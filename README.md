# Game Asset Forge

Novo recomeço do projeto com foco em um sistema próprio de geração de assets para jogos usando IA como acelerador de pipeline.

## Visão

Este repositório vai evoluir para um conjunto de pipelines capazes de gerar:

- sprites 2D consistentes
- texturas e props
- personagens e referências para 3D
- exportações prontas para engine

A ideia central não é pedir uma sprite sheet pronta para a IA. O sistema vai montar o resultado em etapas, com consistência, validação e exportação final.

## Estrutura Inicial

```text
.
├── README.md
├── docs/
│   ├── architecture.md
│   └── agile-roadmap.md
└── app/
    ├── package.json
    └── src/
        ├── index.js
        ├── cli/
        ├── core/
        ├── pipelines/
        └── presets/
```

## Começo Rápido

```powershell
cd app
npm install
npm run doctor
npm run sprite -- wizard
```

## Estado Atual

O projeto foi reiniciado do zero.

Hoje já existe:

- CLI inicial em Node.js
- provider local genérico
- front-end para criação de planos
- prompt builder
- improve prompt com OpenAI
- manifesto estruturado por execução
- seleção de animação por vez: `idle`, `walk`, `hurt`
- roadmap ágil para programação e gestão

## Documentos

- arquitetura: [docs/architecture.md](docs/architecture.md)
- roadmap ágil: [docs/agile-roadmap.md](docs/agile-roadmap.md)
- spec de pixel art: [docs/pixel-art-spec.md](docs/pixel-art-spec.md)
- logica da sprite sheet: [docs/spritesheet-logic.md](docs/spritesheet-logic.md)
- engenharia de prompt: [docs/prompt-engineering.md](docs/prompt-engineering.md)

## Foco Atual

Vamos focar somente em pixel art na primeira fase.

Status das sprints:

- `Sprint 0`: concluída
- `Sprint 1`: concluída
- `Sprint 2`: quase concluída
- `Sprint 3`: ainda não iniciada de verdade
- `Sprint 4`: ainda não iniciada

Próximos passos recomendados:

1. fechar a Sprint 2 com preview funcionando ponta a ponta
2. iniciar geração real de frames por animação
3. depois validar e montar a sprite sheet final

## Backup do Projeto Antigo

O projeto anterior foi movido para uma pasta de backup fora desta raiz:

`C:\Users\dap_p\OneDrive\Desktop\Projetos\projeto-sprites-backup-20260320-201106`
