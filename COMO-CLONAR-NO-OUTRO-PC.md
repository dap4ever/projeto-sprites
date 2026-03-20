# Como clonar este projeto no outro PC

Este guia serve para levar o projeto do notebook para o seu PC de mesa sem perder nada.

## 1. Antes de trocar de computador

No notebook atual, confira se tem mudancas locais:

```powershell
git status
```

Se aparecer arquivo modificado, o ideal e salvar tudo no GitHub antes de ir para o outro PC:

```powershell
git add .
git commit -m "salvando progresso antes de trocar de PC"
git push origin main
```

Se a branch nao for `main`, veja o nome com:

```powershell
git branch --show-current
```

E troque o `main` no comando `git push` pelo nome correto.

## 2. Instalar o necessario no PC de mesa

Instale:

- Git
- Node.js 18 ou superior
- Python 3

Se voce tambem for gerar sprites com IA local, instale e configure o SD.Next ou outro backend compativel com a API `sdapi/v1`.

## 3. Clonar o repositorio no PC novo

Abra o PowerShell no PC de mesa e rode:

```powershell
cd C:\
mkdir Projetos
cd Projetos
git clone https://github.com/dap4ever/projeto-sprites.git
cd projeto-sprites
```

## 4. Entrar na pasta do app

O projeto principal fica dentro de `sprite-agent`:

```powershell
cd sprite-agent
```

## 5. Instalar as dependencias

```powershell
npm install
npm run setup
```

## 6. Configurar ambiente

Se existir um arquivo `.env`, mantenha ele ajustado para o backend local.

Exemplo de valores usados no projeto:

```ini
SD_API_URLS=http://127.0.0.1:7860,http://127.0.0.1:7861
SD_CANVAS_SIZE=256
SD_STEPS=24
SD_CFG_SCALE=7.5
SD_SAMPLER=Euler
SPRITE_FRAME_SIZE=64
OUTPUT_DIR=./output
```

Se o `.env` nao estiver no GitHub, copie manualmente do notebook antigo para o PC novo.

## 7. Testar se esta tudo certo

Dentro de `sprite-agent`, rode:

```powershell
node agent/index.js --doctor
```

Se quiser subir a interface web:

```powershell
npm run web
```

## 8. Rodar uma geracao de teste

```powershell
node agent/index.js --character wizard --preview
```

Ou:

```powershell
node agent/index.js --character warrior --variant 1
```

## 9. Se voce nao quiser usar Git para levar mudancas

Opcao menos recomendada, mas funciona:

1. Copie a pasta inteira do projeto para um pendrive, Google Drive ou OneDrive.
2. No PC novo, cole a pasta no lugar desejado.
3. Abra a pasta e rode `npm install` dentro de `sprite-agent`.

O melhor fluxo continua sendo `commit + push + git clone`, porque fica tudo salvo e versionado.

## Resumo rapido

No notebook atual:

```powershell
git status
git add .
git commit -m "salvando progresso"
git push origin main
```

No PC de mesa:

```powershell
git clone https://github.com/dap4ever/projeto-sprites.git
cd projeto-sprites\sprite-agent
npm install
npm run setup
node agent/index.js --doctor
```
