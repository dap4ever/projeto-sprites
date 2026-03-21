# Prompt Engineering

## Core Principle

O segredo da qualidade nao e "pedir arte bonita".

O segredo e transformar um pedido artistico em restricoes tecnicas claras.

A regra do projeto e:

`controle > criatividade`

A IA nao decide a estrutura principal.
Ela executa uma estrutura que o sistema definiu antes.

## What The Prompt Must Control

O prompt precisa controlar explicitamente:

- grid
- tamanho do frame
- quantidade de frames
- direcoes
- estilo visual
- leitura de gameplay
- limitacoes de pixel art
- fundo transparente

## Why This Matters

Sem estrutura:

- a IA improvisa
- a consistencia cai
- a sheet perde utilidade real

Com estrutura:

- a IA trabalha dentro de limites claros
- a saida fica mais repetivel
- a sprite fica mais proxima de um asset jogavel

## Prompt Stack

O sistema deve montar o prompt em camadas:

1. Identidade do asset
2. Estrutura tecnica da sprite sheet
3. Direcao visual
4. Regras de pixel art
5. Restricoes negativas

## Example Mental Model

```text
[Prompt Builder]
      ↓
[Generator]
      ↓
[Quality Constraints]
      ↓
[Structured Output]
```

## Phase 1 Rules

Na fase 1, o prompt precisa reforcar:

- top-down RPG
- true pixel art
- 4x4 walk sheet
- 4 direcoes
- 4 frames por direcao
- leitura estilo Vampire Survivors
- identidade forte e legivel em gameplay
- clima dark fantasy
- atmosfera puxada para Diablo

## Reference Games

Quando a OpenAI estiver ajudando a melhorar prompts, ela deve considerar estas referencias:

- Halls of Torment
- Vampire Survivors
- Brotato
- Soulstone Survivors
- 20 Minutes Till Dawn

Objetivo artistico:

- visual survivors-like
- leitura forte no meio do combate
- atmosfera mais dark
- sensacao de dark fantasy no eixo Diablo

## Negative Constraints

As restricoes negativas nao sao detalhe.
Elas sao parte obrigatoria do sistema.

Sempre rejeitar:

- blur
- anti-aliasing
- realistic rendering
- smooth shading
- painterly output
- gradients
- inconsistent proportions

## Engineering Outcome

Isso vira diretamente:

- `prompt builder`
- `generator client`
- `validator`
- `sprite fixer`
- `structured output`
