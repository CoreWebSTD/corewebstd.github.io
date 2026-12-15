(() => {
  const raiz = document.documentElement;

  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const temMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

  class Mola {
    constructor(valor = 0, { rigidez = 170, amortecimento = 22, massa = 1 } = {}) {
      this.valor = valor;
      this.alvo = valor;
      this.velocidade = 0;
      this.rigidez = rigidez;
      this.amortecimento = amortecimento;
      this.massa = massa;
    }

    passo(dt) {
      const forca =
        -this.rigidez * (this.valor - this.alvo) -
        this.amortecimento * this.velocidade;
      this.velocidade += (forca / this.massa) * dt;
      this.valor += this.velocidade * dt;
    }

    get parada() {
      const parou =
        Math.abs(this.velocidade) < 0.01 &&
        Math.abs(this.valor - this.alvo) < 0.001;
      if (parou) {
        this.valor = this.alvo;
        this.velocidade = 0;
      }
      return parou;
    }
  }

  const tarefas = new Set();
  let rodando = false;
  let ultimoQuadro = 0;

  function quadro(agora) {
    const dt = Math.min((agora - ultimoQuadro) / 1000, 1 / 30);
    ultimoQuadro = agora;
    for (const tarefa of tarefas) {
      if (tarefa(dt) === false) tarefas.delete(tarefa);
    }
    if (tarefas.size) requestAnimationFrame(quadro);
    else rodando = false;
  }

  function animar(tarefa) {
    tarefas.add(tarefa);
    if (!rodando) {
      rodando = true;
      ultimoQuadro = performance.now();
      requestAnimationFrame(quadro);
    }
  }

  function curvaDeMola(rigidez = 170, amortecimento = 19) {
    const mola = new Mola(0, { rigidez, amortecimento });
    mola.alvo = 1;
    const pontos = [];
    const dt = 1 / 60;
    let tempo = 0;
    while (tempo < 3) {
      mola.passo(dt);
      tempo += dt;
      pontos.push(mola.valor);
      if (Math.abs(mola.velocidade) < 0.02 && Math.abs(mola.valor - 1) < 0.003) break;
    }
    const salto = Math.max(1, Math.floor(pontos.length / 48));
    const amostra = [0];
    for (let i = salto - 1; i < pontos.length - 1; i += salto) {
      amostra.push(+pontos[i].toFixed(4));
    }
    amostra.push(1);
    return { curva: `linear(${amostra.join(", ")})`, duracao: tempo };
  }

  if (CSS.supports("transition-timing-function", "linear(0, 1)")) {
    const { curva, duracao } = curvaDeMola();
    raiz.style.setProperty("--mola", curva);
    raiz.style.setProperty("--mola-duracao", `${duracao.toFixed(2)}s`);
  }

  const matriz = document.querySelector(".matriz");
  if (matriz) {
    const alturas = [1, 1, 2, 2, 2, 3, 3, 4, 5, 5, 6, 7];
    const linhas = 7;
    const frag = document.createDocumentFragment();
    for (let linha = 0; linha < linhas; linha++) {
      const nivel = linhas - linha;
      alturas.forEach((altura, coluna) => {
        const quadrado = document.createElement("span");
        if (nivel === altura) quadrado.className = "topo";
        else if (nivel < altura) quadrado.className = "aceso";
        quadrado.style.setProperty("--d", `${coluna * 70 + nivel * 45}ms`);
        frag.append(quadrado);
      });
    }
    matriz.append(frag);
  }

  const botaoMenu = document.querySelector(".menu-botao");
  const menu = document.getElementById("menu");

  function definirMenu(abrir) {
    botaoMenu.setAttribute("aria-expanded", String(abrir));
    botaoMenu.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
    document.body.classList.toggle("menu-aberto", abrir);
  }

  matchMedia("(min-width: 961px)").addEventListener("change", (e) => {
    if (e.matches) definirMenu(false);
  });

  botaoMenu.addEventListener("click", () => {
    definirMenu(botaoMenu.getAttribute("aria-expanded") !== "true");
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) definirMenu(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") definirMenu(false);
  });

  const header = document.querySelector("header");
  let ultimoY = scrollY;

  function atualizarHeader() {
    const y = scrollY;
    const total = document.documentElement.scrollHeight - innerHeight;
    raiz.style.setProperty("--progresso", total > 0 ? (y / total).toFixed(4) : 0);

    const menuAberto = document.body.classList.contains("menu-aberto");
    if (!menuAberto && y > 160 && y > ultimoY + 4) header.classList.add("escondido");
    else if (y < ultimoY - 4 || y < 160) header.classList.remove("escondido");
    ultimoY = y;
  }

  header.addEventListener("focusin", () => header.classList.remove("escondido"));

  if (reduzir) {
    addEventListener("scroll", atualizarHeader, { passive: true });
    atualizarHeader();
    return;
  }

  raiz.classList.add("anima");

  document.querySelectorAll("[data-revelar-grupo]").forEach((grupo) => {
    grupo.querySelectorAll("[data-revelar]").forEach((el, i) => {
      el.style.setProperty("--i", i);
    });
  });

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("visivel");
        observador.unobserve(entrada.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );

  document
    .querySelectorAll("[data-revelar], h1, #contato h2, .simbolo, .matriz")
    .forEach((el) => observador.observe(el));

  const inicio = document.getElementById("inicio");
  const camadas = [...document.querySelectorAll("[data-vel]")].map((el) => ({
    el,
    vel: parseFloat(el.dataset.vel),
  }));
  const deslizantes = [...document.querySelectorAll("[data-desliza]")].map((el) => ({
    el,
    direcao: parseFloat(el.dataset.desliza),
  }));

  const mouseX = new Mola(0, { rigidez: 60, amortecimento: 14 });
  const mouseY = new Mola(0, { rigidez: 60, amortecimento: 14 });

  let rolou = true;
  let cenaAtiva = false;

  function aplicarCena() {
    const y = scrollY;
    const alturaInicio = inicio.offsetHeight;

    if (y < alturaInicio + 200) {
      camadas.forEach(({ el, vel }) => {
        const dx = mouseX.valor * vel * 40;
        const dy = -y * vel * 0.5 + mouseY.valor * vel * 40;
        el.style.translate = `${dx.toFixed(2)}px ${dy.toFixed(2)}px`;
      });
    }

    const distancia = Math.min(80, innerWidth * 0.04);
    deslizantes.forEach(({ el, direcao }) => {
      const caixa = el.getBoundingClientRect();
      if (caixa.bottom < -100 || caixa.top > innerHeight + 100) return;
      const progresso = (caixa.top + caixa.height / 2 - innerHeight / 2) / innerHeight;
      el.style.translate = `${(progresso * direcao * distancia).toFixed(2)}px 0`;
    });
  }

  function cena(dt) {
    mouseX.passo(dt);
    mouseY.passo(dt);
    const mouseMexendo = !(mouseX.parada && mouseY.parada);
    if (!rolou && !mouseMexendo) {
      cenaAtiva = false;
      return false;
    }
    rolou = false;
    aplicarCena();
  }

  function acordarCena() {
    if (cenaAtiva) return;
    cenaAtiva = true;
    animar(cena);
  }

  addEventListener(
    "scroll",
    () => {
      atualizarHeader();
      rolou = true;
      acordarCena();
    },
    { passive: true }
  );

  if (temMouse) {
    inicio.addEventListener("pointermove", (e) => {
      mouseX.alvo = (e.clientX / innerWidth) * 2 - 1;
      mouseY.alvo = (e.clientY / innerHeight) * 2 - 1;
      acordarCena();
    });
    inicio.addEventListener("pointerleave", () => {
      mouseX.alvo = 0;
      mouseY.alvo = 0;
      acordarCena();
    });
  }

  if (temMouse) {
    const lanterna = document.createElement("div");
    lanterna.className = "lanterna";
    lanterna.setAttribute("aria-hidden", "true");
    document.body.prepend(lanterna);
    const luzX = new Mola(innerWidth / 2, { rigidez: 60, amortecimento: 14 });
    const luzY = new Mola(innerHeight / 2, { rigidez: 60, amortecimento: 14 });
    let luzAtiva = false;
    let primeira = true;

    function moverLuz(dt) {
      luzX.passo(dt);
      luzY.passo(dt);
      lanterna.style.translate = `${luzX.valor.toFixed(1)}px ${luzY.valor.toFixed(1)}px`;
      if (luzX.parada && luzY.parada) {
        luzAtiva = false;
        return false;
      }
    }

    document.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        luzX.alvo = e.clientX;
        luzY.alvo = e.clientY;
        if (primeira) {
          luzX.valor = e.clientX;
          luzY.valor = e.clientY;
          primeira = false;
        }
        lanterna.classList.add("acesa");
        if (!luzAtiva) {
          luzAtiva = true;
          animar(moverLuz);
        }
      },
      { passive: true }
    );

    document.documentElement.addEventListener("pointerleave", () => {
      lanterna.classList.remove("acesa");
    });
  }

  atualizarHeader();
  acordarCena();

  const tocaveis = document.querySelectorAll(
    ".botao, .bloco-cta, .menu-botao, .servico, .projeto, .pessoa"
  );

  tocaveis.forEach((el) => {
    const forte = el.matches(".botao, .bloco-cta, .menu-botao");
    const encolhe = forte ? 0.93 : 0.98;

    const magnetico = temMouse && el.matches(".botao");

    const escala = new Mola(1, { rigidez: 420, amortecimento: 20 });
    const x = new Mola(0, { rigidez: 170, amortecimento: 14 });
    const y = new Mola(0, { rigidez: 170, amortecimento: 14 });
    let ativo = false;

    function desenhar(dt) {
      escala.passo(dt);
      x.passo(dt);
      y.passo(dt);
      el.style.scale = escala.valor.toFixed(4);
      if (magnetico) el.style.translate = `${x.valor.toFixed(2)}px ${y.valor.toFixed(2)}px`;
      if (escala.parada && x.parada && y.parada) {
        ativo = false;
        return false;
      }
    }

    function acordar() {
      if (ativo) return;
      ativo = true;
      animar(desenhar);
    }

    el.addEventListener("pointerdown", () => {
      escala.alvo = encolhe;
      acordar();
    });
    el.addEventListener("pointerup", () => {
      escala.alvo = 1;
      acordar();
    });
    ["pointerleave", "pointercancel"].forEach((tipo) =>
      el.addEventListener(tipo, () => {
        escala.alvo = 1;
        x.alvo = 0;
        y.alvo = 0;
        acordar();
      })
    );

    if (magnetico) {
      el.addEventListener("pointermove", (e) => {
        const caixa = el.getBoundingClientRect();

        const limitar = (valor, max) => Math.max(-max, Math.min(max, valor));
        x.alvo = limitar((e.clientX - (caixa.left + caixa.width / 2) + x.valor) * 0.15, 6);
        y.alvo = limitar((e.clientY - (caixa.top + caixa.height / 2) + y.valor) * 0.2, 4);
        acordar();
      });
    }
  });

  function brilhoNoCursor(area, face) {
    const brilho = new Mola(0, { rigidez: 120, amortecimento: 20 });
    let ativo = false;

    function desenhar(dt) {
      brilho.passo(dt);
      face.style.setProperty("--brilho", Math.max(0, brilho.valor).toFixed(3));
      if (brilho.parada) {
        ativo = false;
        return false;
      }
    }

    function acordar() {
      if (ativo) return;
      ativo = true;
      animar(desenhar);
    }

    area.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const caixa = area.getBoundingClientRect();
      face.style.setProperty("--mx", `${(((e.clientX - caixa.left) / caixa.width) * 100).toFixed(1)}%`);
      face.style.setProperty("--my", `${(((e.clientY - caixa.top) / caixa.height) * 100).toFixed(1)}%`);
      brilho.alvo = 1;
      acordar();
    });

    area.addEventListener("pointerleave", () => {
      brilho.alvo = 0;
      acordar();
    });
  }

  if (temMouse) {
    document.querySelectorAll(".servico, .pessoa").forEach((cartao) => {
      brilhoNoCursor(cartao, cartao.querySelector(".servico-face, .pessoa-face"));
    });
  }

  document.querySelectorAll(".perguntas details").forEach((item) => {
    const pergunta = item.querySelector("summary");
    const resposta = item.querySelector(".resposta");
    const altura = new Mola(0, { rigidez: 260, amortecimento: 26 });
    let ativo = false;

    function desenhar(dt) {
      altura.passo(dt);
      resposta.style.height = `${Math.max(0, altura.valor)}px`;
      if (!altura.parada) return;
      ativo = false;
      if (altura.alvo === 0) {
        item.open = false;
        item.classList.remove("fechando");
      }
      resposta.style.height = "";
      return false;
    }

    pergunta.addEventListener("click", (e) => {
      e.preventDefault();
      const abrindo = !item.open || item.classList.contains("fechando");
      if (!ativo) altura.valor = item.open ? resposta.offsetHeight : 0;

      if (abrindo) {
        item.open = true;
        item.classList.remove("fechando");
        altura.alvo = resposta.scrollHeight;
      } else {
        item.classList.add("fechando");
        altura.alvo = 0;
      }
      resposta.style.height = `${altura.valor}px`;

      if (!ativo) {
        ativo = true;
        animar(desenhar);
      }
    });
  });
})();
