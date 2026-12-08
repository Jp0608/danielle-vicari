// Atuação: os quatro posts são abas. Clique, toque, Enter/espaço e as setas do teclado trocam a área; a lista embaixo
// troca por fusão. A rolagem nunca troca nada.
// No celular os posts viram uma pilha, um por cima do outro e cada um torto para um lado (data-pos: 0 é o de cima):
// arrastar o de cima para o lado o manda para o fim da pilha e escolhe o seguinte. O arrasto só pega o gesto de lado
// (touch-action: pan-y), então a rolagem da página continua sendo a do aparelho.
import { desktop, REDUZIDO } from './ease.js';

export function tratamentos() {
  const lista = document.querySelector('.trat__cards');
  if (!lista) return;
  const abas = [...lista.querySelectorAll('[role="tab"]')];
  const paineis = abas.map((a) => document.getElementById(a.getAttribute('aria-controls')));
  const pontos = [...document.querySelectorAll('.trat__pontos i')];
  const n = abas.length;
  let ativo = Math.max(0, abas.findIndex((a) => a.classList.contains('is-ativo')));

  function escolhe(i, foca = false) {
    ativo = i;
    abas.forEach((a, k) => {
      const on = k === i;
      a.classList.toggle('is-ativo', on);
      a.setAttribute('aria-selected', String(on));
      a.tabIndex = on ? 0 : -1;
      a.dataset.pos = String((k - i + n) % n);
      paineis[k].classList.toggle('is-ativo', on);
      paineis[k].toggleAttribute('inert', !on);
    });
    pontos.forEach((p, k) => p.classList.toggle('is-ativo', k === i));
    if (foca) abas[i].focus({ preventScroll: true });
  }

  let arrastou = false;
  abas.forEach((a, i) => {
    a.addEventListener('click', () => { if (!arrastou) escolhe(i); });
    a.addEventListener('keydown', (e) => {
      const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (passo) { e.preventDefault(); escolhe((i + passo + n) % n, true); }
      if (e.key === 'Home') { e.preventDefault(); escolhe(0, true); }
      if (e.key === 'End') { e.preventDefault(); escolhe(n - 1, true); }
    });
  });
  escolhe(ativo);

  // o arrasto da pilha (só no celular)
  let carta = null, x0 = 0, y0 = 0, dx = 0, id = null;
  const solta = (c) => { c.classList.remove('is-arrastando'); c.style.removeProperty('--dx'); c.style.removeProperty('--dy'); };

  lista.addEventListener('pointerdown', (e) => {
    if (desktop() || carta) return;
    const c = e.target.closest('[role="tab"]');
    if (!c || c !== abas[ativo]) return;
    carta = c; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; arrastou = false;
  });
  lista.addEventListener('pointermove', (e) => {
    if (!carta || e.pointerId !== id) return;
    dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (!arrastou) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { carta = null; return; } // gesto de rolar: é da página
      arrastou = true;
      carta.classList.add('is-arrastando');
      carta.setPointerCapture(id);
    }
    carta.style.setProperty('--dx', dx.toFixed(1));
    carta.style.setProperty('--dy', (dy * 0.25).toFixed(1));
  });
  const fim = (e) => {
    if (!carta || e.pointerId !== id) return;
    const c = carta; carta = null;
    if (!arrastou) return;
    if (Math.abs(dx) > Math.min(90, c.offsetWidth * 0.3)) {
      // sai pelo lado do gesto e volta pelo fundo da pilha
      const lado = Math.sign(dx);
      c.classList.remove('is-arrastando');
      c.classList.add('is-saindo');
      c.style.setProperty('--dx', String(lado * (c.offsetWidth * 1.25)));
      setTimeout(() => {
        escolhe((ativo + 1) % n);
        solta(c);
        c.classList.remove('is-saindo');
      }, REDUZIDO ? 0 : 260);
    } else solta(c);
    setTimeout(() => { arrastou = false; }, 0); // o clique que vem depois do arrasto não conta
  };
  lista.addEventListener('pointerup', fim);
  lista.addEventListener('pointercancel', fim);
}
