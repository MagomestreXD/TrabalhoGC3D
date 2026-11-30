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

#Funcionamento da renderização e leitura dos modelos 3D

O projeto utiliza o modelo de reflexão de Phong, considerando três componentes principais:

Ambiente: representa uma iluminação geral presente na cena.

Difusa: representa a iluminação recebida pela superfície de acordo com o ângulo de incidência da luz.

Especular: representa os reflexos brilhantes produzidos pela iluminação sobre as superfícies.

Esses cálculos utilizam informações como as normais das superfícies, a direção da luz e a posição da câmera. O Fragment Shader também realiza a leitura das texturas quando elas estão disponíveis, combinando suas cores com os materiais e a iluminação para produzir a aparência final dos objetos.

Leitura e organização dos modelos OBJ e MTL

Para permitir a utilização de modelos 3D externos, foi implementado um leitor próprio de arquivos OBJ e MTL, responsáveis por armazenar a geometria dos modelos e as propriedades de seus materiais.

A organização dos modelos parte da ideia de separar a cena em objetos independentes. Assim, cada modelo pode ser carregado, animado e desenhado separadamente, permitindo organizar elementos diferentes da praia e controlar suas transformações e características individualmente.

O leitor OBJ interpreta informações como:

Vértices (v): posições dos pontos que compõem a geometria.

Coordenadas de textura (vt): indicam como as texturas devem ser aplicadas às superfícies.

Normais (vn): indicam a orientação das superfícies e são utilizadas nos cálculos de iluminação.

Faces (f): definem como os vértices são conectados para formar os polígonos.

Materiais (usemtl): indicam qual material deve ser utilizado em cada parte do modelo.

Biblioteca de materiais (mtllib): informa o arquivo MTL associado ao modelo.

O arquivo MTL contém as propriedades dos materiais, como cores difusas, cores especulares, intensidade do brilho e caminhos das texturas.

Uma parte importante da implementação é a separação do processo de desenho por materiais. O leitor organiza sua geometria em grupos de acordo com o material indicado no arquivo. Dessa forma, cada grupo possui seus próprios dados de geometria e material, permitindo que o processo de renderização configure as propriedades correspondentes antes de desenhá-lo. Isso possibilita, por exemplo, que diferentes partes de um mesmo modelo utilizem cores, texturas e características de iluminação diferentes.

## Vídeo de demonstração: https://youtu.be/0tNQEhZfGpM