<div align="center">

# ☕ Café Rústico

**Sitio web de varias páginas para una cafetería urbana de especialidad con alma rústica.**
HTML5 semántico, CSS3 moderno y JavaScript puro: sin frameworks, sin dependencias de compilación y diseñado para cargar rápido incluso con datos móviles.

🌐 **Sitio en vivo:** [coffee-rustico.vercel.app](https://coffee-rustico.vercel.app)

![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)
![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-C48B5A?style=for-the-badge)

</div>

---

## 📑 Contenido

- [Descripción general](#-descripción-general)
- [Páginas](#-páginas)
- [Funciones](#-funciones)
- [Rendimiento](#-rendimiento)
- [Accesibilidad](#-accesibilidad)
- [Seguridad del formulario](#-seguridad-del-formulario)
- [Sistema de diseño](#-sistema-de-diseño)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [Instalación y uso](#-instalación-y-uso)
- [Ramas y despliegue](#-ramas-y-despliegue)
- [Licencia](#-licencia)

---

## 📖 Descripción general

**Café Rústico** es el frontend de una cafetería contemporánea. Presenta la identidad de la marca, un menú organizado por categorías, un sistema de reservaciones que envía la solicitud directamente por **WhatsApp** y una sección de opiniones de la comunidad.

El proyecto prioriza tres cosas: una experiencia visual cuidada, **poco peso de página** (menos de 3 MB en total, video incluido) y accesibilidad.

---

## 🗂 Páginas

| Página | Archivo | Contenido |
|---|---|---|
| **Inicio** | `index.html` | Portada con video, reservaciones, ubicación con mapa y pie de página |
| **Menú** | `menu.html` | Cafés, bebidas frías, postres y alimentos, con visor de foto en cada producto |
| **Comunidad** | `comunidad.html` | Testimonios de ejemplo y formulario de demostración para escribir una reseña |

---

## ✨ Funciones

- **Portada con video**: video ligero alojado en el propio sitio, con versión para móvil y un póster que se pinta al instante.
- **Barra de navegación dinámica**: transparente sobre la portada y sólida al desplazarse; menú hamburguesa en móvil y un *scrollspy* que resalta la sección visible.
- **Menú por categorías**: cuatro secciones (cafés, bebidas frías, postres y alimentos) con encabezados fotográficos.
- **Visor de productos**: los 32 productos abren una ventana `<dialog>` con su foto, precio, descripción y detalles de preparación, sin botones de más: solo cerrar. Mientras está abierta, la página no se desplaza. La foto se descarga solo al abrirla o al pasar el cursor sobre el nombre, así que no suma a la carga inicial.
- **Reservaciones por WhatsApp**: el formulario valida en tiempo real (fecha, hora, teléfono y correo) y arma un mensaje que abre `wa.me` con todos los datos de la reservación.
- **Validación de fecha y hora**: no se admiten fechas pasadas y, si la reservación es para hoy, la hora debe ser posterior a la actual.
- **Mapa de ubicación**: el iframe de Google Maps se inserta con JavaScript para no bloquear la carga inicial.
- **Opiniones de la comunidad**: panel plegable con calificación por estrellas y respuesta visual (demostración de interfaz, sin backend). Hay avisos visibles de que las reseñas son de ejemplo y de que el formulario no publica nada.
- **Animaciones al desplazarse**: efecto de aparición con `IntersectionObserver` y retrasos escalonados en los grupos de tarjetas.
- **Botón flotante de WhatsApp** para contacto directo desde cualquier página.
- **Diseño adaptable** con CSS Grid, Flexbox y propiedades personalizadas.

---

## ⚡ Rendimiento

| Recurso | Antes | Ahora |
|---|---|---|
| Video de portada | 16 MB (UHD 2560×1440 desde una CDN externa) | **2.1 MB** (720p) · **1.1 MB** (480p en móvil) |
| Póster de portada | JPG externo de 137 KB | **WebP** local de **74 KB** |
| Peso total de `index.html` | > 16 MB | **≈ 2.9 MB** escritorio · **≈ 1.9 MB** móvil |

Técnicas aplicadas:

- Video **H.264** con CRF 26, **sin pista de audio** y con `-movflags +faststart` para que la reproducción empiece antes de terminar la descarga.
- `<source media="(max-width: 768px)">` sirve la versión de **854×480** en pantallas pequeñas.
- Póster **WebP** con `<link rel="preload">` para una primera pintura rápida.
- Imágenes secundarias con `loading="lazy"` y mapa insertado bajo demanda.
- Biblioteca de iconos fijada a una versión y cargada con `defer`.

<details>
<summary><strong>Volver a generar los videos de portada con ffmpeg</strong></summary>

```bash
# 720p (desktop)
ffmpeg -i original.mp4 -an -vf "scale=1280:720:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset slow -crf 26 -profile:v high -movflags +faststart \
  public/assets/videos/hero-720p.mp4

# 480p (mobile)
ffmpeg -i original.mp4 -an -vf "scale=854:480:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset slow -crf 26 -profile:v main -movflags +faststart \
  public/assets/videos/hero-480p.mp4
```

</details>

---

## ♿ Accesibilidad

- **`prefers-reduced-motion`**: si la persona lo activa, se apagan las animaciones de entrada y del botón flotante. El video de portada se sigue reproduciendo solo.
- El video de portada es decorativo: se repite sin audio y sin controles.
- HTML semántico (`nav`, `main`, `section`, `footer`) e idioma declarado (`lang="es"`).
- Los errores de validación se anuncian a los lectores de pantalla con `role="alert"` y `aria-describedby`.
- Botón flotante de WhatsApp con `aria-label` y calificación por estrellas navegable con teclado.
- Contraste de la paleta pensado para texto claro sobre la capa oscura de la portada.

---

## 🛡 Seguridad del formulario

El formulario de reservación no tiene backend, pero incluye protecciones del lado del cliente contra spam y bots:

- **Doble campo trampa (honeypot)**: dos campos invisibles que solo llenan los bots; si tienen contenido, el envío se descarta.
- **Trampa de tiempo**: rechaza formularios completados en menos de 3 segundos.
- **Límite de envíos**: uno cada 45 segundos por navegador.
- **Filtro de spam**: bloquea enlaces y etiquetas HTML en los campos de texto libre.
- **Limpieza**: quita `<` y `>` antes de armar el mensaje, que además se codifica con `encodeURIComponent`.

> Estas medidas reducen el abuso casual, pero no sustituyen la validación en el servidor si en el futuro se agrega un backend.

---

## 🎨 Sistema de diseño

**Paleta** (definida como variables en `css/style.css`):

| Variable | Color | Uso |
|---|---|---|
| `--color-primary` | `#352A22` | Espresso: texto y fondos oscuros |
| `--color-secondary` | `#C48B5A` | Canela: acentos y botones |
| `--color-surface` | `#EBE5D9` | Latte: superficies y tarjetas |
| `--color-bg-light` | `#FCFAED` | Crema: fondo de página |
| `--color-text-muted` | `#6E5C4C` | Texto secundario |
| `--color-success-sage` | `#3A6B4F` | Estados de éxito |

**Tipografías** (Google Fonts): **Roboto Slab** para títulos, **DM Sans** para el texto e **Italiana** como acento decorativo.

**Iconos**: [Lucide](https://lucide.dev) y Font Awesome.

---

## 📁 Estructura del proyecto

```text
coffee-shop/
├── index.html              # Inicio: portada, reservaciones y ubicación
├── menu.html               # Menú por categorías con visor de fotos
├── comunidad.html          # Opiniones y testimonios
├── css/
│   ├── style.css           # Estilos globales, variables y disposición
│   ├── menu.css            # Estilos propios del menú
│   └── animations.css      # Animaciones y movimiento reducido
├── js/
│   └── main.js             # Navegación, aparición al desplazar, reservaciones, mapa, reseñas y visor
├── public/
│   ├── cafe_icono.ico
│   └── assets/
│       ├── images/
│       │   ├── hero/       # Póster WebP de la portada
│       │   ├── logo/       # Logotipo SVG
│       │   └── menu/       # Fotos WebP de los 32 productos
│       └── videos/         # Video de portada en 720p y 480p
└── package.json
```

---

## 🚀 Instalación y uso

Requisitos: **Git** y **Node.js 18+** (solo para el servidor de desarrollo).

```bash
# 1. Clonar el repositorio
git clone https://github.com/jp-software-dev/coffee-shop.git
cd coffee-shop

# 2. Iniciar el servidor local con recarga automática
npx live-server
```

El sitio es 100 % estático: también puedes abrirlo con cualquier servidor HTTP, por ejemplo `python -m http.server`.

---

## 🌐 Ramas y despliegue

| Rama | Uso | Vercel |
|---|---|---|
| `main` | Rama principal, versión estable | Producción |
| `development` | Integra los cambios antes de llegar a `main` | Vista previa |

Flujo de trabajo: los cambios se hacen en `development`, se revisan en su vista previa y después se integran a `main`.

El sitio se publica en **Vercel** como proyecto estático, sin paso de compilación.

---

## 📄 Licencia

Distribuido bajo la licencia **MIT**.
