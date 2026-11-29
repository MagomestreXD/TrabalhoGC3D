# Passeio Virtual --- Barraca Atlantidz

Projeto de Computação Gráfica 3D desenvolvido com **JavaScript e WebGL
1**, que permite explorar uma cena virtual de praia em primeira pessoa.

## Requisitos

[Node.js](https://nodejs.org/) instalado no computador.
Um navegador moderno com suporte a WebGL.

Não é necessário instalar o Vite separadamente. Ele já é configurado
como dependência do projeto e será utilizado pelos comandos abaixo.

## Como executar

### 1. Baixe o projeto

Baixe o repositório pelo GitHub (Code -> Download ZIP) e extraia a
pasta.

### 2. Abra o terminal na pasta raiz

Abra um terminal dentro da pasta `TrabalhoGC3D`, que contém o arquivo
`package.json`.

### 3. Instale as dependências

Execute:

npm install

Esse comando instala as bibliotecas necessárias para executar o projeto.
É necessário fazê-lo apenas na primeira vez (ou quando as dependências
forem atualizadas).

### 4. Inicie o projeto

Execute:

npm run dev

O terminal exibirá um endereço local, geralmente:

http://localhost:5173/

Abra esse endereço no navegador para iniciar o passeio virtual. Mantenha
o terminal aberto enquanto estiver utilizando o projeto.

Nas próximas vezes, basta abrir o terminal na pasta raiz e executar
`npm run dev`.

## Controles

W andar para frente.
S andar para trás.
A mover para a esquerda.
D mover para a direita.
Ctrl descer.
Espaço subir.
Mouse olhar ao redor.
Clique na cena: capturar o mouse para controlar a câmera.
Esc: liberar o mouse.

## Sobre o projeto

O passeio virtual tem como tema a Barraca Atlantidz da praia do futuro em Fortaleza, CE, e ele foi desenvolvido com WebGL 1, utilizando shaders próprios e `mathjs` para operações matemáticas e matrizes.

Entre os recursos implementados estão:

Câmera em perspectiva com movimentação em primeira pessoa.
Iluminação baseada no modelo de reflexão de Phong.
Fonte de luz móvel, simulando o movimento do sol.
Superfície do mar com animação das ondas.
Modelos 3D com materiais e texturas.
Leitura de arquivos OBJ e MTL implementada no próprio projeto.

## Vídeo de demonstração: https://youtu.be/0tNQEhZfGpM