/* El Manijero · datos compartidos por todas las piezas */

const GAS_URL         = 'https://script.google.com/macros/s/AKfycbw1x9KMW1ZH3QBmVk_dickovUFfNmeHo7IcJtGeNq8RITfBFaKG83jkG8tbm7wxQMxEsQ/exec';
const CORTINA_DURACION_SEG = 45;
const CORTINA_FADE_SEG     = 2.5;
const COPILOTO_ROTACION_MS = 12000;

// ── Estado ─────────────────────────────────────────────────────────────────
let prog          = [];     // programa: { ID, T, O, G, A, D, ini, por }
let relojDif      = 0;      // diferencia entre el reloj del servidor y el de este aparato
let temaIni       = 0;      // inicio del tema que está en pantalla
let sonandoIni    = 0;      // inicio del tema que está saliendo por el parlante
let cadaSeg       = 15;
let oyentes       = 0;      // cuántos están escuchando ahora
let escuchas      = { dia: 0, semana: 0 }; // veces que tocaron "Escuchar"
let sumarEscucha  = false;
let fallos        = 0;
let estadoPanel   = 'idle'; // idle · playing · stopped
let audioGenId    = 0;

// ── Timers ─────────────────────────────────────────────────────────────────
let consultaTimer = null;
let cambioTimer   = null;
let vuTimer       = null;
let copilotoTimer = null;

// ── Aparato ──
const EN_CELU = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
const SIN_VOLUMEN = (function () { const a = new Audio(); a.volume = 0.5; return a.volume !== 0.5; })(); // en el iPhone el volumen va solo con sus botones
