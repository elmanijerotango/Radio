# Estudio Tango

Radio de tango 24 hs. Todos los oyentes escuchan lo mismo al mismo tiempo, piden temas y charlan.
En vivo: https://elmanijerotango.github.io/Radio/

## Qué hay en cada lugar

| Carpeta | Qué es |
|---|---|
| `index.html` | La página de la radio |
| `css/radio.css` | Colores, tipografías y diseño |
| `js/programa.js` | Qué suena según la hora |
| `js/transmision.js` | Pega los temas en un solo audio continuo: sigue sonando en segundo plano |
| `js/sonido.js` · `js/limpieza.js` | Volumen parejo, modos de escucha, limpieza de discos viejos y limitador |
| `js/audio.js` · `js/perillas.js` | Reproductor y perillas: no dependen de la radio, sirven para los DJ |
| `js/chat.js` | Chat y pedidos |
| `js/pantalla.js` · `js/copiloto.js` | Lo que se ve y las frases de El Manijero |
| `js/guia.js` · `css/guia.css` · `guia/` | La guía milonguera: lista, mapa propio, publicar, "Mis publicaciones" y el panel. Mientras `ABIERTA` sea false solo se ve con `?guia=1` |
| `cargador/` | Herramienta para subir temas nuevos |
| `servidor/` | Copia del programa que corre en Google Apps Script. Se edita acá y se pasa al proyecto "Manijero" |

## Cómo funciona

- El servidor arma tandas de una misma orquesta (4 tangos o valses, 3 milongas y una cortina de 45 segundos) y les pone hora exacta de inicio.
- Cada oyente sigue el programa con el reloj. Nadie avisa cuando termina un tema.
- Todos reciben la misma respuesta ya armada, y con mucha gente las consultas se espacian solas.
- La planilla tiene el catálogo (`DESCARGAS`), el chat del día (`CHAT_RADIO`) y el historial (`HISTORIAL_RADIO`).
- Desde la web no se ve ni se cambia ninguna configuración ni clave.

## La guía

- El servidor es `servidor/Guia.gs`. Sin claves: siempre un código al mail, y un botón en el mail para editar o borrar.
- Las publicaciones van a la hoja `GUIA` y los flyers a una carpeta de Drive. El panel lo ve el mail dueño del proyecto (o los de la propiedad `guia_admin`).
- Para ponerla en marcha: pasar `Guia.gs` y `Router.gs` al proyecto, correr `guiaPreparar` una vez y publicar la versión nueva.

## A dónde vamos

1. **Radio** (esto).
2. **Guía milonguera mundial**: milongas, comercios, shows y teatros, por cercanía, con cuentas para publicar.
3. **Tango DJ**: práctica, milonga y festival.
