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

## Identidad visual
- Neobrutalismo con un único tema claro: fondo crema cuadriculado, superficies
  marfil, bordes negros y sombras sólidas sin desenfoque.
- La grilla del fondo es interactiva: se curva con el puntero, ilumina la zona
  con un halo amarillo, ondula al tocar y cambia el cursor a una cruz (+) sobre
  el fondo. Respeta `prefers-reduced-motion`.
- Acentos en amarillo, azul y verde pastel; cada enlace aporta un lomo de color.
- Lista vertical en móvil, 2 columnas en tablet y 3 columnas en desktop (≥1120px).
- Categorías en acordeón: se despliegan al pasar el mouse o al tocar; "Destacado"
  queda siempre abierta. Al buscar, se abren solo las categorías con resultados.
- Buscador sticky con filtro instantáneo (insensible a tildes), atajo `/`,
  estado vacío y contador.
- Tipografía Archivo (variable) y Space Mono para metadatos. El año va en un badge
  diagonal sobre el encabezado (sin footer).

## Rendimiento
- Build con pre-render del contenido, CSS inline y fuentes de LCP precargadas.
- Iconos Lucide inline en el HTML; el JS queda separado y cacheable.
- Avatar optimizado a 192×192.
- Grilla del fondo cacheada; durante el hover solo se redibuja la zona del puntero.
  Los ripples de touch mantienen el redibujado completo por ser eventos cortos.
## Restricciones
- No agregar copy ni claims nuevos sin pedirlo; los textos viven en `links.json`.
- Mobile intocable en espíritu: simple, rápido, pulgar-amigable.
- Accesibilidad: foco visible, `prefers-reduced-motion`, contraste ≥4.5:1 en texto.
- Solo tema claro, definido en CSS y en los metadatos de color. Sin selector de tema ni preferencias de localStorage.
