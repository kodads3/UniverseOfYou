
// Importar Three.js y los controles de cámara

import * as THREE from "three";

// CREAR ESCENA

const escena = new THREE.Scene();

escena.background = new THREE.Color(0x020108);


// CREAR CÁMARA

const camara = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    5000
);

camara.position.set(0, 280, 450);


// CREAR RENDERIZADOR

const renderizador = new THREE.WebGLRenderer({
    antialias: true
});
renderizador.outputColorSpace = THREE.SRGBColorSpace;
renderizador.toneMapping = THREE.ACESFilmicToneMapping;
renderizador.toneMappingExposure = 1.5;

renderizador.setSize(
    window.innerWidth,
    window.innerHeight
);

renderizador.setPixelRatio(

    Math.min(
        window.devicePixelRatio,
        window.innerWidth <= 768 ? 1.25 : 1.5
    )

);

document.getElementById("universo")
    .appendChild(renderizador.domElement);



// CONTROLES DE CÁMARA EN PRIMERA PERSONA

camara.lookAt(0, 0, 0);

camara.rotation.order = "YXZ";

let mirando = false;

let ultimoX = 0;
let ultimoY = 0;

let giroHorizontal = camara.rotation.y;
let giroVertical = camara.rotation.x;

const sensibilidad = 0.003;

const pantalla = renderizador.domElement;

pantalla.addEventListener("pointerdown", function (evento) {
    if (evento.pointerType === "touch") {
    return;
}

    if (!evento.isPrimary || evento.button !== 0) {
        return;
    }

    mirando = true;

    ultimoX = evento.clientX;
    ultimoY = evento.clientY;

    pantalla.setPointerCapture(evento.pointerId);

});

pantalla.addEventListener("pointermove", function (evento) {

    if (viajando) {
        return;
    }

    if (!mirando || !evento.isPrimary) {
        return;
    }

    const movimientoX = evento.clientX - ultimoX;
    const movimientoY = evento.clientY - ultimoY;

    giroHorizontal -= movimientoX * sensibilidad;
    giroVertical -= movimientoY * sensibilidad;

    giroVertical = Math.max(
        -Math.PI / 2 + 0.01,
        Math.min(Math.PI / 2 - 0.01, giroVertical)
    );

    camara.rotation.set(
        giroVertical,
        giroHorizontal,
        0
    );

    ultimoX = evento.clientX;
    ultimoY = evento.clientY;

});

pantalla.addEventListener("pointerup", function (evento) {

    if (evento.isPrimary) {
        mirando = false;
    }

});

pantalla.addEventListener("pointercancel", function () {

    mirando = false;

});


// CONTROLES TÁCTILES PARA CELULAR

let distanciaAnterior = 0;

let centroAnteriorX = 0;
let centroAnteriorY = 0;

let cantidadDedos = 0;

function distanciaDedos(dedos) {

    return Math.hypot(
        dedos[0].clientX - dedos[1].clientX,
        dedos[0].clientY - dedos[1].clientY
    );

}

function prepararToque(evento) {

    cantidadDedos = evento.touches.length;

    if (cantidadDedos === 1) {

        ultimoX = evento.touches[0].clientX;
        ultimoY = evento.touches[0].clientY;

    }

    if (cantidadDedos === 2) {

        distanciaAnterior = distanciaDedos(evento.touches);

        centroAnteriorX = (
            evento.touches[0].clientX +
            evento.touches[1].clientX
        ) / 2;

        centroAnteriorY = (
            evento.touches[0].clientY +
            evento.touches[1].clientY
        ) / 2;

    }

}

pantalla.addEventListener("touchstart", prepararToque);

pantalla.addEventListener("touchend", prepararToque);

pantalla.addEventListener("touchcancel", prepararToque);

pantalla.addEventListener("touchmove", function (evento) {

    evento.preventDefault();

    if (viajando) {
        return;
    }

    // MIRAR CON UN DEDO

    if (evento.touches.length === 1 && cantidadDedos === 1) {

        const dedo = evento.touches[0];

        const movimientoX = dedo.clientX - ultimoX;
        const movimientoY = dedo.clientY - ultimoY;

        giroHorizontal -= movimientoX * 0.004;
        giroVertical -= movimientoY * 0.004;

        giroVertical = Math.max(
            -Math.PI / 2 + 0.01,
            Math.min(Math.PI / 2 - 0.01, giroVertical)
        );

        camara.rotation.set(
            giroVertical,
            giroHorizontal,
            0
        );

        ultimoX = dedo.clientX;
        ultimoY = dedo.clientY;

    }

    // VIAJAR CON DOS DEDOS

    if (evento.touches.length === 2 && cantidadDedos === 2) {

        const distanciaActual = distanciaDedos(evento.touches);

        const diferencia = distanciaActual - distanciaAnterior;

        const direccion = new THREE.Vector3();

        camara.getWorldDirection(direccion);

        camara.position.addScaledVector(
            direccion,
            diferencia * 0.8
        );

        distanciaAnterior = distanciaActual;

        // DESPLAZAMIENTO LATERAL

        const centroX = (
            evento.touches[0].clientX +
            evento.touches[1].clientX
        ) / 2;

        const centroY = (
            evento.touches[0].clientY +
            evento.touches[1].clientY
        ) / 2;

        const derecha = new THREE.Vector3(1, 0, 0);

        derecha.applyQuaternion(camara.quaternion);

        const arriba = new THREE.Vector3(0, 1, 0);

        arriba.applyQuaternion(camara.quaternion);

        camara.position.addScaledVector(
            derecha,
            -(centroX - centroAnteriorX) * 0.4
        );

        camara.position.addScaledVector(
            arriba,
            (centroY - centroAnteriorY) * 0.4
        );

        centroAnteriorX = centroX;
        centroAnteriorY = centroY;

    }

}, { passive: false });


// AVANZAR Y RETROCEDER CON LA RUEDA

pantalla.addEventListener("wheel", function (evento) {

    evento.preventDefault();

    if (viajando) {
        return;
    }

    const direccion = new THREE.Vector3();

    camara.getWorldDirection(direccion);

    const distancia = evento.deltaY > 0 ? -12 : 12;

    camara.position.addScaledVector(
        direccion,
        distancia
    );

}, { passive: false });


// CREAR ESTRELLAS

const cantidadEstrellas = 15000;

const posiciones = [];
const colores = [];

const coloresEstrellas = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xd7c5ff),
    new THREE.Color(0xffc9e7),
    new THREE.Color(0xb8d7ff)
];

for (let i = 0; i < cantidadEstrellas; i++) {

    const radio = 900 + Math.random() * 900;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    const x = radio * Math.sin(phi) * Math.cos(theta);
    const y = radio * Math.sin(phi) * Math.sin(theta);
    const z = radio * Math.cos(phi);

    posiciones.push(x, y, z);

    const color = coloresEstrellas[
        Math.floor(Math.random() * coloresEstrellas.length)
    ];

    colores.push(color.r, color.g, color.b);
}

const geometriaEstrellas = new THREE.BufferGeometry();

geometriaEstrellas.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(posiciones, 3)
);

geometriaEstrellas.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(colores, 3)
);


// TEXTURA LUMINOSA

function crearTexturaLuminosa() {

    const canvas = document.createElement("canvas");

    canvas.width = 128;
    canvas.height = 128;

    const contexto = canvas.getContext("2d");

    const degradado = contexto.createRadialGradient(
        64, 64, 0,
        64, 64, 64
    );

    degradado.addColorStop(0, "rgba(255,255,255,1)");
    degradado.addColorStop(0.15, "rgba(255,255,255,0.8)");
    degradado.addColorStop(0.4, "rgba(255,255,255,0.2)");
    degradado.addColorStop(1, "rgba(255,255,255,0)");

    contexto.fillStyle = degradado;
    contexto.fillRect(0, 0, 128, 128);

    return new THREE.CanvasTexture(canvas);
}

const texturaLuminosa = crearTexturaLuminosa();


// MATERIAL DE ESTRELLAS

const materialEstrellas = new THREE.PointsMaterial({

    size: 5,
    map: texturaLuminosa,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false

});

const estrellas = new THREE.Points(
    geometriaEstrellas,
    materialEstrellas
);

escena.add(estrellas);


// ESTRELLAS BRILLANTES

const posicionesBrillantes = [];

for (let i = 0; i < 350; i++) {

    const radio = 1000 + Math.random() * 800;

    const theta = Math.random() * Math.PI * 2;

    const phi = Math.acos(2 * Math.random() - 1);

    posicionesBrillantes.push(

        radio * Math.sin(phi) * Math.cos(theta),

        radio * Math.sin(phi) * Math.sin(theta),

        radio * Math.cos(phi)

    );

}

const geometriaBrillantes = new THREE.BufferGeometry();

geometriaBrillantes.setAttribute(

    "position",

    new THREE.Float32BufferAttribute(
        posicionesBrillantes, 3
    )

);

const materialBrillantes = new THREE.PointsMaterial({

    color: 0xe9d5ff,
    size: 12,
    map: texturaLuminosa,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false

});

