import * as math from "mathjs";

const canvas = document.getElementById("canvas");
const gl = canvas.getContext("webgl");

if (!gl) {
    alert("WebGL Error.");
}

function ajustarCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    gl.viewport(0, 0, canvas.width, canvas.height);
}

window.addEventListener("resize", ajustarCanvas);
ajustarCanvas();

gl.clearColor(0.2, 0.4, 0.8, 1.0);

gl.enable(gl.DEPTH_TEST);

gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

function criarPerspectiva(fovy, aspect, near, far)
{
    fovy = fovy*Math.PI/180.0;

    var fy = 1/math.tan(fovy/2.0);
    var fx = fy/aspect;
    var B = -2*far*near/(far-near);
    var A = -(far+near)/(far-near);

	var proj = math.matrix(
							[[ fx, 0.0,  0.0, 0.0],
							 [0.0,  fy,  0.0, 0.0],
							 [0.0, 0.0,    A,   B],
							 [0.0, 0.0, -1.0, 0.0]]
							);
	return proj;
}

function criarCamera(pos, target, up)
{
    var zc = math.subtract(pos, target);
    zc = math.divide(zc, math.norm(zc));

    var yt = math.subtract(up, pos);
    yt = math.divide(yt, math.norm(yt));

    var xc = math.cross(yt, zc);
    xc = math.divide(xc, math.norm(xc));

    var yc = math.cross(zc, xc);
    yc = math.divide(yc, math.norm(yc));

    var mt = math.inv(math.transpose(math.matrix([xc,yc,zc])));

    mt = math.resize(mt, [4,4], 0);
    mt._data[3][3] = 1;

    var mov = math.matrix([
        [1, 0, 0, -pos[0]],
        [0, 1, 0, -pos[1]],
        [0, 0, 1, -pos[2]],
        [0, 0, 0, 1]
    ]);

    var cam = math.multiply(mt, mov);

    return cam;
}

function obterDirecaoCamera() {
    return [
        Math.cos(pitch) * Math.sin(yaw),
        Math.sin(pitch),
        -Math.cos(pitch) * Math.cos(yaw)
    ];
}
function criarShader(gl, tipo, fonte) {
    const shader = gl.createShader(tipo);

    gl.shaderSource(shader, fonte);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }

    return shader;
}

function criarPrograma(gl, vertexShader, fragmentShader) {
    const programa = gl.createProgram();

    gl.attachShader(programa, vertexShader);
    gl.attachShader(programa, fragmentShader);

    gl.linkProgram(programa);

    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(programa));
        gl.deleteProgram(programa);
        return null;
    }

    return programa;
}

canvas.addEventListener("click", () => {
    canvas.requestPointerLock();
});

document.addEventListener("mousemove", (evento) => {
    if (document.pointerLockElement !== canvas) {
        return;
    }

    const sensibilidade = 0.002;

    yaw += evento.movementX * sensibilidade;
    pitch -= evento.movementY * sensibilidade;

    pitch = Math.max(
        -Math.PI / 2 + 0.01,
        Math.min(Math.PI / 2 - 0.01, pitch)
    );
});

const teclas = {};

document.addEventListener("keydown", (evento) => {
    teclas[evento.key.toLowerCase()] = true;
});

document.addEventListener("keyup", (evento) => {
    teclas[evento.key.toLowerCase()] = false;
});

function movimentarCamera() {
    const velocidade = 0.2;

    const direcao = [
        Math.sin(yaw),
        0,
        -Math.cos(yaw)
    ];

    const direita = [
        Math.cos(yaw),
        0,
        Math.sin(yaw)
    ];

    if (teclas["w"]) {
        posicaoCamera[0] += direcao[0] * velocidade;
        posicaoCamera[2] += direcao[2] * velocidade;
    }

    if (teclas["s"]) {
        posicaoCamera[0] -= direcao[0] * velocidade;
        posicaoCamera[2] -= direcao[2] * velocidade;
    }

    if (teclas["d"]) {
        posicaoCamera[0] += direita[0] * velocidade;
        posicaoCamera[2] += direita[2] * velocidade;
    }

    if (teclas["a"]) {
        posicaoCamera[0] -= direita[0] * velocidade;
        posicaoCamera[2] -= direita[2] * velocidade;
    }

    if (teclas[" "]) {
        posicaoCamera[1] += velocidade;
    }

    if (teclas["control"]) {
        posicaoCamera[1] -= velocidade;
    }
}

