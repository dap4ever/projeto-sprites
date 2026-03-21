# Game Asset Forge

Projeto focado em um pipeline proprio para gerar pixel art de personagens com IA, mas com controle tecnico suficiente para virar asset de jogo e nao so imagem solta.

## Visao

O objetivo da fase 1 e fechar um fluxo pratico para personagens em pixel art:

- definir o personagem
- melhorar o prompt quando necessario
- gerar um base sprite
- gerar uma animacao por vez
- montar a sprite sheet final

O produto nao depende de pedir uma sprite sheet pronta. Ele monta o resultado em etapas para ganhar consistencia, rastreabilidade e repetibilidade.

## Estrutura

```text
.
|-- README.md
|-- docs/
`-- app/
    |-- package.json
    `-- src/
        |-- cli/
        |-- core/
        |-- openai/
        |-- pipelines/
        |-- presets/
        |-- prompts/
        |-- providers/
        |-- tools/
        `-- web/
```

## Fluxo Atual da Fase 1

1. criar o sprite plan
2. melhorar o prompt se necessario
3. gerar o base sprite
4. gerar os frames da animacao selecionada
5. montar a sprite sheet final

Tambem existe um atalho para rodar tudo de ponta a ponta.

## Comandos Principais

```powershell
cd app
node src/index.js doctor
node src/index.js web
node src/index.js sprite:create wizard
node src/index.js sprite:base wizard
node src/index.js sprite:frames wizard
node src/index.js sprite:sheet wizard
node src/index.js sprite:run wizard
```

## Estado Atual

O MVP da fase 1 esta implementado.

Ja existe no projeto:

- CLI em Node.js
- provider local generico para backends compativeis com `sdapi/v1`
- front-end para planejamento e execucao do pipeline
- improve prompt com OpenAI
- base sprite generation
- frame preview
- frame batch generation
- sprite sheet assembly
- manifests estruturados por etapa
- suporte a `idle`, `walk` e `hurt`

## Dependencias de Runtime

- Node.js 20+
- Python 3 com Pillow para montagem da sprite sheet
- backend local compativel com `sdapi/v1`
- opcional: `OPENAI_API_KEY` para Improve Prompt

## Documentos

- arquitetura: [docs/architecture.md](docs/architecture.md)
- roadmap agil: [docs/agile-roadmap.md](docs/agile-roadmap.md)
- spec de pixel art: [docs/pixel-art-spec.md](docs/pixel-art-spec.md)
- logica da sprite sheet: [docs/spritesheet-logic.md](docs/spritesheet-logic.md)
- engenharia de prompt: [docs/prompt-engineering.md](docs/prompt-engineering.md)

## Backup do Projeto Antigo

O projeto anterior foi movido para uma pasta de backup fora desta raiz:

`C:\Users\dap_p\OneDrive\Desktop\Projetos\projeto-sprites-backup-20260320-201106`