const estrellasBrillantes = new THREE.Points(

    geometriaBrillantes,
    materialBrillantes

);

escena.add(estrellasBrillantes);


function suavizarNebulosa(imagen) {

    const canvas = document.createElement("canvas");

    canvas.width = 1024;
    canvas.height = 1024;

    const ctx = canvas.getContext("2d");

    ctx.drawImage(imagen, 0, 0, 1024, 1024);

    const degradado = ctx.createRadialGradient(
        512, 512, 150,
        512, 512, 512
    );

    degradado.addColorStop(0, "rgba(0,0,0,1)");
    degradado.addColorStop(0.45, "rgba(0,0,0,0.95)");
    degradado.addColorStop(0.75, "rgba(0,0,0,0.45)");
    degradado.addColorStop(1, "rgba(0,0,0,0)");

    ctx.globalCompositeOperation = "destination-in";

    ctx.fillStyle = degradado;

    ctx.fillRect(0, 0, 1024, 1024);

    const textura = new THREE.CanvasTexture(canvas);

    textura.colorSpace = THREE.SRGBColorSpace;

    return textura;

}


// CREAR NEBULOSAS REALISTAS

const nebulosas = [];

const cargadorNebulosas = new THREE.TextureLoader();


function crearNebulosa(x, y, z, archivo, color, tamaño, opacidad) {

    const material = new THREE.SpriteMaterial({

        color: color,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false

    });

    const nebulosa = new THREE.Sprite(material);

    nebulosa.position.set(x, y, z);

    nebulosa.scale.set(tamaño, tamaño, 1);

    escena.add(nebulosa);

    nebulosas.push(nebulosa);

    cargadorNebulosas.load(

        "textures/" + archivo,

        function (textura) {

            material.map = suavizarNebulosa(textura.image);

            material.opacity = opacidad;

            material.needsUpdate = true;

            textura.dispose();

        }

    );

}




// NEBULOSA VIOLETA

crearNebulosa(
    -650, 350, -1000,
    "nebulosa1.jpg",
    0xffffff,
    2400,
    0.90
);


// NEBULOSA ROSADA

crearNebulosa(
    700, -250, -1100,
    "nebulosa2.jpg",
    0xffffff,
    2400,
    0.90
);


// NEBULOSA AZUL

crearNebulosa(
    650, 350, 1000,
    "nebulosa3.jpg",
    0xffffff,
    2400,
    0.85
);


// NEBULOSA DORADA

crearNebulosa(
    -700, -250, 1100,
    "nebulosa4.jpg",
    0xffffff,
    2400,
    0.80
);

// CREAR TEXTURA DEL SOL

const canvasSol = document.createElement("canvas");

canvasSol.width = 1024;
canvasSol.height = 512;

const contextoSol = canvasSol.getContext("2d");

contextoSol.fillStyle = "#ff9500";
contextoSol.fillRect(0, 0, 1024, 512);

for (let i = 0; i < 25000; i++) {

    const x = Math.random() * 1024;
    const y = Math.random() * 512;
    const radio = Math.random() * 6 + 1;

    const colores = [
        "#ffcc33",
        "#ff6600",
        "#ffdd77",
        "#e84b00",
        "#ffaa00"
    ];

    contextoSol.fillStyle =
        colores[Math.floor(Math.random() * colores.length)];

    contextoSol.beginPath();
    contextoSol.arc(x, y, radio, 0, Math.PI * 2);
    contextoSol.fill();
}

const texturaSol = new THREE.CanvasTexture(canvasSol);

texturaSol.colorSpace = THREE.SRGBColorSpace;


// CREAR SOL

const geometriaSol = new THREE.SphereGeometry(
    18, 64, 64
);

const materialSol = new THREE.MeshBasicMaterial({
    map: texturaSol
});

const sol = new THREE.Mesh(
    geometriaSol,
    materialSol
);

sol.position.set(0, 0, 0);

escena.add(sol);


// RESPLANDOR DEL SOL

const materialResplandor = new THREE.SpriteMaterial({

    map: texturaLuminosa,
    color: 0xff7700,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false

});

const resplandorSol = new THREE.Sprite(
    materialResplandor
);

resplandorSol.scale.set(110, 110, 1);

escena.add(resplandorSol);


// CORONA SOLAR

const geometriaCorona = new THREE.SphereGeometry(
    19.5, 64, 64
);

const materialCorona = new THREE.ShaderMaterial({

    uniforms: {

        tiempo: { value: 0 }

    },

    vertexShader: `

        varying vec3 vNormal;
        varying vec3 vPosicion;

        void main() {

            vNormal = normalize(normalMatrix * normal);

            vec4 posicion = modelViewMatrix *
                vec4(position, 1.0);

            vPosicion = posicion.xyz;

            gl_Position = projectionMatrix * posicion;

        }

    `,

    fragmentShader: `

        uniform float tiempo;

        varying vec3 vNormal;
        varying vec3 vPosicion;

        void main() {

            vec3 direccion = normalize(-vPosicion);

            float borde = 1.0 - abs(dot(
                normalize(vNormal),
                direccion
            ));

            float brillo = pow(borde, 2.5);

            float pulso = 0.9 + sin(tiempo * 2.0) * 0.1;

            vec3 color = vec3(1.0, 0.45, 0.04);

            gl_FragColor = vec4(
                color,
                brillo * pulso
            );

        }

    `,

    transparent: true,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false

});

const coronaSolar = new THREE.Mesh(
    geometriaCorona,
    materialCorona
);

sol.add(coronaSolar);


// LLAMARADAS SOLARES

const llamaradas = [];

function crearLlamarada() {

    const puntos = [];

    const altura = 0.8 + Math.random() * 2.5;

    const amplitud = 0.08 + Math.random() * 0.18;

    for (let i = 0; i <= 50; i++) {

        const progreso = i / 50;

        const angulo = (progreso - 0.5) * amplitud;

        const radio = 17.8 +
            Math.sin(progreso * Math.PI) * altura;

        puntos.push(

            new THREE.Vector3(

                Math.sin(angulo) * radio,
                Math.cos(angulo) * radio,
                0

            )

        );

    }

    const curva = new THREE.CatmullRomCurve3(puntos);

    const geometria = new THREE.TubeGeometry(
        curva, 50, 0.07, 8, false
    );
    const material = new THREE.MeshBasicMaterial({

        color: 0xff9500,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false

    });

    const llamarada = new THREE.Mesh(
        geometria,
        material
    );

    llamarada.rotation.set(

        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2

    );

    sol.add(llamarada);

    llamaradas.push({

        objeto: llamarada,
        fase: Math.random() * Math.PI * 2

    });

}

for (let i = 0; i < 12; i++) {

    crearLlamarada();

}


// PARTÍCULAS DE PLASMA SOLAR

const cantidadPlasma = 1800;

const posicionesPlasma = [];

for (let i = 0; i < cantidadPlasma; i++) {

    const radio = 18 + Math.random() * 5;

    const theta = Math.random() * Math.PI * 2;

    const phi = Math.acos(2 * Math.random() - 1);

    posicionesPlasma.push(

        radio * Math.sin(phi) * Math.cos(theta),

        radio * Math.sin(phi) * Math.sin(theta),

        radio * Math.cos(phi)

    );

}

const geometriaPlasma = new THREE.BufferGeometry();

geometriaPlasma.setAttribute(

    "position",

    new THREE.Float32BufferAttribute(
        posicionesPlasma, 3
    )

);

const materialPlasma = new THREE.PointsMaterial({

    color: 0xff8800,
    size: 0.65,
    map: texturaLuminosa,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false

});

const plasmaSolar = new THREE.Points(

    geometriaPlasma,
    materialPlasma

);

sol.add(plasmaSolar);


// ILUMINACIÓN SOLAR

const luzSolar = new THREE.PointLight(
    0xffe4bb,
    40000,
    0,
    2
);

luzSolar.position.set(0, 0, 0);

escena.add(luzSolar);


// ILUMINACIÓN AMBIENTAL

const luzAmbiental = new THREE.AmbientLight(
    0xffffff,
    0.35
);

escena.add(luzAmbiental);


// CREAR PLANETAS

const planetas = [];
const cargadorTexturas = new THREE.TextureLoader();

function crearPlaneta(nombre, tamaño, distancia, color, velocidad) {

    const geometria = new THREE.SphereGeometry(
        tamaño, 64, 64
    );

    const material = new THREE.MeshStandardMaterial({

        color: color,
        roughness: 0.85,
        metalness: 0,
        emissive: color,
        emissiveIntensity: 0.12

    });

    const planeta = new THREE.Mesh(
        geometria,
        material
    );

    const angulo = Math.random() * Math.PI * 2;

    planeta.position.set(
        Math.cos(angulo) * distancia,
        0,
        Math.sin(angulo) * distancia
    );

    planeta.name = nombre;

    escena.add(planeta);

    planetas.push({

        nombre: nombre,
        objeto: planeta,
        distancia: distancia,
        velocidad: velocidad,
        angulo: angulo

    });

    return planeta;
}