function carregarOBJ(conteudo) {

    const linhas = conteudo.split("\n");

    const vertices = [];
    const coordenadasUV = [];
    const normais = [];
    const faces = [];
    const materiais = [];
    let materialAtual = null;
    let arquivoMTL = null;

    for (let linha of linhas) {

        linha = linha.trim();

        if (linha === "" || linha.startsWith("#")) {
            continue;
        }

        const partes = linha.split(/\s+/);

        switch (partes[0]) {

            case "v":
                vertices.push([
                    parseFloat(partes[1]),
                    parseFloat(partes[2]),
                    parseFloat(partes[3])
                ]);
                break;

            case "vt":
                coordenadasUV.push([
                    parseFloat(partes[1]),
                    parseFloat(partes[2])
                ]);
                break;

            case "vn":
                normais.push([
                    parseFloat(partes[1]),
                    parseFloat(partes[2]),
                    parseFloat(partes[3])
                ]);
                break;

            case "f":
                faces.push({
                    vertices: partes.slice(1),
                    material: materialAtual
                });
                break;

            case "mtllib":
                arquivoMTL = partes[1];
                break;

            case "usemtl":
                materialAtual = partes[1];

                if (!materiais.includes(materialAtual)) {
                    materiais.push(materialAtual);
                }
                break;

        }
    }

    return {
        vertices,
        coordenadasUV,
        normais,
        faces,
        materiais,
        arquivoMTL
    };
}

function interpretarFaces(faces) {

    const facesIndices = [];

    for (const face of faces) {

        const triangulo = [];

        for (const indice of face.vertices) {

            const campos = indice.split("/");

            triangulo.push({
                vertice: Number(campos[0]) - 1,
                uv: campos[1] ? Number(campos[1]) - 1 : null,
                normal: campos[2] ? Number(campos[2]) - 1 : null
            });
        }

        facesIndices.push({
            vertices: triangulo,
            material: face.material
        });
    }

    return facesIndices;
}

function montarGeometria(modelo, facesIndices, materiais) {
    const geometrias = {};

    for (const face of facesIndices) {

        const nomeMaterial = face.material;

        if (!geometrias[nomeMaterial]) {
            geometrias[nomeMaterial] = {
                vertices: [],
                coordenadasUV: [],
                normais: [],
                indices: [],
                texturizado: materiais[nomeMaterial].map_Kd !== null
            };
        }

        const geometria = geometrias[nomeMaterial];

        for (let i = 1; i < face.vertices.length - 1; i++) {

            const triangulo = [
                face.vertices[0],
                face.vertices[i],
                face.vertices[i + 1]
            ];

            for (const indice of triangulo) {

                const vertice = modelo.vertices[indice.vertice];
                const uv = indice.uv !== null ? modelo.coordenadasUV[indice.uv] : [0, 0];                
                const normal = modelo.normais[indice.normal];

                geometria.vertices.push(
                    vertice[0],
                    vertice[1],
                    vertice[2]
                );

                geometria.coordenadasUV.push(
                    uv[0],
                    uv[1]
                );

                geometria.normais.push(
                    normal[0],
                    normal[1],
                    normal[2]
                );

                geometria.indices.push(
                    geometria.indices.length
                );
            }
        }
    }

    return geometrias;
}

