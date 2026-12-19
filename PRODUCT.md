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
Fuente de verdad: `public/links.json` (`avatar`, `name`, `bio`, `categories`, `links`).
Cada enlace: `title`, `url`, `icon` (lucide), `color` (tinte del icono), `desc`
(visible solo en desktop; mobile muestra solo título) y `category`.
Cada categoría: `name`, `icon` (lucide), `color` (tinte del encabezado) y `pinned`
(la categoría fijada, como "Destacado", siempre queda desplegada).
En producción el build pre-renderiza `links.json` dentro de `index.html`; en
desarrollo se sigue haciendo fetch para poder editar el JSON sin reiniciar.

## Identidad visual — "Metro"
- Mapa de red de transporte: cada categoría es una línea de color (el pastel de
  la categoría llevado a un tono fuerte) y cada enlace es una estación.
- Fondo papel claro con un cartel oscuro arriba. Acento amarillo de señalética.
- Barra fija arriba con Contacto, Ingresar y Status (luz verde que late). El enlace
  con `"status": true` en `links.json` va ahí y no como estación.
- Título "EDUALEX" como cartel de salidas (split-flap): cada letra es una ficha que
  gira y cae al cargar. Dos renglones (EDU / ALEX) por debajo de 1440px.
- Las apps ancladas (`nav`) van en un tablero de salidas con reloj, al lado del
  título en PC y debajo en móvil. Si un anclado también tiene categoría, aparece
  como estación de combinación.
- Móvil: líneas verticales junto al pulgar y chips de líneas fijos bajo la barra.
  PC (≥1040px): líneas horizontales con nombres inclinados; al pasar el mouse la
  vía se dobla bajo la estación, el nombre crece y aparece la descripción.
- Contacto ("Cartas") en un modal: hoja desde abajo en móvil, centrado en PC.
- Animaciones de un solo disparo y solo con transform/opacity (fluidas en equipos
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
