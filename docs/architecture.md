# Architecture

## Objetivo

Construir um sistema modular para gerar assets de jogo com pipelines previsíveis, em vez de depender de uma única chamada de IA para produzir o resultado final.

## Princípios

- IA como ferramenta de aceleração, não como caixa-preta única
- consistência por personagem, estilo e projeto
- geração por etapas
- providers substituíveis
- exportação pronta para engine

## Primeira Versão

### Pipeline de sprite

1. definir perfil do personagem
2. selecionar preset visual
3. construir prompt por frame
4. gerar frames individuais
5. validar consistência
6. aplicar pós-processamento
7. montar sprite sheet
8. exportar metadata

### Módulos

- `core/`
  Configuração, logs, filesystem e utilidades do projeto.
- `presets/`
  Estilos, modelos, LoRAs e regras de prompt.
- `pipelines/`
  Orquestração de cada tipo de asset.
- `providers/`
  Integrações com backends de imagem, 3D e áudio.
- `exports/`
  Escrita de sprite sheets, manifests e formatos para engines.

## Ideias Herdadas do Vídeo

- usar SD local com controle total
- usar LoRA para estilo, especialmente pixel art
- evitar pedir sprite sheet pronta
- considerar pipeline híbrido 2D + 3D numa fase futura
- expandir depois para texturas, 3D, áudio e animação

## Recorte Atual

Primeiro vamos fazer muito bem uma coisa:

`character -> frames -> validation -> sheet -> manifest`

Depois expandimos.