async function carregarModeloOBJ(caminho) {

    const resposta = await fetch(caminho);

    if (!resposta.ok) {
        throw new Error("Arquivo OBJ não encontrado: " + caminho);
    }

    const conteudo = await resposta.text();

    const modelo = carregarOBJ(conteudo);

    const caminhoMTL = new URL(
        modelo.arquivoMTL,
        new URL(caminho, window.location.href)
    ).href;

    const materiais = await carregarMTL(caminhoMTL);

    const texturas = await carregarTexturasMateriais(
        materiais,
        caminhoMTL
    );

    const facesIndices = interpretarFaces(modelo.faces);

    const geometrias = montarGeometria(
        modelo,
        facesIndices,
        materiais
    );

    return {
        modelo,
        geometrias,
        materiais,
        texturas
    };
}

function configurarBuffers(geometrias) {

    const buffers = {};

    for (const nomeMaterial in geometrias) {

        const geometria = geometrias[nomeMaterial];

        const vertices = new Float32Array(geometria.vertices);
        const verticesOriginais = new Float32Array(vertices);
        const coordenadasUV = new Float32Array(geometria.coordenadasUV);
        const normais = new Float32Array(geometria.normais);
        const indices = new Uint16Array(geometria.indices);

        const bufferVertices = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, bufferVertices);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            vertices,
            gl.STATIC_DRAW
        );

        const bufferNormais = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, bufferNormais);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            normais,
            gl.STATIC_DRAW
        );

        const bufferUV = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, bufferUV);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            coordenadasUV,
            gl.STATIC_DRAW
        );

        const bufferIndices = gl.createBuffer();

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufferIndices);
        gl.bufferData(
            gl.ELEMENT_ARRAY_BUFFER,
            indices,
            gl.STATIC_DRAW
        );

        buffers[nomeMaterial] = {
            bufferVertices,
            bufferNormais,
            bufferUV,
            bufferIndices,
            quantidadeIndices: indices.length,
            verticesOriginais: verticesOriginais,
            indicesOriginais: indices
        };
    }

    return buffers;
}

function criarObjetoCena(nome, resultado) {
    return {
        nome: nome,
        buffers: configurarBuffers(resultado.geometrias),
        materiais: resultado.materiais,
        texturas: resultado.texturas
    };
}

async function carregarMTL(caminho) {

    const resposta = await fetch(caminho);

    if (!resposta.ok) {
        throw new Error("Arquivo MTL não encontrado: " + caminho);
    }

    const conteudo = await resposta.text();

    const linhas = conteudo.split("\n");

    const materiais = {};
    let materialAtual = null;

    for (let linha of linhas) {

        linha = linha.trim();

        if (linha === "" || linha.startsWith("#")) {
            continue;
        }

        const partes = linha.split(/\s+/);

        switch (partes[0]) {

            case "newmtl":

                materialAtual = partes.slice(1).join(" ");

                materiais[materialAtual] = {
                    Kd: [1, 1, 1],
                    Ks: [0, 0, 0],
                    Ns: 1,
                    map_Kd: null
                };

                break;

            case "Kd":

                materiais[materialAtual].Kd = [
                    parseFloat(partes[1]),
                    parseFloat(partes[2]),
                    parseFloat(partes[3])
                ];

                break;

            case "Ks":

                materiais[materialAtual].Ks = [
                    parseFloat(partes[1]),
                    parseFloat(partes[2]),
                    parseFloat(partes[3])
                ];

                break;

            case "Ns":

                materiais[materialAtual].Ns = parseFloat(partes[1]);

                break;

            case "map_Kd":

                materiais[materialAtual].map_Kd =
                    partes.slice(1).join(" ");

                break;
        }
    }

    return materiais;
}

function carregarTextura(caminho) {

    return new Promise((resolve, reject) => {

        const textura = gl.createTexture();
        const imagem = new Image();

        imagem.onload = function() {

            gl.bindTexture(gl.TEXTURE_2D, textura);

            gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                imagem
            );

            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

            resolve(textura);
        };

        imagem.onerror = function() {
            reject(new Error("Erro ao carregar textura: " + caminho));
        };

        imagem.src = caminho;
    });
}

