# Agile Roadmap

## Product Goal

Entregar um sistema confiavel para gerar pixel art de personagens em etapas, com foco em consistencia visual, prompt controlado e exportacao pronta para jogo.

## Escopo da Fase 1

Inclui:

- geracao de personagem em pixel art
- base sprite antes da animacao
- selecao de uma animacao por vez
- preview e geracao real
- exportacao de sprite sheet
- manifests por etapa

Nao inclui ainda:

- texturas
- 3D
- audio
- ataque
- Diffusion 3

## Nota Sobre Diffusion 3

Nao precisamos instalar Diffusion 3 agora.

Para a fase atual, a prioridade continua sendo um pipeline robusto com backend local compativel, SDXL 1.0 como base recomendada e LoRA de pixel art quando houver.

## Current Status

Resumo honesto do estado atual:

- Sprint 0: concluida
- Sprint 1: concluida
- Sprint 2: concluida
- Sprint 3: concluida
- Sprint 4: concluida em nivel MVP

## Agile Structure

### Product Vision

"Criar um forge de assets que produza pixel art jogavel com consistencia, repetibilidade e controle pelo desenvolvedor."

### Success Metrics

- gerar um personagem com identidade consistente
- gerar um conjunto de frames utilizavel
- montar sprite sheet automaticamente
- produzir saida reutilizavel em engine
- reduzir retrabalho manual entre tentativas

### Definition of Done

Uma etapa so e considerada pronta quando:

- o fluxo roda localmente
- existe CLI ou UI claros
- a saida gera arquivo ou manifest verificavel
- a documentacao minima existe
- o resultado pode ser inspecionado manualmente

## Sprint Plan

### Sprint 0: Setup de Produto

Objetivo:
Alinhar a direcao e deixar a base pronta para evolucao.

Status:

- concluida

Concluido:

- repositorio reiniciado
- CLI base
- docs iniciais

### Sprint 1: Provider Local de Imagem

Objetivo:
Preparar o projeto para conversar com um backend local de imagem.

Status:

- concluida

Concluido:

- config centralizada
- `doctor` funcional
- provider local generico
- health check do backend
- endpoint de preview
- erro amigavel quando o backend local esta offline
- status visual de servicos no front

### Sprint 1.1: Spike de ComfyUI

Objetivo:
Avaliar ComfyUI como provider futuro sem acoplar a fase 1 a ele.

Status:

- concluida como decisao de produto

Concluido:

- ComfyUI removido da prioridade imediata
- arquitetura mantida preparada para multiplos providers

### Sprint 2: Geracao de Conceito Pixel Art

Objetivo:
Gerar uma imagem inicial consistente de personagem.

Status:

- concluida

Concluido:

- preset inicial de pixel art
- prompt builder
- improve prompt com OpenAI
- manifesto com `sheet`, `prompt`, `recipe` e `seeds`
- front-end para criar planos
- base sprite generation
- preview com payload estruturado
- manifests de sucesso e falha

Observacao:

- OpenAI ainda depende de quota valida
- a geracao real ainda depende do backend local estar ligado

### Sprint 3: Geracao de Frames

Objetivo:
Transformar o personagem em um conjunto de frames utilizaveis.

Status:

- concluida

Concluido:

- estrutura por direcao e frame
- geracao de frame individual
- prompt especifico por frame
- geracao em lote por animacao
- manifests de frame e batch

### Sprint 4: Validacao e Sprite Sheet

Objetivo:
Entregar um asset final jogavel.

Status:

- concluida em nivel MVP

Concluido:

- montagem automatica da sprite sheet
- manifest final da sprite sheet
- fluxo completo `base sprite -> frames -> sheet`
- endpoint para pipeline completo

## What Already Exists In Code

- `doctor`
- provider local generico
- preview endpoint
- prompt builder
- prompt improver com OpenAI
- front-end para entrada de pedido
- base sprite generation
- frame preview
- frame batch generation
- sprite sheet assembly
- suporte a `idle`, `walk` e `hurt`
- endpoint para pipeline completo

## Immediate Next Steps

Ordem recomendada a partir de agora:

1. validar artisticamente com backend local ligado
2. ajustar prompt, modelo e LoRA ate a base sprite ficar boa
3. refinar consistencia visual dos frames
4. depois expandir para novos tipos de asset

## Papeis

### Voce

- validar direcao visual
- testar resultados artisticos
- aprovar o que esta bom o suficiente para jogo

### Eu

- manter arquitetura e pipeline
- implementar o codigo
- manter o roadmap alinhado com o estado real
- avisar quando surgir dependencia nova ou instalacao necessaria