function aplicarTextura(planeta, archivo) {

    const textura = cargadorTexturas.load(
        "textures/" + archivo
    );

    textura.colorSpace = THREE.SRGBColorSpace;

    textura.anisotropy = Math.min(
        8,
        renderizador.capabilities.getMaxAnisotropy()
    );

    planeta.material.map = textura;

    planeta.material.color.set(0xffffff);

    planeta.material.emissive.set(0xffffff);

    planeta.material.emissiveMap = textura;

    planeta.material.emissiveIntensity = 0.18;

    planeta.material.needsUpdate = true;
}


// SISTEMA SOLAR

const mercurio = crearPlaneta(
    "Mercurio", 2.5, 32, 0xb9aaa0, 0.004
);

const venus = crearPlaneta(
    "Venus", 4.5, 48, 0xffc05c, 0.003
);

const tierra = crearPlaneta(
    "Tierra", 5, 68, 0x168aff, 0.0025
);

const marte = crearPlaneta(
    "Marte", 3.5, 88, 0xff542e, 0.002
);

const jupiter = crearPlaneta(
    "Júpiter", 12, 125, 0xe8a56b, 0.0012
);

const saturno = crearPlaneta(
    "Saturno", 10, 180, 0xffd17a, 0.0009
);

const urano = crearPlaneta(
    "Urano", 7, 235, 0x36e5e5, 0.0006
);

const neptuno = crearPlaneta(
    "Neptuno", 6.8, 280, 0x355dff, 0.0004
);

// PLANETA VALENTINA

const valentina = crearPlaneta(
    "Valentina",
    11,
    365,
    0xff69b4,
    0.00025
);


// TEXTURAS PLANETARIAS

aplicarTextura(mercurio, "mercurio.jpg");

aplicarTextura(venus, "venus.jpg");

aplicarTextura(tierra, "tierra.jpg");

aplicarTextura(marte, "marte.jpg");

aplicarTextura(jupiter, "jupiter.jpg");

aplicarTextura(saturno, "saturno.jpg");

aplicarTextura(urano, "urano.jpg");

aplicarTextura(neptuno, "neptuno.jpg");

// TEXTURA PERSONALIZADA DE VALENTINA

cargadorTexturas.load(

    "textures/marte.jpg",

    function (textura) {

        const canvas = document.createElement("canvas");

        canvas.width = 2048;
        canvas.height = 1024;

        const ctx = canvas.getContext("2d");

        ctx.drawImage(
            textura.image, 0, 0, 2048, 1024
        );

        const imagen = ctx.getImageData(
            0, 0, 2048, 1024
        );

        const datos = imagen.data;

        for (let i = 0; i < datos.length; i += 4) {

            const rojo = datos[i];
            const verde = datos[i + 1];
            const azul = datos[i + 2];

            const brillo =
                rojo * 0.299 +
                verde * 0.587 +
                azul * 0.114;

            const intensidad = Math.min(
                1,
                Math.max(0, (brillo - 20) / 180)
            );

            // TONALIDADES ROSADAS INTENSAS

            datos[i] = 130 + intensidad * 125;

            datos[i + 1] = 5 + intensidad * 140;

            datos[i + 2] = 65 + intensidad * 145;

        }

        ctx.putImageData(imagen, 0, 0);

        const texturaValentina =
            new THREE.CanvasTexture(canvas);

        texturaValentina.colorSpace =
            THREE.SRGBColorSpace;

        texturaValentina.anisotropy = Math.min(
            8,
            renderizador.capabilities.getMaxAnisotropy()
        );

        valentina.material.map = texturaValentina;

        valentina.material.color.set(0xffffff);

        valentina.material.emissive.set(0xffffff);

        valentina.material.emissiveMap =
            texturaValentina;

        valentina.material.emissiveIntensity = 0.28;

        valentina.material.roughness = 0.85;

        valentina.material.metalness = 0;

        valentina.material.bumpMap = textura;

        valentina.material.bumpScale = 0.18;

        valentina.material.needsUpdate = true;

    }

);


// ANILLOS DORADOS DE VALENTINA

const canvasAnillosValentina =
    document.createElement("canvas");

canvasAnillosValentina.width = 1024;
canvasAnillosValentina.height = 32;

const ctxAnillos =
    canvasAnillosValentina.getContext("2d");

const degradadoAnillos =
    ctxAnillos.createLinearGradient(0, 0, 1024, 0);

degradadoAnillos.addColorStop(0, "rgba(255,190,40,0)");
degradadoAnillos.addColorStop(0.08, "#c88a20");
degradadoAnillos.addColorStop(0.18, "#ffda65");
degradadoAnillos.addColorStop(0.30, "#fff0b0");
degradadoAnillos.addColorStop(0.40, "#d99b25");
degradadoAnillos.addColorStop(0.48, "rgba(150,90,10,0.15)");
degradadoAnillos.addColorStop(0.55, "#ffcc33");
degradadoAnillos.addColorStop(0.70, "#fff3b5");
degradadoAnillos.addColorStop(0.85, "#ffb820");
degradadoAnillos.addColorStop(0.95, "#c88a20");
degradadoAnillos.addColorStop(1, "rgba(255,190,40,0)");

ctxAnillos.fillStyle = degradadoAnillos;

ctxAnillos.fillRect(0, 0, 1024, 32);

// PEQUEÑAS DIVISIONES EN LOS ANILLOS

for (let i = 0; i < 100; i++) {

    ctxAnillos.fillStyle =
        "rgba(90, 35, 0, 0.18)";

    ctxAnillos.fillRect(
        Math.random() * 1024,
        0,
        1 + Math.random() * 3,
        32
    );

}

const texturaAnillosValentina =
    new THREE.CanvasTexture(canvasAnillosValentina);

texturaAnillosValentina.colorSpace =
    THREE.SRGBColorSpace;


const geometriaAnillosValentina =
    new THREE.RingGeometry(15, 25, 128);

const posicionesAnillosValentina =
    geometriaAnillosValentina.attributes.position;

const uvAnillosValentina =
    geometriaAnillosValentina.attributes.uv;

for (let i = 0; i < posicionesAnillosValentina.count; i++) {

    const x = posicionesAnillosValentina.getX(i);

    const y = posicionesAnillosValentina.getY(i);

    const distancia = Math.sqrt(x * x + y * y);

    uvAnillosValentina.setXY(
        i,
        (distancia - 15) / 10,
        0.5
    );

}

uvAnillosValentina.needsUpdate = true;


const materialAnillosValentina =
    new THREE.MeshBasicMaterial({

        map: texturaAnillosValentina,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        toneMapped: false

    });

const anillosValentina = new THREE.Mesh(

    geometriaAnillosValentina,
    materialAnillosValentina

);


// PRIMER SISTEMA DE ANILLOS

anillosValentina.rotation.set(
    Math.PI / 2,
    0,
    0
);

valentina.add(anillosValentina);


// SEGUNDO SISTEMA DE ANILLOS

const segundosAnillosValentina =
    new THREE.Mesh(

        geometriaAnillosValentina,

        materialAnillosValentina.clone()

    );

segundosAnillosValentina.rotation.set(
    Math.PI / 6,
    0,
    Math.PI / 4
);

segundosAnillosValentina.material.opacity = 0.85;

valentina.add(segundosAnillosValentina);


// INCLINACIÓN DEL PLANETA

valentina.rotation.z = 0.40;

segundosAnillosValentina.scale.set(
    1.12,
    1.12,
    1
); 



// TEXTURA REALISTA DEL SOL

const texturaRealSol = cargadorTexturas.load(
    "textures/sol.jpg"
);

texturaRealSol.colorSpace = THREE.SRGBColorSpace;

sol.material.map = texturaRealSol;

sol.material.toneMapped = false;

sol.material.needsUpdate = true;



// ANILLOS DE SATURNO


// ANILLOS REALISTAS DE SATURNO

const texturaAnillos = cargadorTexturas.load(
    "textures/anillos.png"
);

texturaAnillos.colorSpace = THREE.SRGBColorSpace;

const geometriaAnillos = new THREE.RingGeometry(
    13, 22, 128
);

const posicionesAnillos =
    geometriaAnillos.attributes.position;

const uvAnillos =
    geometriaAnillos.attributes.uv;

for (let i = 0; i < posicionesAnillos.count; i++) {

    const x = posicionesAnillos.getX(i);
    const y = posicionesAnillos.getY(i);

    const distancia = Math.sqrt(x * x + y * y);

    uvAnillos.setXY(
        i,
        (distancia - 13) / 9,
        0.5
    );
}

uvAnillos.needsUpdate = true;

const materialAnillos = new THREE.MeshBasicMaterial({

    map: texturaAnillos,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    toneMapped: false

});

const anillosSaturno = new THREE.Mesh(
    geometriaAnillos,
    materialAnillos
);

anillosSaturno.rotation.x = Math.PI / 2;

saturno.add(anillosSaturno);

saturno.rotation.z = 0.45;



// CREAR ÓRBITAS

