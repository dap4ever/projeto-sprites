# Projeto Sprites

Pipeline local para gerar sprites em pixel art com backend de Stable Diffusion via API compatível com `sdapi/v1`.

Hoje o projeto principal está em [`sprite-agent/`](./sprite-agent). O fluxo atual funciona por linha de comando e usa um backend local como SD.Next.

## O que este projeto faz

- Gera concepts de personagem em pixel art
- Gera sprites com fundo removido
- Exporta sprite sheet final
- Gera arquivos auxiliares para uso em engine
- Suporta backend local via API do ecossistema AUTOMATIC1111 / SD.Next

## Estrutura

```text
.
├── README.md
├── sprite-agent/
│   ├── agent/
│   ├── python/
│   ├── scripts/
│   ├── package.json
│   └── .env.example
```

## Requisitos no Windows

Instale estes itens antes de rodar o projeto:

1. Git
2. Node.js 20 LTS ou superior
3. Python 3.12.x para o projeto Node e SD.Next
4. SD.Next
5. Um modelo `.safetensors` compatível com SD 1.5

## Links oficiais de download

### Git

- Git for Windows: https://gitforwindows.org/

### Node.js

- Página oficial de download: https://nodejs.org/en/download/

### Python

- Página oficial do Python 3.12.10: https://www.python.org/downloads/release/python-31210/

### SD.Next

- Documentação oficial de instalação: https://vladmandic.github.io/sdnext-docs/Installation/
- Documentação geral: https://vladmandic.github.io/sdnext-docs/
- OpenVINO no SD.Next: https://github.com/vladmandic/sdnext/wiki/OpenVINO

### Modelo base recomendado

- Stable Diffusion 1.5 `.safetensors`:
  https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-v1-5/blob/main/v1-5-pruned-emaonly.safetensors

### LoRA opcional para pixel art

- `pixel_f2`:
  https://huggingface.co/zenafey/pixel_f2

## Clonar este repositório

Escolha uma pasta e rode:

```powershell
git clone https://github.com/dap4ever/projeto-sprites.git
cd projeto-sprites
```

## Instalar o projeto

Entre na pasta do app:

```powershell
cd sprite-agent
npm install
```

Depois copie o arquivo de ambiente:

```powershell
Copy-Item .env.example .env
```

## Configurar o `.env`

Arquivo: [`sprite-agent/.env`](./sprite-agent/.env)

Exemplo:

```ini
SD_API_URLS=http://127.0.0.1:7860,http://127.0.0.1:7861
SD_CANVAS_SIZE=256
SD_STEPS=24
SD_CFG_SCALE=7.5
SD_SAMPLER=Euler
SPRITE_FRAME_SIZE=64
OUTPUT_DIR=./output
```

## Instalar e preparar o SD.Next

### 1. Clonar o SD.Next

Exemplo:

```powershell
cd C:\
mkdir AI
cd AI
git clone https://github.com/vladmandic/sdnext
cd sdnext
```

### 2. Rodar com Python 3.12

Se o seu Windows tiver várias versões de Python, prefira apontar explicitamente para o Python 3.12.

Exemplo manual:

```powershell
$env:PYTHON="C:\Users\SEU_USUARIO\AppData\Local\Programs\Python\Python312\python.exe"
.\webui.bat --use-openvino
```

Observação:

- Em Intel Iris Xe, o caminho mais seguro costuma ser `--use-openvino`
- Em PCs melhores, você pode usar outro backend suportado pelo SD.Next

### 3. Colocar o modelo base

Crie a pasta se necessário:

```powershell
mkdir C:\AI\sdnext\models\Stable-diffusion
```

Depois baixe o arquivo:

- `v1-5-pruned-emaonly.safetensors`

E coloque em:

```text
C:\AI\sdnext\models\Stable-diffusion\v1-5-pruned-emaonly.safetensors
```

### 4. LoRA opcional

Se quiser usar a LoRA opcional:

```text
C:\AI\sdnext\models\Lora\pixel_f2.safetensors
```

### 5. Iniciar o SD.Next

Dentro da pasta do SD.Next:

```powershell
cd C:\AI\sdnext
$env:PYTHON="C:\Users\SEU_USUARIO\AppData\Local\Programs\Python\Python312\python.exe"
.\webui.bat --use-openvino
```

Quando subir corretamente, normalmente você verá algo como:

- `Local URL: http://127.0.0.1:7860/`
- `API docs: http://127.0.0.1:7860/docs`

## Testar a conexão com o backend

No repositório:

```powershell
cd "C:\caminho\para\projeto-sprites\sprite-agent"
node agent/index.js --doctor
```

Se estiver tudo certo, você verá que o backend está acessível em `http://127.0.0.1:7860`.

## Rodar a geração

### Gerar preview de 4 conceitos

```powershell
node agent/index.js --character wizard --preview
```

Saída esperada:

- imagem com 4 opções em uma folha
- manifesto de preview na pasta de output

### Gerar sprite final com variante escolhida

```powershell
node agent/index.js --character wizard --variant 2
```

### Exemplos

```powershell
node agent/index.js --character wizard --preview
node agent/index.js --character warrior --variant 1
node agent/index.js --character rogue --variant 3 --frames 4 --directions 4
```

## Output

Arquivos gerados em:

```text
sprite-agent/output/<character>/
```

Exemplos:

- `concept-sheet.png`
- `preview-manifest.json`
- `sprite.png`
- `meta.json`
- `generation-manifest.json`
- `frames/*.png`

## Troubleshooting

### `Stable Diffusion API is not reachable`

O backend não está rodando ou a URL do `.env` está errada.

Confira:

```powershell
node agent/index.js --doctor
```

### `Sampler not found`

Use um sampler compatível no `.env`, por exemplo:

```ini
SD_SAMPLER=Euler
```

### `Stable Diffusion response did not include an image`

Geralmente acontece quando:

- não há checkpoint carregado no backend
- o backend iniciou, mas o modelo não foi selecionado

Verifique se o modelo realmente aparece dentro do SD.Next.

### `Torch/CUDA` error

Se o seu PC não tem NVIDIA/CUDA, não use builds CUDA do Forge.

Em Intel Iris Xe, prefira SD.Next com `OpenVINO`.

### Geração muito lenta

Em notebook com iGPU Intel isso é normal.

Para testar mais rápido:

```powershell
node agent/index.js --character wizard --frames 4 --skip-validation --skip-fix
```

## Status atual do projeto

Estado atual:

- backend local funcionando com SD.Next
- preview de concepts por CLI
- geração de sprite final por CLI
- fluxo visual em interface web ainda está em desenvolvimento

## GitHub

Repositório:

- https://github.com/dap4ever/projeto-sprites