async function carregarTexturasMateriais(materiais, caminhoMTL) {

    const texturas = {};

    for (const nomeMaterial in materiais) {

        const material = materiais[nomeMaterial];

        if (material.map_Kd) {

            const caminhoTextura = material.map_Kd
                .replace(/\\/g, "/");

            const urlTextura = new URL(
                caminhoTextura,
                caminhoMTL
            ).href;

            texturas[nomeMaterial] = await carregarTextura(urlTextura);

        }
    }

    return texturas;
}

function calcularNormais(vertices, indices) {

    const normais = new Float32Array(vertices.length);

    for (let i = 0; i < indices.length; i += 3) {

        const a = indices[i] * 3;
        const b = indices[i + 1] * 3;
        const c = indices[i + 2] * 3;

        const AB = [
            vertices[b] - vertices[a],
            vertices[b + 1] - vertices[a + 1],
            vertices[b + 2] - vertices[a + 2]
        ];

        const AC = [
            vertices[c] - vertices[a],
            vertices[c + 1] - vertices[a + 1],
            vertices[c + 2] - vertices[a + 2]
        ];

        const normal = [
            AB[1] * AC[2] - AB[2] * AC[1],
            AB[2] * AC[0] - AB[0] * AC[2],
            AB[0] * AC[1] - AB[1] * AC[0]
        ];

        for (const indice of [a, b, c]) {
            normais[indice] += normal[0];
            normais[indice + 1] += normal[1];
            normais[indice + 2] += normal[2];
        }
    }

    for (let i = 0; i < normais.length; i += 3) {

        const x = normais[i];
        const y = normais[i + 1];
        const z = normais[i + 2];

        const comprimento = Math.sqrt(x * x + y * y + z * z);

        if (comprimento > 0) {
            normais[i] /= comprimento;
            normais[i + 1] /= comprimento;
            normais[i + 2] /= comprimento;
        }
    }

    return normais;
}

function animarMar(objeto, tempo) {

    for (const nomeMaterial in objeto.buffers) {

        const geometria = objeto.buffers[nomeMaterial];

        const verticesOriginais = geometria.verticesOriginais;
        const vertices = new Float32Array(verticesOriginais);

        for (let i = 0; i < vertices.length; i += 3) {

            const x = verticesOriginais[i];
            const y = verticesOriginais[i + 1];
            const z = verticesOriginais[i + 2];

            const ondaZ = 0.8 * Math.sin(z * 0.15 - tempo * 2.0);
            const ondaX = 0.6 * Math.sin(x * 0.2 - tempo * 1.5);

            vertices[i + 1] = y + ondaZ + ondaX;
        }

        const normais = calcularNormais(vertices, geometria.indicesOriginais);

        gl.bindBuffer(gl.ARRAY_BUFFER, geometria.bufferVertices);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);

        gl.bindBuffer(gl.ARRAY_BUFFER, geometria.bufferNormais);
        gl.bufferData(gl.ARRAY_BUFFER, normais, gl.DYNAMIC_DRAW);
    }
}

carregarModeloOBJ("/models/praia.obj")
    .then((resultado) => {

        const praia = criarObjetoCena(
            "praia",
            resultado
        );

        cena.push(praia);

        desenhar();
    })
    .catch((erro) => {
        console.error("Erro ao carregar OBJ:", erro);
});

carregarModeloOBJ("/models/mar.obj")
    .then((resultado) => {
        const mar = criarObjetoCena("mar", resultado);
        cena.push(mar);

    })
    .catch((erro) => {
        console.error("Erro ao carregar o mar:", erro);
});

const vertexShaderFonte = `
attribute vec4 position;
attribute vec3 normal;

attribute vec2 texCoord;
varying vec2 vTexCoord;

uniform mat4 transfproj;

varying vec3 vNormal;
varying vec3 vPosicao;

uniform vec3 direcaoLuz;
varying vec3 vDirecaoLuz;

void main() {
    gl_Position = transfproj * position;

    vNormal = normal;
    vPosicao = position.xyz;
    vTexCoord = vec2(texCoord.x, 1.0 - texCoord.y);

    vDirecaoLuz = direcaoLuz;
}
`
;

