---
name: carrusel-instagram
description: Diseña carruseles, posts e historias de Instagram para Tilo Estudio en HTML, con su identidad (dorado, crema, Playfair Display + Inter), y los exporta a PNG listos para publicar, con caption y textos alternativos. También sirve para otras marcas del repositorio, como Grupo MG, si se las nombra. Usar siempre que se pida un carrusel, post, placa, slide, historia o pieza para Instagram, aunque no se nombre la skill, o cuando se quiera exportar o corregir un carrusel HTML existente. No usar para la estrategia o el calendario mensual, ni cuando se pida la pieza en Canva, Figma o Adobe Express.
---

# Carrusel de Instagram

Convierte un tema en piezas terminadas: HTML editable, PNG por slide y caption.

## 1. Reunir lo necesario

La marca es **Tilo**, salvo que se nombre otra. Hacen falta **tema** y **objetivo** (guardados, consultas, comentarios...). Si falta el tema, preguntar. Lo demás se decide con criterio y se avisa.

Leer la guía de la marca en la raíz del repositorio: `Brand_Style_Guide_<Marca>.md`, y `Brand_Context_<Marca>.md` si existe. Mirar también `Projects/<Marca>/` para dar continuidad a lo ya publicado.

Si se pide otra marca y no tiene guía, pedir colores, tipografías y una pieza de referencia, y ofrecer crearla a partir de `Brand_Style_Template.md`. No inventar una identidad en silencio: quien publica la daría por buena.

## 2. Escribir antes de diseñar

Redactar el texto completo, slide por slide, antes del HTML. Si el pedido es abierto o hay datos por confirmar, mostrarlo y esperar el visto bueno; si el texto ya vino dado, seguir.

- **Portada:** una promesa concreta, 3 a 8 palabras. Se decide si deslizar en un segundo.
- **Desarrollo:** una idea por slide, título más 25 palabras de apoyo como máximo. Cada slide se entiende solo, porque se comparten sueltos.
- **Cierre:** una sola acción, coherente con el objetivo.
- Entre 5 y 8 slides suele alcanzar. No agregar slides para llegar a un número.
- Lo que promete la portada se cumple: si dice "7 datos", hay siete.
- Español rioplatense con voseo, salvo que la guía indique otra voz.

**Datos:** cifras, fechas, récords, testimonios, precios y resultados de clientes salen del usuario o de una fuente verificada. Si no hay, escribir una versión sin la cifra o dejar `[DATO: ...]` visible y avisar. Un dato falso publicado lo paga la marca. Entregar la lista de fuentes.

## 3. Diseñar

Crear la pieza en `Projects/<Marca>/<tema-corto>.html`:

- **Tilo:** copiar `assets/tilo.html`, que ya trae la identidad y cinco composiciones (portada, número, título, lista y cierre). Repetirlas, combinarlas o sumar otras según el contenido, sin salir de la guía. Ajustar la numeración y el tamaño de los títulos a cada texto.
- **Otra marca:** copiar `assets/base.html`, que solo trae medidas y estructura. El aspecto sale de su guía; no debe parecer Tilo con otros colores.

| Formato | Medida | Cuándo |
|---|---|---|
| Vertical 4:5 | 1080×1350 | Por defecto: ocupa más pantalla |
| Cuadrado | 1080×1080 | Si se pide, o para continuar una serie cuadrada |
| Historia | 1080×1920 | Dejar libres 250 px arriba y 340 px abajo, que tapa la interfaz |

- Margen de 80 px. La grilla del perfil recorta los costados del 4:5, así que nada importante va al borde.
- Texto de 24 px como mínimo sobre el lienzo de 1080: en el teléfono se ve a un tercio.
- Un elemento dominante por slide (número, palabra o imagen). Si todo pesa igual, nada se lee.
- Alternar al menos dos composiciones y un fondo distinto, para que no sea la misma placa repetida.
- Marcar los adornos con `aria-hidden="true"`: el control los ignora.
- Logo: usar el archivo oficial. Los de Tilo están en `Projects/Tilo/logos/`: negro sobre fondo claro, blanco sobre oscuro (la guía explica cuándo va el dorado). Si el de otra marca no está en el repositorio, poner el nombre en texto y avisar que falta. No redibujarlo.
- Fotos: solo las provistas o con licencia. Si falta una, resolver con tipografía y formas.

Cada slide es un elemento `.slide` con ancho y alto fijos en píxeles; el exportador los busca así.

## 4. Exportar y revisar

```bash
node .claude/skills/carrusel-instagram/scripts/exportar.mjs Projects/<Marca>/<tema-corto>.html
```

Genera `<tema-corto>/01.png`, `02.png`... y `vista-general.png`. Necesita Node y Playwright; si no están y no se pueden instalar, entregar el HTML y decir que falta exportar.

El control marca **ERROR** (texto cortado o fuera del lienzo, imagen rota, tipografía sin cargar, numeración que no coincide) y **AVISO** (texto chico, poco contraste, cajas de texto superpuestas). Corregir todos los errores. Los avisos se corrigen, salvo decisión de diseño que se pueda explicar. En Tilo es esperable el de contraste en números y palabras gigantes en dorado sobre crema; en texto chico, no.

Después **abrir y mirar** `vista-general.png` y cada PNG dudoso: el control no sabe si la pieza es linda ni si un título cortó mal. Revisar jerarquía, cortes de línea, palabras sueltas, equilibrio y la lista de "lo que no se debe hacer" de la guía. Corregir y volver a exportar.

## 5. Entregar

Guardar `caption.md` junto a los PNG con:

- **Caption:** primera línea que funcione antes del "más", desarrollo breve, una llamada a la acción y 3 a 5 hashtags específicos.
- **Texto alternativo** de cada slide.
- **Fuentes** de los datos, y lo que quede por confirmar.

Mostrar la vista general y resumir en pocas líneas qué se hizo y qué falta confirmar. No publicar ni programar en Instagram salvo pedido explícito, con las piezas ya aprobadas.
