# Pixel Art Spec

## Goal

Definir o alvo visual e tecnico da fase 1 do projeto.

Esta especificacao serve como guia para:

- presets
- prompts
- validacao
- exportacao
- testes visuais

## Visual Direction

O sistema deve produzir pixel art para jogo 2D com:

- perspectiva top-down RPG
- leitura rapida em combate
- identidade forte de personagem
- silhueta clara
- proporcoes consistentes

## Style References

Inspiracoes principais:

- Vampire Survivors
  Prioridade em legibilidade, simplicidade e leitura rapida na tela.
- Dota
  Prioridade em identidade visual, diferenciacao de classe e silhueta marcante.

## Hard Rules

Toda saida da fase 1 deve seguir estas regras:

- true pixel art
- sem upscale disfarçado
- sem anti-aliasing
- sem blur
- sem smooth shading
- sem gradientes suaves
- sem render realista
- fundo transparente
- paleta limitada por personagem

## Palette Rules

Cada personagem deve buscar:

- 16 a 32 cores
- contraste suficiente para gameplay
- leitura clara de arma, armadura e corpo

## Character System

O alvo final do sistema sera modular.

Racas alvo:

- Human
- Elf
- Dwarf
- Orc
- Undead

Classes alvo:

- Warrior
- Mage
- Archer
- Rogue
- Paladin
- Necromancer

## Phase 1 Scope

Na fase 1, nao vamos tentar cobrir todas as combinacoes de uma vez.

Primeiro foco:

- um personagem base
- uma perspectiva unica
- um preset principal
- um fluxo consistente do conceito ao sprite sheet

## Recommended First Target

Para reduzir risco, o alvo inicial recomendado e:

- personagem: wizard
- perspectiva: top-down
- frame size: 64x64
- estilo: dark fantasy legivel

## Animation Target

Quando chegarmos na etapa de animacao:

- walking: 4 direcoes
- walking: 4 frames por direcao
- attack: 2 ou 3 frames por direcao
- idle: 1 ou 2 frames opcionais

## Enemy Direction

Os inimigos entram depois do personagem base, mantendo o mesmo estilo.

Tipos alvo futuros:

- Slimes
- Skeletons
- Demons
- Beasts
- Boss creatures

## Prompt Design Principles

Os prompts devem enfatizar:

- pixel art real
- top-down RPG
- silhouette readability
- class identity
- race identity
- transparent background
- consistent proportions

Os prompts devem rejeitar:

- blur
- realistic shading
- painterly look
- gradients
- noisy background
- inconsistent anatomy

## Engineering Implications

Essa especificacao impacta:

- presets de pixel art
- formato do manifest
- validacoes futuras
- exportacao da sprite sheet
- logica fixa de grid, direcoes e walk cycle

## Out Of Scope For Now

Ainda nao faz parte da fase 1:

- texturas 3D
- Diffusion 3
- sistema completo de racas e classes
- batch massivo de personagens
- geracao de inimigos
