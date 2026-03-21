# Agile Roadmap

## Product Goal

Entregar um sistema confiavel para gerar pixel art de personagens em etapas, com foco em consistencia visual, prompt controlado e exportacao pronta para uso.

## Escopo da Fase 1

Nesta fase, vamos focar somente em pixel art.

Inclui:

- geracao de personagem em pixel art
- controle de prompt
- selecao de animacao por vez
- preview de geracao
- validacao basica de estrutura
- montagem futura de sprite sheet final

Nao inclui ainda:

- texturas
- 3D
- audio
- animacao por mocap
- Diffusion 3
- ataque

## Nota Sobre Diffusion 3

Nao precisamos instalar Diffusion 3 agora.

Para a fase atual, a prioridade e montar um pipeline robusto de pixel art com backend local compativel, SDXL 1.0 como base recomendada e suporte a LoRA de pixel art.

## Current Status

Resumo honesto do estado atual:

- Sprint 0: concluida
- Sprint 1: concluida
- Sprint 2: quase concluida
- Sprint 3: ainda nao iniciada de verdade
- Sprint 4: ainda nao iniciada

## Agile Structure

### Product Vision

"Criar um forge de assets que produza pixel art jogavel com consistencia, repetibilidade e controle pelo desenvolvedor."

### Success Metrics

- gerar um personagem com identidade consistente
- gerar pelo menos um conjunto de frames aproveitavel
- montar sprite sheet automaticamente
- produzir saida reutilizavel em engine
- reduzir retrabalho manual entre tentativas

### Definition of Done

Uma etapa so e considerada pronta quando:

- o fluxo roda localmente
- o resultado e reproduzivel
- existe comando CLI ou UI claros
- existe documentacao minima
- a saida foi validada manualmente

## Sprint Plan

### Sprint 0: Setup de Produto

Objetivo:
Alinhar a direcao e deixar a base pronta para evolucao.

Entregas esperadas:

- repositorio reiniciado
- CLI base
- docs iniciais

Status:

- concluida

Concluido:

- estrutura nova do repositorio
- CLI inicial
- docs de arquitetura
- roadmap agil

### Sprint 1: Provider Local de Imagem

Objetivo:
Preparar o projeto para conversar com um backend local de imagem.

Entregas esperadas:

- config centralizada
- comando `doctor`
- provider local generico
- health check do backend
- payload de preview

Status:

- concluida

Concluido:

- config centralizada
- `doctor` funcional
- provider local generico
- endpoint de preview
- erro amigavel quando backend local nao esta rodando
- indicador visual de status do backend no front
- consolidacao da verificacao de ambiente direto na UI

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

Entregas esperadas:

- preset visual alinhado
- prompt builder
- manifest estruturado
- front-end de planejamento
- improve prompt com OpenAI

Status:

- em andamento

Concluido:

- preset inicial de pixel art
- manifesto com `sheet`, `prompt` e `recipe`
- logica oficial da sprite sheet
- front-end para criar planos
- improve prompt com OpenAI
- referencias visuais no front
- selecao de animacao unica entre `idle`, `walk` e `hurt`
- preview com payload estruturado
- `preview-manifest.json` em sucesso
- `preview-manifest.json` em falha
- rastreabilidade de tentativas de preview
- card de preview output no front

Falta para fechar:

- usar a OpenAI com quota funcional
- gerar preview visual com backend local realmente ativo

### Sprint 3: Geracao de Frames

Objetivo:
Transformar o personagem em um conjunto de frames utilizaveis.

Entregas esperadas:

- geracao por direcao
- controle de fase/pose
- convencao de nomes dos frames
- organizacao por animacao

Status:

- nao iniciada de forma real

Observacao:

- a estrutura de animacao ja existe no plano, mas ainda nao geramos os frames finais em lote

### Sprint 4: Validacao e Sprite Sheet

Objetivo:
Entregar um asset final jogavel.

Entregas esperadas:

- validacao visual basica
- relatorio de inconsistencias
- montagem de sprite sheet
- metadata final para engine

Status:

- nao iniciada

## What Already Exists In Code

- `doctor`
- provider local generico
- preview endpoint
- preview manifest de sucesso/falha
- prompt builder
- prompt improver com OpenAI
- front-end para entrada de pedido
- manifesto salvo por execucao
- suporte a `idle`, `walk` e `hurt`

## Immediate Next Steps

Ordem recomendada a partir de agora:

1. fechar Sprint 2 com preview funcionando de ponta a ponta
2. iniciar Sprint 3 para geracao estruturada por animacao
3. depois partir para validacao e montagem final

## Papeis

### Voce

- validar direcao visual
- decidir prioridades de produto
- testar os resultados artisticos
- aprovar ou ajustar o escopo

### Eu

- desenhar arquitetura
- implementar o codigo
- manter o roadmap alinhado com o estado real
- avisar quando surgir dependencia nova ou instalacao necessaria
