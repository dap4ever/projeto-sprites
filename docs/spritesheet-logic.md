# Sprite Sheet Logic

## Goal

Definir a logica oficial da sprite sheet para a fase 1.

Essa logica deve ser tratada como regra de implementacao do sistema.

## Base Layout

Formato padrao:

- grid de 4 linhas x 4 colunas
- total de 16 quadros
- walking only na primeira versao da sheet base

Cada frame:

- 32x32 ou 64x64

Padrao inicial recomendado:

- 32x32 para alta legibilidade em survivors-like
- 64x64 pode ser usado durante prototipagem e reducao posterior

Espacamento:

- 6 pixels entre frames

Motivo:

- facilitar slicing em engines
- evitar bleeding entre frames

## Direction Order

Ordem oficial das linhas:

1. down
2. left
3. right
4. up

Essa ordem deve ser mantida:

- no manifest
- na exportacao
- no front-end
- na documentacao

## Walk Cycle

O ciclo base de caminhada usa 4 frames por direcao.

Frames:

1. contact-right
2. passing
3. contact-left
4. passing-mirror

Regras:

- frame 1 e 3 sao poses opostas
- frame 2 e 4 sao transicoes altas do corpo
- bracos se movem em oposicao as pernas
- capa e acessorios podem balancar 1 a 3 pixels

## Animation Timing

Faixa inicial recomendada:

- 8 a 12 FPS

Padrao de trabalho:

- comecar validando a leitura em 8 a 10 FPS

## Top-Down Body Logic

Para manter legibilidade:

- cabeca ocupa aproximadamente 8 a 10 pixels no sprite base
- corpo e pernas ocupam a maior parte restante
- ombros e armadura precisam ajudar a silhueta
- armas devem ser visiveis sem cobrir o rosto

## Direction Construction Rules

### Down

- base principal da animacao
- melhor direcao para definir identidade

### Left

- pode ser derivada da estrutura lateral
- precisa manter leitura clara da arma e do braco frontal

### Right

- inicialmente pode ser espelho de left
- depois pode ganhar ajustes manuais se necessario

### Up

- deve mostrar mais capa, costas e cabeca
- pernas tendem a ficar parcialmente escondidas

## Export Rules

A sprite sheet precisa registrar:

- frame width
- frame height
- padding
- rows
- columns
- direction order
- animation names
- frame counts por animacao

## Phase 1 Scope

Na fase 1, esta logica vale principalmente para:

- walking animation
- personagem base
- top-down pixel art

Ataque e idle entram depois usando a mesma estrutura mental, mas nao precisam bloquear a primeira entrega.
