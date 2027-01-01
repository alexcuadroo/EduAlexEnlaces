# PRODUCT.md — EduAlex • Enlaces

## Qué es
Hub de enlaces ("link in bio") de EduAlex en `edualex.uy`. Una sola página que reúne
todos los recursos, plataformas y herramientas digitales de EduAlex para potenciar
la educación media en Uruguay.

## Audiencia
Docentes y estudiantes de educación media en Uruguay, mayormente en móvil,
a menudo con una mano en el aula. Español (es-UY).

## Objetivo único
Que el visitante encuentre y toque el enlace que busca en segundos.

## Contenido
Fuente de verdad: `public/links.json` (`avatar`, `name`, `links`).
Cada enlace: `title`, `url`, `icon` (lucide) y `desc`. El orden del archivo es el
orden de las estaciones. El enlace con `"status": true` va en la barra, no en la línea.
En producción el build pre-renderiza `links.json` dentro de `index.html`; en
desarrollo se sigue haciendo fetch para poder editar el JSON sin reiniciar.

## Identidad visual — "Metro"
- Una única línea de tren amarilla; cada enlace es una estación con su icono.
- Fondo papel claro con un cartel oscuro arriba. Acento amarillo de señalética.
- Barra fija arriba con Contacto, Ingresar y Status (luz verde que late).
- Título "EDUALEX" como cartel de salidas (split-flap), siempre en un renglón: cada
  letra es una ficha que gira y cae al cargar. En PC, al lado, la hora y un cartel
  chico con el nombre de la estación donde está el tren.
- Un tren recorre la vía (`src/train.ts`) hasta la estación señalada con el mouse, el
  teclado o el dedo. En vertical también acompaña el scroll.
- Móvil y tablet: línea vertical junto al pulgar. PC (≥1040px): plano con quiebres a
  45°, estaciones de a pares arriba y abajo. La descripción se ve siempre.
- Al hacer clic en un lugar vacío cae una pelotita con un icono escolar, que rebota
  contra las estaciones (`src/balls.ts`). Desaparecen solas y no bloquean enlaces.
- Contacto ("Cartas") en un modal: hoja desde abajo en móvil, centrado en PC.
- Animaciones breves, en respuesta a la persona, y solo con transform/opacity (fluidas en equipos
  modestos). Nada de hover que cambie el peso de la fuente.
- Tipografía Archivo (variable).

## Rendimiento
- Build con pre-render del contenido, CSS inline y fuentes de LCP precargadas.
- Iconos Lucide inline en el HTML; el JS queda separado y cacheable.
- Avatar optimizado a 192×192.
## Restricciones
- No agregar copy ni claims nuevos sin pedirlo; los textos viven en `links.json`.
- Mobile intocable en espíritu: simple, rápido, pulgar-amigable.
- Accesibilidad: foco visible, `prefers-reduced-motion`, contraste ≥4.5:1 en texto.
- Solo tema claro, definido en CSS y en los metadatos de color. Sin selector de tema ni preferencias de localStorage.
