/* =========================================================
   CoreWeb — movimento
   1. Preferências   2. Mola + laço central   3. Curva de mola no CSS
   4. Revelação ao rolar   5. Rolagem (parallax, header, progresso)
   6. Letreiro   7. Toque com mola + botões magnéticos
   8. Grade de pixels   9. Acordeão   10. Menu do celular
   ========================================================= */

(() => {
  const raiz = document.documentElement;

  // ---------- 1. Preferências ----------
  // Se a pessoa pediu menos movimento ao sistema, nenhum efeito roda.
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Mouse de verdade (não toque): só aí os botões ficam magnéticos.
  const temMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- 2. Mola + laço central ----------
  // Uma mola puxa "valor" em direção a "alvo". A rigidez é a força da mola;
  // o amortecimento é o atrito que faz ela parar de balançar.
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

  // Um único requestAnimationFrame para o site todo. Cada efeito registra
  // uma função; quando ela devolve false, sai da lista. Sem tarefas, o laço
  // para e o navegador descansa.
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

  // ---------- 3. Curva de mola no CSS ----------
  // Simula a mola de 0 a 1 e transforma o caminho numa curva linear(...).
  // Assim as transições do CSS também usam física de mola.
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

  // ---------- 8. Grade de pixels (montada antes da revelação) ----------
  // Barras que sobem da esquerda para a direita: "antes" e "depois" do site.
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

  // ---------- 10. Menu do celular (funciona mesmo com movimento reduzido) ----------
  const botaoMenu = document.querySelector(".menu-botao");
  const menu = document.getElementById("menu");

  function definirMenu(abrir) {
    botaoMenu.setAttribute("aria-expanded", String(abrir));
    botaoMenu.textContent = abrir ? "Fechar" : "Menu";
    document.body.classList.toggle("menu-aberto", abrir);
  }

  botaoMenu.addEventListener("click", () => {
    definirMenu(botaoMenu.getAttribute("aria-expanded") !== "true");
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) definirMenu(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") definirMenu(false);
  });

  // ---------- 5a. Header e barra de progresso (sem animação, só estado) ----------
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

  // Quem navega pelo teclado precisa ver o menu.
  header.addEventListener("focusin", () => header.classList.remove("escondido"));

  // A partir daqui, só efeitos de movimento.
  if (reduzir) {
    addEventListener("scroll", atualizarHeader, { passive: true });
    atualizarHeader();
    return;
  }

  raiz.classList.add("anima");

  // ---------- 4. Revelação ao rolar ----------
  // Em grupos, cada filho ganha um índice: o CSS usa --i para atrasar um
  // pouquinho cada um, e eles entram em sequência.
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

  // ---------- 5b. Parallax ----------
  const inicio = document.getElementById("inicio");
  const camadas = [...document.querySelectorAll("[data-vel]")].map((el) => ({
    el,
    vel: parseFloat(el.dataset.vel),
  }));
  const deslizantes = [...document.querySelectorAll("[data-desliza]")].map((el) => ({
    el,
    direcao: parseFloat(el.dataset.desliza),
  }));

  // O mouse no topo mexe as camadas; a mola deixa o movimento macio.
  const mouseX = new Mola(0, { rigidez: 60, amortecimento: 14 });
  const mouseY = new Mola(0, { rigidez: 60, amortecimento: 14 });

  let rolou = true;
  let cenaAtiva = false;

  function aplicarCena() {
    const y = scrollY;
    const alturaInicio = inicio.offsetHeight;

    // camadas do símbolo: quanto maior o data-vel, mais rápido sobe
    if (y < alturaInicio + 200) {
      camadas.forEach(({ el, vel }) => {
        const dx = mouseX.valor * vel * 40;
        const dy = -y * vel * 0.5 + mouseY.valor * vel * 40;
        el.style.translate = `${dx.toFixed(2)}px ${dy.toFixed(2)}px`;
      });
    }

    // linhas do título de contato andam para lados opostos
    // (no celular andam menos, para não sair da tela)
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

  // ---------- 6. Letreiro ----------
  // Corre sozinho e acelera conforme a velocidade da rolagem, no sentido dela.
  const letreiro = document.querySelector(".letreiro");
  const trilho = document.querySelector(".letreiro-trilho");
  const original = trilho.innerHTML;
  while (trilho.scrollWidth < innerWidth * 1.5) trilho.innerHTML += original;
  trilho.innerHTML += trilho.innerHTML; // duas metades iguais para dar a volta sem emenda

  let posicao = 0;
  let sentido = 1;
  let velocidadeRolagem = 0;
  const impulso = new Mola(0, { rigidez: 30, amortecimento: 10 });
  let letreiroVisivel = false;
  let letreiroAtivo = false;

  function correrLetreiro(dt) {
    if (!letreiroVisivel) {
      letreiroAtivo = false;
      return false;
    }
    impulso.alvo = Math.min(Math.abs(velocidadeRolagem) * 0.35, 900);
    velocidadeRolagem *= 0.9;
    impulso.passo(dt);

    const metade = trilho.scrollWidth / 2;
    posicao -= (60 + impulso.valor) * sentido * dt;
    if (posicao <= -metade) posicao += metade;
    if (posicao > 0) posicao -= metade;
    trilho.style.transform = `translate3d(${posicao.toFixed(2)}px, 0, 0)`;
  }

  new IntersectionObserver(([entrada]) => {
    letreiroVisivel = entrada.isIntersecting;
    if (letreiroVisivel && !letreiroAtivo) {
      letreiroAtivo = true;
      animar(correrLetreiro);
    }
  }).observe(letreiro);

  // ---------- 5c. Eventos de rolagem e mouse ----------
  let yAnterior = scrollY;
  let tempoAnterior = performance.now();

  addEventListener(
    "scroll",
    () => {
      const agora = performance.now();
      const dy = scrollY - yAnterior;
      const dt = Math.max((agora - tempoAnterior) / 1000, 1 / 120);
      velocidadeRolagem = dy / dt;
      if (dy !== 0) sentido = dy > 0 ? 1 : -1;
      yAnterior = scrollY;
      tempoAnterior = agora;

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

  atualizarHeader();
  acordarCena();

  // ---------- 7. Toque com mola + botões magnéticos ----------
  // Ao apertar, o elemento encolhe; ao soltar, a mola devolve com um
  // pequeno balanço. Usamos as propriedades "scale" e "translate" (e não
  // "transform") para não brigar com a animação de revelação.
  const tocaveis = document.querySelectorAll(
    ".botao, .bloco-cta, .menu-botao, .servico, .projeto, .pessoa"
  );

  tocaveis.forEach((el) => {
    const forte = el.matches(".botao, .bloco-cta, .menu-botao");
    const encolhe = forte ? 0.93 : 0.98;
    const magnetico = temMouse && el.matches(".botao, .bloco-cta");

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
        x.alvo = (e.clientX - (caixa.left + caixa.width / 2) + x.valor) * 0.25;
        y.alvo = (e.clientY - (caixa.top + caixa.height / 2) + y.valor) * 0.35;
        acordar();
      });
    }
  });

  // ---------- 9. Acordeão das dúvidas ----------
  // A altura da resposta abre e fecha com mola, no lugar do "pulo" padrão.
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