const fragmentShaderFonte = `
precision mediump float;

varying vec3 vNormal;
varying vec3 vPosicao;
varying vec3 vDirecaoLuz;
varying vec2 vTexCoord;

uniform vec3 luzAmbiente;
uniform vec3 luzDifusa;
uniform vec3 luzEspecular;
uniform vec3 corMaterial;
uniform vec3 posicaoCamera;
uniform vec3 coeficienteEspecular;
uniform sampler2D tex;
uniform bool usarTextura;

uniform float brilho;

void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(vDirecaoLuz);
    vec3 V = normalize(posicaoCamera - vPosicao);

    float intensidadeDifusa = max(dot(N, L), 0.0);

    vec3 H = normalize(L + V);

    float intensidadeEspecular = pow(
        max(dot(N, H), 0.0),
        brilho
    );

    vec3 ambiente = luzAmbiente * corMaterial;

    vec3 difusa = luzDifusa * corMaterial * intensidadeDifusa;

    vec3 especular = luzEspecular * coeficienteEspecular * intensidadeEspecular;

    vec4 corBase;

    if (usarTextura) {
        corBase = texture2D(tex, vTexCoord);
    } else {
        corBase = vec4(1.0, 1.0, 1.0, 1.0);
    }

    vec3 corFinal = ambiente + difusa + especular;

    gl_FragColor = vec4(corFinal * corBase.rgb, corBase.a);
}
`;

const vertexShader = criarShader(
    gl,
    gl.VERTEX_SHADER,
    vertexShaderFonte
);

const fragmentShader = criarShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShaderFonte
);

const programa = criarPrograma(
    gl,
    vertexShader,
    fragmentShader
);

gl.useProgram(programa);

const textura = gl.createTexture();

const imagem = new Image();

imagem.src = "/textures/teste.jpg";

imagem.onload = function() {
    gl.bindTexture(gl.TEXTURE_2D, textura);

    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        imagem
    );

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR
    );

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MAG_FILTER,
        gl.LINEAR
    );

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE
    );

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE
    );

    gl.bindTexture(gl.TEXTURE_2D, null);

};

imagem.onerror = function() {
    console.error("Erro ao carregar a textura:", imagem.src);
};

const luzEspecularPtr = gl.getUniformLocation(
    programa,
    "luzEspecular"
);

const posicaoCameraPtr = gl.getUniformLocation(
    programa,
    "posicaoCamera"
);

const brilhoPtr = gl.getUniformLocation(
    programa,
    "brilho"
);

const coeficienteEspecularPtr = gl.getUniformLocation(
    programa,
    "coeficienteEspecular"
);

const rotacaoYPtr = gl.getUniformLocation(
    programa,
    "rotacaoY"
);

const luzAmbientePtr = gl.getUniformLocation(
    programa,
    "luzAmbiente"
);

const luzDifusaPtr = gl.getUniformLocation(
    programa,
    "luzDifusa"
);

const corMaterialPtr = gl.getUniformLocation(
    programa,
    "corMaterial"
);

const direcaoLuzPtr = gl.getUniformLocation(
    programa,
    "direcaoLuz"
);

const texturaPtr = gl.getUniformLocation(
    programa,
    "tex"
);

const usarTexturaPtr = gl.getUniformLocation(
    programa,
    "usarTextura"
);

gl.uniform3f(luzAmbientePtr, 0.6, 0.6, 0.6);
gl.uniform3f(luzEspecularPtr,2.0,2.0,2.0);
gl.uniform3f(posicaoCameraPtr,0.0,10.0,0.0);
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_2D, textura);
gl.uniform1i(texturaPtr, 0);
gl.uniform1f(brilhoPtr,512.0);
gl.uniform3f(corMaterialPtr, 1.0, 1.0, 1.0);