function crearOrbita(distancia) {

    const puntos = [];

    for (let i = 0; i < 256; i++) {

        const angulo = i / 256 * Math.PI * 2;

        puntos.push(

            new THREE.Vector3(
                Math.cos(angulo) * distancia,
                0,
                Math.sin(angulo) * distancia
            )

        );
    }

    const geometria = new THREE.BufferGeometry()
        .setFromPoints(puntos);

    const material = new THREE.LineBasicMaterial({

        color: 0xb98aff,
        transparent: true,
        opacity: 0.35,
        toneMapped: false

    });

    const orbita = new THREE.LineLoop(
        geometria,
        material
    );

    escena.add(orbita);
}

planetas.forEach(function (planeta) {

    crearOrbita(planeta.distancia);

});


// ATMÓSFERAS PLANETARIAS

function crearAtmosfera(planeta, radio, color, intensidad) {

    const geometria = new THREE.SphereGeometry(
        radio, 64, 64
    );

    const material = new THREE.ShaderMaterial({

        uniforms: {
            colorAtmosfera: {
                value: new THREE.Color(color)
            },
            intensidad: {
                value: intensidad
            }
        },

        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vPosicion;

            void main() {

                vNormal = normalize(normalMatrix * normal);

                vec4 posicion = modelViewMatrix *
                    vec4(position, 1.0);

                vPosicion = posicion.xyz;

                gl_Position = projectionMatrix * posicion;
            }
        `,

        fragmentShader: `
            uniform vec3 colorAtmosfera;
            uniform float intensidad;

            varying vec3 vNormal;
            varying vec3 vPosicion;

            void main() {

                vec3 direccion = normalize(-vPosicion);

                float brillo = pow(
                    1.0 - abs(dot(
                        normalize(vNormal),
                        direccion
                    )),
                    3.0
                );

                gl_FragColor = vec4(
                    colorAtmosfera,
                    brillo * intensidad
                );
            }
        `,

        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false

    });

    const atmosfera = new THREE.Mesh(
        geometria,
        material
    );

    planeta.add(atmosfera);

    return atmosfera;
}


// APLICAR ATMÓSFERAS

crearAtmosfera(venus, 4.8, 0xffb52e, 0.8);

crearAtmosfera(tierra, 5.3, 0x008cff, 1.0);

crearAtmosfera(marte, 3.65, 0xff5722, 0.45);

crearAtmosfera(jupiter, 12.4, 0xffb66e, 0.4);

crearAtmosfera(saturno, 10.3, 0xffd27a, 0.4);

crearAtmosfera(urano, 7.3, 0x00eaff, 0.7);

crearAtmosfera(neptuno, 7.1, 0x365cff, 0.9);

// ATMÓSFERA DE VALENTINA

crearAtmosfera(
    valentina,
    11.3,
    0xff40c8,
    0.95
);

crearAtmosfera(
    valentina,
    11.8,
    0xc026ff,
    0.35
);

// NUBES DE LA TIERRA

const texturaNubes = cargadorTexturas.load(
    "textures/nubes.jpg"
);

const geometriaNubes = new THREE.SphereGeometry(
    5.06, 64, 64
);

const materialNubes = new THREE.MeshStandardMaterial({

    color: 0xffffff,
    alphaMap: texturaNubes,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    roughness: 1

});

const nubes = new THREE.Mesh(
    geometriaNubes,
    materialNubes
);

tierra.add(nubes);


// CREAR LA LUNA

const geometriaLuna = new THREE.SphereGeometry(
    1.35, 48, 48
);

const materialLuna = new THREE.MeshStandardMaterial({

    color: 0xffffff,
    roughness: 1

});

const luna = new THREE.Mesh(
    geometriaLuna,
    materialLuna
);

aplicarTextura(luna, "luna.jpg");

luna.position.set(12, 0, 0);

escena.add(luna);

let anguloLuna = 0;


// LAS DOS LUNAS DE VALENTINA

function crearLunaValentina(tamaño, color) {

    const geometria = new THREE.SphereGeometry(
        tamaño, 64, 64
    );

    const texturaLunar = cargadorTexturas.load(
        "textures/luna.jpg"
    );

    texturaLunar.colorSpace = THREE.SRGBColorSpace;

    const relieveLunar = cargadorTexturas.load(
        "textures/luna.jpg"
    );

    const material = new THREE.MeshStandardMaterial({

        color: color,

        map: texturaLunar,

        bumpMap: relieveLunar,

        bumpScale: 0.35,

        roughness: 0.95,

        metalness: 0,

        emissive: color,

        emissiveMap: texturaLunar,

        emissiveIntensity: 0.40

    });

    const satelite = new THREE.Mesh(
        geometria,
        material
    );

    escena.add(satelite);

    return satelite;

}


const lunaRosa = crearLunaValentina(
    2.2,
    0xff309f
);

const lunaVioleta = crearLunaValentina(
    1.8,
    0x963bff
);

let anguloLunasValentina = 0;



// INSTRUCCIONES SEGÚN EL DISPOSITIVO

const dispositivoTactil = window.matchMedia(
    "(pointer: coarse)"
).matches;

const instrucciones = document.getElementById(
    "instrucciones"
);

if (dispositivoTactil) {

    instrucciones.textContent =
        "Desliza para mirar · Pellizca para viajar · Toca un planeta";

} else {

    instrucciones.textContent =
        "Arrastra para mirar · WASD para viajar · Selecciona un planeta";

}


// MOVIMIENTO LIBRE

const teclas = {};

window.addEventListener("keydown", function (evento) {

    teclas[evento.key.toLowerCase()] = true;

});

window.addEventListener("keyup", function (evento) {

    teclas[evento.key.toLowerCase()] = false;

});

window.addEventListener("blur", function () {

    for (const tecla in teclas) {
        teclas[tecla] = false;
    }

});

const relojMovimiento = new THREE.Clock();

function moverCamara(delta) {

    const velocidad = (teclas["shift"] ? 240 : 90) * delta;

    const direccion = new THREE.Vector3();

    camara.getWorldDirection(direccion);

    const derecha = new THREE.Vector3();

    derecha.crossVectors(
        direccion,
        camara.up
    ).normalize();

    const movimiento = new THREE.Vector3();

    if (teclas["w"]) {
        movimiento.add(direccion);
    }

    if (teclas["s"]) {
        movimiento.sub(direccion);
    }

    if (teclas["d"]) {
        movimiento.add(derecha);
    }

    if (teclas["a"]) {
        movimiento.sub(derecha);
    }

    if (teclas["e"]) {
        movimiento.y += 1;
    }

    if (teclas["q"]) {
        movimiento.y -= 1;
    }

    movimiento.normalize().multiplyScalar(velocidad);

    camara.position.add(movimiento);
}


// SELECCIÓN DE PLANETAS

const raycaster = new THREE.Raycaster();

const puntero = new THREE.Vector2();

let inicioToqueX = 0;
let inicioToqueY = 0;

let seleccionValida = false;

pantalla.addEventListener("pointerdown", function (evento) {

    if (!evento.isPrimary || evento.button !== 0) {
        seleccionValida = false;
        return;
    }

    inicioToqueX = evento.clientX;
    inicioToqueY = evento.clientY;

    seleccionValida = true;

});

pantalla.addEventListener("pointercancel", function () {

    seleccionValida = false;

});

pantalla.addEventListener("pointerup", function (evento) {

    if (!evento.isPrimary || !seleccionValida) {
        return;
    }

    seleccionValida = false;

    const distancia = Math.hypot(
        evento.clientX - inicioToqueX,
        evento.clientY - inicioToqueY
    );

    // Evitar seleccionar al arrastrar la cámara

    if (distancia > 8) {
        return;
    }

    const limites = pantalla.getBoundingClientRect();

    puntero.x =
        ((evento.clientX - limites.left) / limites.width) * 2 - 1;

    puntero.y =
        -((evento.clientY - limites.top) / limites.height) * 2 + 1;

    
    raycaster.setFromCamera(puntero, camara);

    if (viajando) return;

    // DETECTAR CARTAS SECRETAS

    const sobresVisibles = cartasSecretas
        .filter(function (carta) {
            return carta.objeto.visible;
        })
        .map(function (carta) {
            return carta.objeto;
        });

    const sobresEncontrados = raycaster.intersectObjects(
        sobresVisibles,
        false
    );

    // DETECTAR PLANETAS

    const objetos = planetas.map(function (planeta) {
        return planeta.objeto;
    });

    const encontrados = raycaster.intersectObjects(
        objetos,
        false
    );

    // ABRIR CARTA SELECCIONADA

    if (sobresEncontrados.length > 0) {

        const cartaSeleccionada = cartasSecretas.find(
            function (carta) {
                return carta.objeto ===
                    sobresEncontrados[0].object;
            }
        );

        if (
            cartaSeleccionada &&
            (
                encontrados.length === 0 ||
                sobresEncontrados[0].distance <
                encontrados[0].distance
            )
        ) {

            abrirCartaSecreta(cartaSeleccionada);

            return;

        }

    }

    // VIAJAR AL PLANETA SELECCIONADO

    if (encontrados.length > 0) {

        iniciarViaje(encontrados[0].object);

    }

});




// VIAJES CINEMATOGRÁFICOS

let viajando = false;

let planetaDestino = null;

let planetaSeguido = null;

const posicionAnteriorPlaneta = new THREE.Vector3();

let tiempoViaje = 0;

const duracionViaje = 5;

const posicionInicial = new THREE.Vector3();

const rotacionInicial = new THREE.Quaternion();

const direccionLlegada = new THREE.Vector3();

function iniciarViaje(planeta) {

    clearTimeout(temporizadorBienvenida);

    bienvenidaValentina.classList.remove("visible");

    planetaSeguido = null;

    planetaDestino = planeta;

    viajando = true;

    tiempoViaje = 0;

    posicionInicial.copy(camara.position);

    rotacionInicial.copy(camara.quaternion);

    direccionLlegada.subVectors(
        camara.position,
        planeta.position
    ).normalize();

    if (direccionLlegada.lengthSq() === 0) {
        direccionLlegada.set(0, 0, 1);
    }

}

function actualizarViaje(delta) {

    if (!viajando) {
        return;
    }

    tiempoViaje += delta;

    const progreso = Math.min(
        tiempoViaje / duracionViaje,
        1
    );

    // Aceleración y desaceleración suave

    const suavizado =
        progreso * progreso * (3 - 2 * progreso);

    const radio = planetaDestino.geometry.parameters.radius;

    const distanciaSegura = radio * 4;

    const posicionDestino = planetaDestino.position.clone();

    posicionDestino.addScaledVector(
        direccionLlegada,
        distanciaSegura
    );

    camara.position.lerpVectors(
        posicionInicial,
        posicionDestino,
        suavizado
    );

    const matriz = new THREE.Matrix4();

    matriz.lookAt(
        camara.position,
        planetaDestino.position,
        camara.up
    );

    const rotacionDestino = new THREE.Quaternion();

    rotacionDestino.setFromRotationMatrix(matriz);

    camara.quaternion.slerpQuaternions(
        rotacionInicial,
        rotacionDestino,
        Math.min(progreso * 3, 1)
    );

    if (progreso >= 1) {
        if (planetaDestino === valentina) {

            mostrarBienvenidaValentina();

        }

    viajando = false;

    planetaSeguido = planetaDestino;

    posicionAnteriorPlaneta.copy(
        planetaSeguido.position
    );

    giroHorizontal = camara.rotation.y;
    giroVertical = camara.rotation.x;

    }

}

// SEGUIMIENTO ORBITAL

function seguirPlaneta() {

    if (planetaSeguido === null) {
        return;
    }

    const distancia = camara.position.distanceTo(
        planetaSeguido.position
    );

    const radio = planetaSeguido.geometry.parameters.radius;

    // Dejar de seguir al planeta si nos alejamos demasiado

    if (distancia > radio * 10) {

        planetaSeguido = null;

        return;

    }

    const desplazamiento = new THREE.Vector3();

    desplazamiento.subVectors(
        planetaSeguido.position,
        posicionAnteriorPlaneta
    );

    camara.position.add(desplazamiento);

    posicionAnteriorPlaneta.copy(
        planetaSeguido.position
    );

}

// ABANDONAR SEGUIMIENTO ORBITAL

window.addEventListener("keydown", function (evento) {

    if (evento.key === "Escape") {

        planetaSeguido = null;

    }

});

const botonSalirOrbita = document.getElementById("salirOrbita");

botonSalirOrbita.addEventListener("click", function () {

    planetaSeguido = null;

});


// MENÚ DE NAVEGACIÓN PLANETARIA

const panelPlanetas = document.getElementById("panelPlanetas");

const listaPlanetas = document.getElementById("listaPlanetas");

const btnPlanetas = document.getElementById("btnPlanetas");

const cerrarPlanetas = document.getElementById("cerrarPlanetas");


// ABRIR PANEL

btnPlanetas.addEventListener("click", function () {

    panelPlanetas.classList.toggle("activo");

});


// CERRAR PANEL

cerrarPlanetas.addEventListener("click", function () {

    panelPlanetas.classList.remove("activo");

});


// IMÁGENES DE LOS PLANETAS

const imagenesPlanetas = {

    "Mercurio": "mercurio.jpg",
    "Venus": "venus.jpg",
    "Tierra": "tierra.jpg",
    "Marte": "marte.jpg",
    "Júpiter": "jupiter.jpg",
    "Saturno": "saturno.jpg",
    "Urano": "urano.jpg",
    "Neptuno": "neptuno.jpg"

};


// CREAR TARJETAS DE LOS PLANETAS

planetas.forEach(function (planeta) {

    const tarjeta = document.createElement("button");

    tarjeta.className = "tarjeta-planeta";

    const imagen = document.createElement("div");

    imagen.className = "mini-planeta";

    imagen.style.backgroundImage =
        "url('textures/" +
        imagenesPlanetas[planeta.nombre] +
        "')";

    const nombre = document.createElement("div");

    nombre.textContent = planeta.nombre;

    tarjeta.appendChild(imagen);

    tarjeta.appendChild(nombre);

    if (planeta.nombre === "Valentina") {

        tarjeta.classList.add("tarjeta-valentina");

        imagen.style.backgroundImage =
            "radial-gradient(circle at 30% 30%, " +
            "#ffc4eb, #ff45b5, #7620b5)";

        nombre.textContent = "✦ Valentina ✦";

    }

    listaPlanetas.appendChild(tarjeta);


    // VIAJAR AL PLANETA SELECCIONADO

    tarjeta.addEventListener("click", function () {

        panelPlanetas.classList.remove("activo");

        iniciarViaje(planeta.objeto);

    });

});


// REGRESAR A LA VISTA INICIAL

const btnInicio = document.getElementById("btnInicio");

btnInicio.addEventListener("click", function () {

    viajando = false;

    planetaDestino = null;

    planetaSeguido = null;

    mirando = false;

    panelPlanetas.classList.remove("activo");

    camara.position.set(0, 280, 450);

    camara.lookAt(0, 0, 0);

    giroHorizontal = camara.rotation.y;

    giroVertical = camara.rotation.x;

});


// POLVO DE ESTRELLAS DE VALENTINA

const cantidadPolvoValentina = 300;

const posicionesPolvoValentina = [];

const coloresPolvoValentina = [];

const coloresMagicos = [

    new THREE.Color(0xffd700),
    new THREE.Color(0xff40b5),
    new THREE.Color(0xe9b5ff),
    new THREE.Color(0xfff1c4)

];

for (let i = 0; i < cantidadPolvoValentina; i++) {

    const radio = 13 + Math.random() * 17;

    const theta = Math.random() * Math.PI * 2;

    const phi = Math.acos(2 * Math.random() - 1);

    posicionesPolvoValentina.push(

        radio * Math.sin(phi) * Math.cos(theta),

        radio * Math.sin(phi) * Math.sin(theta),

        radio * Math.cos(phi)

    );

    const color = coloresMagicos[
        Math.floor(Math.random() * coloresMagicos.length)
    ];

    coloresPolvoValentina.push(

        color.r,
        color.g,
        color.b

    );

}

const geometriaPolvoValentina =
    new THREE.BufferGeometry();

geometriaPolvoValentina.setAttribute(

    "position",

    new THREE.Float32BufferAttribute(
        posicionesPolvoValentina, 3
    )

);

geometriaPolvoValentina.setAttribute(

    "color",

    new THREE.Float32BufferAttribute(
        coloresPolvoValentina, 3
    )

);

const materialPolvoValentina =
    new THREE.PointsMaterial({

        size: 0.45,
        map: texturaLuminosa,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false

    });

const polvoValentina = new THREE.Points(

    geometriaPolvoValentina,
    materialPolvoValentina

);

valentina.add(polvoValentina);


// DESTELLOS DORADOS DE LOS ANILLOS

function crearDestellosAnillos(anillo) {

    const posiciones = [];

    for (let i = 0; i < 80; i++) {

        const angulo = Math.random() * Math.PI * 2;

        const radio = 15.5 + Math.random() * 9;

        posiciones.push(

            Math.cos(angulo) * radio,

            Math.sin(angulo) * radio,

            (Math.random() - 0.5) * 0.2

        );

    }

    const geometria = new THREE.BufferGeometry();

    geometria.setAttribute(

        "position",

        new THREE.Float32BufferAttribute(
            posiciones, 3
        )

    );

    const material = new THREE.PointsMaterial({

        color: 0xffe6a0,
        size: 0.4,
        map: texturaLuminosa,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false

    });

    const destellos = new THREE.Points(
        geometria,
        material
    );

    anillo.add(destellos);

    return destellos;

}

const destellosPrimerAnillo =
    crearDestellosAnillos(anillosValentina);

const destellosSegundoAnillo =
    crearDestellosAnillos(segundosAnillosValentina);

// BIENVENIDA ESPECIAL

const bienvenidaValentina =
    document.getElementById("bienvenidaValentina");

let temporizadorBienvenida;

function mostrarBienvenidaValentina() {

    clearTimeout(temporizadorBienvenida);

    bienvenidaValentina.classList.add("visible");

    temporizadorBienvenida = setTimeout(function () {

        bienvenidaValentina.classList.remove("visible");

    }, 7000);

    console.log(
        "Geometrías:",
        renderizador.info.memory.geometries,
        "Texturas:",
        renderizador.info.memory.textures,
        "Partículas:",
        geometriaPolvoValentina.attributes.position.count
    );

}

// OPTIMIZACIÓN DEL PLANETA VALENTINA

function optimizarValentina() {

    const distancia = camara.position.distanceTo(
        valentina.position
    );

    const cerca = distancia < 120;

    polvoValentina.visible = cerca;

    destellosPrimerAnillo.visible = cerca;

    destellosSegundoAnillo.visible = cerca;

}


// EL CORAZÓN DE VALENTINA

const botonCorazonValentina =
    document.getElementById("botonCorazonValentina");

const ventanaCorazonValentina =
    document.getElementById("ventanaCorazonValentina");

const cerrarCorazonValentina =
    document.getElementById("cerrarCorazonValentina");

let cartaValentinaAbierta = false;


// ABRIR LA CARTA

botonCorazonValentina.addEventListener(
    "click",
    function () {

        cartaValentinaAbierta = true;

        ventanaCorazonValentina.classList.add(
            "visible"
        );

        for (const tecla in teclas) {

            teclas[tecla] = false;

        }

    }
);


// CERRAR LA CARTA

cerrarCorazonValentina.addEventListener(
    "click",
    function () {

        cartaValentinaAbierta = false;

        ventanaCorazonValentina.classList.remove(
            "visible"
        );

    }
);


// MOSTRAR BOTÓN EXCLUSIVO

function actualizarCorazonValentina() {

    const visitandoValentina =

        planetaSeguido === valentina &&
        !viajando;

    botonCorazonValentina.style.display =

        visitandoValentina ? "block" : "none";

}


// HISTORIAS DEL UNIVERSO

const historiasUniverso = [

    {
        nombre: "Mercurio",
        textura: "mercurio.jpg",
        tema: "El tiempo",
        dato: "Un año en Mercurio dura aproximadamente 88 días terrestres.",
        mensaje: "No importa cuánto tiempo pase, siempre encontraré una razón para elegirte."
    },

    {
        nombre: "Venus",
        textura: "venus.jpg",
        tema: "Belleza",
        dato: "Venus es el planeta más caliente del sistema solar debido a su densa atmósfera.",
        mensaje: "Ni siquiera el planeta más brillante del cielo podría competir contigo, amor."
    },

    {
        nombre: "Tierra",
        textura: "tierra.jpg",
        tema: "Hogar",
        dato: "La Tierra es el único planeta donde sabemos que existe vida.",
        mensaje: "Mi hogar no es un lugar, para mi lo eres tú."
    },

    {
        nombre: "Marte",
        textura: "marte.jpg",
        tema: "valentía",
        dato: "En Marte se encuentra el Monte Olimpo, el volcán más grande conocido del sistema solar.",
        mensaje: "Recorrería cualquier distancia para encontrarte."
    },

    {
        nombre: "Júpiter",
        textura: "jupiter.jpg",
        tema: "Protección",
        dato: "Júpiter es el planeta más grande del sistema solar.",
        mensaje: "Yo quisiera ser tu refugio cuando el universo parezca demasiado grande."
    },

    {
        nombre: "Saturno",
        textura: "saturno.jpg",
        tema: "Las promesas",
        dato: "Los anillos de Saturno están formados principalmente por innumerables partículas de hielo.",
        mensaje: "Hay promesas entre nosotros que ni el tiempo podrá rompér."
    },

    {
        nombre: "Urano",
        textura: "urano.jpg",
        tema: "Diferente",
        dato: "Urano tiene una inclinación axial de aproximadamente 98 grados, por lo que gira prácticamente de costado.",
        mensaje: "Me encanta cada pequeña cosa que te hace diferente, eso que te hace ser tú."
    },

    {
        nombre: "Neptuno",
        textura: "neptuno.jpg",
        tema: "Distancia",
        dato: "Neptuno es el planeta más alejado del Sol y tarda aproximadamente 165 años terrestres en completar una órbita.",
        mensaje: "La distancia podrá separar nuestros cuerpos, pero nunca nuestros corazones."
    },

    {
        nombre: "Valentina",
        textura: "",
        tema: "Nuestro amor",
        dato: "Un planeta creado exclusivamente para ti. Sus dos lunas somos nosotros dos y sus anillos representan el beso que nos daremos el dia que se toquen nuestros labios.",
        mensaje: "Entre todos los universos posibles, siempre elegiría aquel en el que existas tú. Te amo."
    }

];


// FUNCIONAMIENTO DE DESCUBRIR

const ventanaDescubrir =
    document.getElementById("ventanaDescubrir");

const listaDescubrir =
    document.getElementById("listaDescubrir");

const cerrarDescubrir =
    document.getElementById("cerrarDescubrir");

let descubrirAbierto = false;


// MOSTRAR INFORMACIÓN

function mostrarHistoria(indice) {

    const historia = historiasUniverso[indice];

    document.getElementById(
        "nombreDescubrir"
    ).textContent = historia.nombre;

    document.getElementById(
        "temaDescubrir"
    ).textContent = historia.tema;

    document.getElementById(
        "datoDescubrir"
    ).textContent = historia.dato;

    document.getElementById(
        "mensajeDescubrir"
    ).textContent = historia.mensaje;

    const tarjetas = document.querySelectorAll(
        ".tarjetaDescubrir"
    );

    tarjetas.forEach(function (tarjeta, i) {

        tarjeta.classList.toggle(
            "activa", i === indice
        );

    });

}


// CREAR LAS TARJETAS UNA SOLA VEZ

historiasUniverso.forEach(function (historia, indice) {

    const tarjeta = document.createElement("button");

    tarjeta.className = "tarjetaDescubrir";

    const esfera = document.createElement("div");

    esfera.className = "esferaDescubrir";

    if (historia.nombre === "Valentina") {

        tarjeta.classList.add("especial");

        esfera.style.background =
            "radial-gradient(circle at 30% 30%, " +
            "#ffb8e0, #ff309f, #650b4a)";

    } else {

        esfera.style.backgroundImage =
            "url('textures/" + historia.textura + "')";

    }

    const nombre = document.createElement("span");

    nombre.textContent = historia.nombre;

    tarjeta.appendChild(esfera);

    tarjeta.appendChild(nombre);

    tarjeta.addEventListener("click", function () {

        mostrarHistoria(indice);

    });

    listaDescubrir.appendChild(tarjeta);

});


// ABRIR DESCUBRIR

function abrirDescubrir() {

    descubrirAbierto = true;

    ventanaDescubrir.classList.add("visible");

    for (const tecla in teclas) {

        teclas[tecla] = false;

    }

    let indice = historiasUniverso.findIndex(
        function (historia) {

            return planetaSeguido !== null &&
                historia.nombre === planetaSeguido.name;

        }
    );

    if (indice === -1) {

        indice = 0;

    }

    mostrarHistoria(indice);

}

// CERRAR DESCUBRIR
cerrarDescubrir.addEventListener("click", function () {

    descubrirAbierto = false;

    ventanaDescubrir.classList.remove("visible");

});

document.getElementById("btnDescubrir")
    .addEventListener("click", abrirDescubrir);


// TEXTURA DE LAS CARTAS SECRETAS

function crearTexturaCarta() {

    const canvas = document.createElement("canvas");

    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");


    // Resplandor dorado

    const brillo = ctx.createRadialGradient(
        128, 128, 20,
        128, 128, 125
    );

    brillo.addColorStop(0, "rgba(255,190,70,0.8)");
    brillo.addColorStop(0.5, "rgba(255,170,40,0.3)");
    brillo.addColorStop(1, "rgba(255,170,40,0)");

    ctx.fillStyle = brillo;

    ctx.fillRect(0, 0, 256, 256);


    // Cuerpo del sobre

    const dorado = ctx.createLinearGradient(
        40, 75, 210, 180
    );

    dorado.addColorStop(0, "#fff0b5");
    dorado.addColorStop(0.5, "#e6af54");
    dorado.addColorStop(1, "#a66a30");

    ctx.fillStyle = dorado;

    ctx.fillRect(40, 75, 176, 110);

    ctx.strokeStyle = "#ffe8a0";
    ctx.lineWidth = 3;

    ctx.strokeRect(40, 75, 176, 110);


    // Pliegues inferiores

    ctx.beginPath();

    ctx.moveTo(40, 185);
    ctx.lineTo(128, 115);
    ctx.lineTo(216, 185);

    ctx.stroke();


    // Solapa superior

    ctx.fillStyle = "#ffda91";

    ctx.beginPath();

    ctx.moveTo(40, 75);
    ctx.lineTo(128, 145);
    ctx.lineTo(216, 75);

    ctx.closePath();

    ctx.fill();
    ctx.stroke();


    // Sello romántico

    ctx.fillStyle = "#a51b59";

    ctx.beginPath();

    ctx.arc(128, 143, 18, 0, Math.PI * 2);

    ctx.fill();


    // Corazón del sello

    ctx.fillStyle = "#ff9cc9";

    ctx.font = "bold 25px Arial";

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("♥", 128, 145);


    // Crear textura para Three.js

    const textura = new THREE.CanvasTexture(canvas);

    textura.colorSpace = THREE.SRGBColorSpace;

    return textura;

}


const texturaCartaSecreta = crearTexturaCarta();


// CARTAS SECRETAS DEL UNIVERSO

const cartasSecretas = [];

function crearCartaSecreta(
    id, planeta, titulo, mensaje, distancia
) {

    const material = new THREE.SpriteMaterial({

        map: texturaCartaSecreta,

        transparent: true,

        depthWrite: false,

        toneMapped: false

    });

    const carta = new THREE.Sprite(material);

    carta.scale.set(7, 7, 1);

    escena.add(carta);

    cartasSecretas.push({

        id: id,

        objeto: carta,

        planeta: planeta,

        titulo: titulo,

        mensaje: mensaje,

        distancia: distancia,

        angulo: Math.random() * Math.PI * 2

    });

}


// CARTA DE MERCURIO

crearCartaSecreta(

    "mercurio",

    mercurio,

    "El día en que te conocí",

    "Sin saberlo, aquel día comenzó a escribirse una de las historias más bonitas de mi vida.",

    10

);


// CARTA DE LA TIERRA

crearCartaSecreta(

    "tierra",

    tierra,

    "Mi lugar favorito",

    "No importa en qué parte del mundo me encuentre. Hablar contigo y llamarte siempre se siente como volver a casa.",

    16

);


// CARTA DE SATURNO

crearCartaSecreta(

    "saturno",

    saturno,

    "Mis promesas",

    "Quiero construir contigo recuerdos que sean más fuertes que el tiempo y más grandes que cualquier distancia. Te amo mi vida.",

    30

);


// CARTA DE NEPTUNO

crearCartaSecreta(

    "neptuno",

    neptuno,

    "A pesar de la distancia",

    "Aunque estemos lejos y nuestros ojos no se alcancen, cada día encuentro una nueva razón para sentirte cerca.",

    20

);


// CARTA DE VALENTINA

crearCartaSecreta(

    "valentina",

    valentina,

    "Nuestro futuro",

    "Mi sueño favorito es aquel en el que ya estemos casados y podamos vivir juntitos. Solo tú y yo.",

    32

);


// ANIMACIÓN DE LAS CARTAS SECRETAS

function actualizarCartasSecretas(delta) {

    const tiempo = performance.now() * 0.001;

    cartasSecretas.forEach(function (carta) {

        carta.angulo += delta * 0.12;


        // Posición alrededor del planeta

        carta.objeto.position.set(

            carta.planeta.position.x +
            Math.cos(carta.angulo) * carta.distancia,

            carta.planeta.position.y +
            5 + Math.sin(tiempo * 1.5 + carta.angulo) * 1.5,

            carta.planeta.position.z +
            Math.sin(carta.angulo) * carta.distancia

        );


        // Inclinación suave

        carta.objeto.material.rotation =

            Math.sin(tiempo * 0.8) * 0.12;


        // Resplandor pulsante

        carta.objeto.material.opacity =

            0.85 + Math.sin(tiempo * 2) * 0.15;

            // COLOR SEGÚN EL ESTADO DEL RECUERDO

            if (recuerdosEncontrados.includes(carta.id)) {

                carta.objeto.material.color.setHex(0xff80d5);

            } else {

                carta.objeto.material.color.setHex(0xffffff);

            }


        // Optimización por distancia

        const distanciaCamara =

            camara.position.distanceTo(
                carta.objeto.position
            );

        carta.objeto.visible = distanciaCamara < 100;

    });

}


// LECTURA DE CARTAS SECRETAS

const ventanaCartaSecreta =
    document.getElementById("ventanaCartaSecreta");

const cerrarCartaSecreta =
    document.getElementById("cerrarCartaSecreta");

let cartaSecretaAbierta = false;

let recuerdosEncontrados = [];

let guardadoDisponible = true;


// RECUPERAR RECUERDOS GUARDADOS

try {

    recuerdosEncontrados = JSON.parse(
        localStorage.getItem("recuerdosUniverso") || "[]"
    );

    if (!Array.isArray(recuerdosEncontrados)) {

        recuerdosEncontrados = [];

    }

} catch (error) {

    recuerdosEncontrados = [];

}


// ABRIR CARTA SECRETA

function abrirCartaSecreta(carta) {

    const nuevoRecuerdo =

        !recuerdosEncontrados.includes(carta.id);


    // Guardar si es un nuevo recuerdo

    if (nuevoRecuerdo) {

        recuerdosEncontrados.push(carta.id);

    }

    try {

        localStorage.setItem(
            "recuerdosUniverso",
            JSON.stringify(recuerdosEncontrados)
        );

        guardadoDisponible = true;

    } catch (error) {

        guardadoDisponible = false;

    }


    // Mostrar contenido

    document.getElementById(
        "tituloCartaSecreta"
    ).textContent = carta.titulo;

    document.getElementById(
        "origenCartaSecreta"
    ).textContent = carta.planeta.name + " · Carta perdida";

    document.getElementById(
        "mensajeCartaSecreta"
    ).textContent = carta.mensaje;


    // Diferenciar cartas nuevas y encontradas

    document.getElementById(
        "estadoCartaSecreta"
    ).textContent = nuevoRecuerdo

        ? "✦ HAS ENCONTRADO UN RECUERDO ✦"

        : "✦ UN RECUERDO DE NUESTRO UNIVERSO ✦";


    document.querySelector(
        ".recuerdoGuardado"
    ).textContent = guardadoDisponible

        ? "✓ Recuerdo guardado"

        : "Recuerdo disponible durante esta visita";


    // Abrir ventana

    cartaSecretaAbierta = true;

    ventanaCartaSecreta.classList.add("visible");


    // Detener movimiento del teclado

    for (const tecla in teclas) {

        teclas[tecla] = false;

    }

}

//CERRAR CARTA SECRETA
cerrarCartaSecreta.addEventListener(
    "click",
    function () {

        cartaSecretaAbierta = false;

        ventanaCartaSecreta.classList.remove(
            "visible"
        );


        // Regresar al álbum si venimos desde él

        if (leyendoDesdeAlbum) {

            leyendoDesdeAlbum = false;

            actualizarAlbumRecuerdos();

            albumRecuerdosAbierto = true;

            ventanaRecuerdos.classList.add(
                "visible"
            );

        }

    }
);



// ÁLBUM OUR MEMORIES

const btnRecuerdos =
    document.getElementById("btnRecuerdos");

const ventanaRecuerdos =
    document.getElementById("ventanaRecuerdos");

const cerrarRecuerdos =
    document.getElementById("cerrarRecuerdos");

const listaRecuerdos =
    document.getElementById("listaRecuerdos");

let albumRecuerdosAbierto = false;

let leyendoDesdeAlbum = false;


// ACTUALIZAR EL ÁLBUM

function actualizarAlbumRecuerdos() {

    listaRecuerdos.innerHTML = "";

    let cantidadEncontrados = 0;


    cartasSecretas.forEach(function (carta) {

        const encontrada =

            recuerdosEncontrados.includes(carta.id);


        const tarjeta = document.createElement("button");

        tarjeta.className = "tarjetaRecuerdo";


        const icono = document.createElement("span");

        icono.className = "iconoTarjetaRecuerdo";


        const textos = document.createElement("div");

        textos.className = "textosTarjetaRecuerdo";


        const titulo = document.createElement("p");

        titulo.className = "tituloRecuerdo";


        const origen = document.createElement("p");

        origen.className = "origenRecuerdo";


        if (encontrada) {

            cantidadEncontrados++;

            icono.textContent = "💌";

            titulo.textContent = carta.titulo;

            origen.textContent = carta.planeta.name;


            tarjeta.addEventListener("click", function () {

                leyendoDesdeAlbum = true;

                ventanaRecuerdos.classList.remove(
                    "visible"
                );

                albumRecuerdosAbierto = false;

                abrirCartaSecreta(carta);

            });

        } else {

            tarjeta.classList.add("bloqueada");

            tarjeta.disabled = true;

            icono.textContent = "🔒";

            titulo.textContent = "Recuerdo desconocido";

            origen.textContent =
                "En algún lugar del universo...";

        }


        textos.appendChild(titulo);

        textos.appendChild(origen);

        tarjeta.appendChild(icono);

        tarjeta.appendChild(textos);

        listaRecuerdos.appendChild(tarjeta);

    });


    // Actualizar contador

    document.getElementById(
        "contadorRecuerdos"
    ).textContent =

        cantidadEncontrados + " de " +
        cartasSecretas.length +
        " recuerdos encontrados";


    // Actualizar barra

    const porcentaje =

        cantidadEncontrados /
        cartasSecretas.length * 100;


    document.getElementById(
        "progresoRecuerdos"
    ).style.width = porcentaje + "%";


    // Mensaje al encontrar todas las cartas

    document.getElementById(
        "mensajeAlbumCompleto"
    ).textContent =

        cantidadEncontrados === cartasSecretas.length

        ? "Has encontrado todos nuestros recuerdos, pero nuestra historia apenas está comenzando. ♥"

        : "";

}


// ABRIR ÁLBUM

btnRecuerdos.addEventListener("click", function () {

    actualizarAlbumRecuerdos();

    albumRecuerdosAbierto = true;

    ventanaRecuerdos.classList.add("visible");

    for (const tecla in teclas) {

        teclas[tecla] = false;

    }

});


// CERRAR ÁLBUM

cerrarRecuerdos.addEventListener("click", function () {

    albumRecuerdosAbierto = false;

    ventanaRecuerdos.classList.remove("visible");

});


// MÚSICA AMBIENTAL DEL UNIVERSO

const musicaUniverso =
    document.getElementById("musicaUniverso");

const btnSonido =
    document.getElementById("btnSonido");

const iconoSonido =
    document.getElementById("iconoSonido");

const textoSonido =
    document.getElementById("textoSonido");


let sonidoActivado = false;

let transicionSonido = null;

const volumenMusica = 0.30;

musicaUniverso.volume = 0;


// TRANSICIÓN SUAVE DEL VOLUMEN

function cambiarVolumen(volumenFinal) {

    clearInterval(transicionSonido);

    transicionSonido = setInterval(function () {

        const diferencia =
            volumenFinal - musicaUniverso.volume;

        if (Math.abs(diferencia) <= 0.02) {

            musicaUniverso.volume = volumenFinal;

            clearInterval(transicionSonido);

            if (volumenFinal === 0) {

                musicaUniverso.pause();

            }

            return;

        }

        musicaUniverso.volume = Math.max(

            0,

            Math.min(

                1,

                musicaUniverso.volume +
                Math.sign(diferencia) * 0.02

            )

        );

    }, 100);

}


// ACTIVAR Y DESACTIVAR MÚSICA

btnSonido.addEventListener("click", async function () {

    sonidoActivado = !sonidoActivado;

    if (sonidoActivado) {

        try {

            await musicaUniverso.play();

            if (!sonidoActivado) return;

            cambiarVolumen(volumenMusica);

            btnSonido.classList.add("activo");

            iconoSonido.textContent = "♫";

            textoSonido.textContent = "Activado";

        } catch (error) {

            sonidoActivado = false;

            musicaUniverso.pause();

            btnSonido.classList.remove("activo");

            iconoSonido.textContent = "♫";

            textoSonido.textContent = "Sonido";

            console.error(
                "No se pudo reproducir la música:",
                error
            );

        }

    } else {

        cambiarVolumen(0);

        btnSonido.classList.remove("activo");

        iconoSonido.textContent = "♫";

        textoSonido.textContent = "Sonido";

    }

});


// PORTADA CINEMATOGRÁFICA

const portadaUniverso =
    document.getElementById("portadaUniverso");

const comenzarViaje =
    document.getElementById("comenzarViaje");

const estrellasPortada =
    document.getElementById("estrellasPortada");

let portadaActiva = true;


// CREAR PARTÍCULAS DORADAS

for (let i = 0; i < 35; i++) {

    const particula = document.createElement("div");

    particula.className = "particulaPortada";

    particula.style.left =
        Math.random() * 100 + "%";

    particula.style.animationDuration =
        8 + Math.random() * 12 + "s";

    particula.style.animationDelay =
        -Math.random() * 15 + "s";

    estrellasPortada.appendChild(particula);

}


// COMENZAR NUESTRO VIAJE

comenzarViaje.addEventListener("click", function () {

    comenzarViaje.disabled = true;

    portadaUniverso.classList.add("oculta");


    // Activar la música ambiental

    if (!sonidoActivado) {

        btnSonido.click();

    }


    // Limpiar las teclas

    for (const tecla in teclas) {

        teclas[tecla] = false;

    }


    // Eliminar las partículas después de la transición

    setTimeout(function () {

        portadaUniverso.style.display = "none";

        estrellasPortada.innerHTML = "";

        portadaActiva = false;

    }, 2000);

});


// CÁMARA CINEMATOGRÁFICA DE LA PORTADA

let anguloPortada = Math.atan2(

    camara.position.z,

    camara.position.x

);

function actualizarCamaraPortada(delta) {

    anguloPortada += delta * 0.04;

    camara.position.set(

        Math.cos(anguloPortada) * 450,

        280,

        Math.sin(anguloPortada) * 450

    );

    camara.lookAt(0, 0, 0);

    giroHorizontal = camara.rotation.y;

    giroVertical = camara.rotation.x;

}


// ADAPTAR A DIFERENTES PANTALLAS

window.addEventListener("resize", function () {

    camara.aspect =
        window.innerWidth / window.innerHeight;

    camara.updateProjectionMatrix();

    renderizador.setSize(
        window.innerWidth,
        window.innerHeight
    );

});


// ANIMAR EL UNIVERSO

function animar() {

    requestAnimationFrame(animar);

    // PAUSAR UNIVERSO DURANTE LA LECTURA

    if (

        cartaValentinaAbierta ||
        descubrirAbierto ||
        cartaSecretaAbierta ||
        albumRecuerdosAbierto

    ) {

        relojMovimiento.getDelta();

        return;

    }

    // Movimiento de las estrellas

    estrellas.rotation.y += 0.00005;


    // Rotación del Sol

    sol.rotation.y += 0.002;

    // ANIMACIÓN DE LA ACTIVIDAD SOLAR

    const tiempoSolar = performance.now() * 0.001;

    materialCorona.uniforms.tiempo.value = tiempoSolar;

    plasmaSolar.rotation.y += 0.003;

    plasmaSolar.rotation.x += 0.001;

    llamaradas.forEach(function (llamarada) {

        const pulso = Math.sin(
            tiempoSolar * 1.5 + llamarada.fase
        );

        llamarada.objeto.material.opacity =
            0.65 + pulso * 0.25;

    });

    materialPlasma.opacity =
        0.65 + Math.sin(tiempoSolar * 2) * 0.15;


    // Resplandor solar

    const pulso = 110 + Math.sin(Date.now() * 0.001) * 5;

    resplandorSol.scale.set(pulso, pulso, 1);

    // DESTELLOS ESTELARES

    estrellasBrillantes.rotation.y += 0.00005;

    materialBrillantes.opacity =
        0.8 + Math.sin(performance.now() * 0.001) * 0.15;


    // Movimiento de los planetas

    planetas.forEach(function (planeta) {

        planeta.angulo += planeta.velocidad;

        planeta.objeto.position.x =
            Math.cos(planeta.angulo) * planeta.distancia;

        planeta.objeto.position.z =
            Math.sin(planeta.angulo) * planeta.distancia;

        planeta.objeto.rotation.y += 0.005;

    });


    // MOVIMIENTO DE LAS NUBES

    nubes.rotation.y += 0.001;


    // ÓRBITA DE LA LUNA

    anguloLuna += 0.008;

    luna.position.x =
        tierra.position.x + Math.cos(anguloLuna) * 12;

    luna.position.y =
        tierra.position.y + Math.sin(anguloLuna) * 0.8;

    luna.position.z =
        tierra.position.z + Math.sin(anguloLuna) * 12;

    luna.rotation.y += 0.002;

    // MOVIMIENTO DE LAS LUNAS DE VALENTINA

    anguloLunasValentina += 0.003;


    // LUNA ROSADA

    lunaRosa.position.set(

        valentina.position.x +
            Math.cos(anguloLunasValentina) * 32,

        valentina.position.y +
            Math.sin(anguloLunasValentina) * 8,

        valentina.position.z +
            Math.sin(anguloLunasValentina) * 32

    );


    // LUNA VIOLETA

    lunaVioleta.position.set(

        valentina.position.x +
            Math.cos(anguloLunasValentina + Math.PI) * 39,

        valentina.position.y +
            Math.sin(anguloLunasValentina + Math.PI) * 10,

        valentina.position.z +
            Math.sin(anguloLunasValentina + Math.PI) * 39

    );

    lunaRosa.rotation.y += 0.002;

    lunaVioleta.rotation.y += 0.002;

    const delta = Math.min(relojMovimiento.getDelta(), 0.05);

    
    if (portadaActiva) {

        actualizarCamaraPortada(delta);

    } else if (viajando) {

        actualizarViaje(delta);

    } else {

        seguirPlaneta();

        moverCamara(delta);

    }

    botonSalirOrbita.style.display =
        planetaSeguido !== null ? "block" : "none";

    // Actualizar cámara
    optimizarValentina();

    actualizarCorazonValentina();

    actualizarCartasSecretas(delta);

    renderizador.render(escena, camara);
}

animar();