const transfprojPtr = gl.getUniformLocation(
    programa,
    "transfproj"
);

const mproj = criarPerspectiva(
    60,
    canvas.width / canvas.height,
    1,
    800
);

let posicaoCamera = [0, 6, 130];

let yaw = 0;
let pitch = 0;

let cena = [];

let tempoSol = 0;
let tempoMar = 0;

function atualizarLuz() {
    const progresso = (Math.sin(tempoSol) + 1) / 2;

    const angulo = progresso * Math.PI;

    const y = Math.sin(angulo);
    const z = Math.cos(angulo);

    tempoSol += 0.0001;

    return {
    direcao: [0, y, z],
    intensidade: 0.2 + y * 0.4,
    intensidadeDifusa: 0.8 * y
    };
}

function desenhar() {
    movimentarCamera(); 

    const luz = atualizarLuz();

    gl.uniform3f(
        direcaoLuzPtr,
        luz.direcao[0],
        luz.direcao[1],
        luz.direcao[2]
    );

    gl.uniform3f(
        luzAmbientePtr,
        luz.intensidade,
        luz.intensidade,
        luz.intensidade
    );

    gl.uniform3f(
        luzDifusaPtr,
        luz.intensidadeDifusa,
        luz.intensidadeDifusa,
        luz.intensidadeDifusa
    );

    const direcaoCamera = obterDirecaoCamera();

    const alvoCamera = [
        posicaoCamera[0] + direcaoCamera[0],
        posicaoCamera[1] + direcaoCamera[1],
        posicaoCamera[2] + direcaoCamera[2]
    ];

    const cam = criarCamera(
        posicaoCamera,
        alvoCamera,
        [
            posicaoCamera[0],
            posicaoCamera[1] + 1,
            posicaoCamera[2]
        ]
    );

    const transformaproj = math.multiply(mproj, cam);

    const dadosMatriz = math.flatten(
        math.transpose(transformaproj)
    )._data;

    gl.uniformMatrix4fv(
        transfprojPtr,
        false,
        new Float32Array(dadosMatriz)
    );

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    tempoMar += 0.0009;

    for (const objeto of cena) {
        if (objeto.nome === "mar") {
            animarMar(objeto, tempoMar * 3);
        }

        for (const nomeMaterial in objeto.buffers) {

            const geometria = objeto.buffers[nomeMaterial];

            const material = objeto.materiais[nomeMaterial];

            gl.uniform3f(
                coeficienteEspecularPtr,
                material.Ks[0],
                material.Ks[1],
                material.Ks[2]
            );

            gl.uniform1f(
                brilhoPtr,
                material.Ns
            );

            gl.uniform3f(
                corMaterialPtr,
                material.Kd[0],
                material.Kd[1],
                material.Kd[2]
            );

            gl.uniform1i(
                usarTexturaPtr,
                material.map_Kd !== null ? 1 : 0
            );

            gl.bindBuffer(gl.ARRAY_BUFFER, geometria.bufferVertices);

            const posicao = gl.getAttribLocation(programa, "position");

            gl.vertexAttribPointer(posicao, 3, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(posicao);

            gl.bindBuffer(gl.ARRAY_BUFFER, geometria.bufferNormais);

            const normal = gl.getAttribLocation(programa, "normal");

            gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(normal);

            gl.bindBuffer(gl.ARRAY_BUFFER, geometria.bufferUV);

            const texCoord = gl.getAttribLocation(programa, "texCoord");

            gl.vertexAttribPointer(texCoord, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(texCoord);

            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, geometria.bufferIndices);

            gl.activeTexture(gl.TEXTURE0);

            gl.bindTexture(
                gl.TEXTURE_2D,
                material.map_Kd !== null ? objeto.texturas[nomeMaterial] : null
            );

            gl.drawArrays(
                gl.TRIANGLES,
                0,
                geometria.quantidadeIndices
            );
        }
    }

    requestAnimationFrame(desenhar);
}

