<div align="center">

# ☕ Café Rústico

**Sitio web de varias páginas para una cafetería urbana de especialidad con alma rústica.**
HTML5 semántico, CSS3 moderno, módulos ES y Three.js: con animaciones 3D, una película controlada por el scroll y sin paso de compilación.

🌐 **Sitio en vivo:** [coffee-rustico.vercel.app](https://coffee-rustico.vercel.app)

![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![Three.js](https://img.shields.io/badge/three.js-0.170-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)
![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-C48B5A?style=for-the-badge)


</div>

---

## Recorrido del sitio

<img src="docs/recorrido.gif" alt="Recorrido en video de todo el sitio" width="100%">

<table>
<tr><td width="50%" valign="top"><img src="docs/inicio.jpg" alt="Inicio" width="100%"><br><sub>Inicio</sub></td><td width="50%" valign="top"><img src="docs/menu.jpg" alt="Menú" width="100%"><br><sub>Menú</sub></td></tr>
<tr><td width="50%" valign="top"><img src="docs/comunidad.jpg" alt="Comunidad" width="100%"><br><sub>Comunidad</sub></td><td width="50%" valign="top"><img src="docs/carrusel.jpg" alt="Carrusel de cafés" width="100%"><br><sub>Carrusel de cafés</sub></td></tr>
</table>

**Redes enlazadas en el pie:** [Facebook](https://www.facebook.com/profile.php?id=61591900231802) · [Instagram](https://www.instagram.com/vanguard.devsec) · [TikTok](https://www.tiktok.com/@vanguarddevsec) · [YouTube](https://www.youtube.com/@vanguarddevsec) · [LinkedIn](https://www.linkedin.com/in/vanguarddevsec), de Vanguard DevSec. El botón flotante abre su WhatsApp.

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

El sitio estrena un rediseño en tonos lino y café, con el inicio convertido en una experiencia 3D en tres partes: un splash de 2 segundos, una película del espresso que avanza con el scroll y un carrusel de cafés de origen en Three.js.

---

## 🗂 Páginas

| Página | Archivo | Contenido |
|---|---|---|
| **Inicio** | `index.html` | Splash, película con scroll, carrusel 3D, reservaciones, ubicación y pie de página |
| **Menú** | `menu.html` | Cafés, bebidas frías, postres y alimentos, con visor de foto en cada producto |
| **Comunidad** | `comunidad.html` | Testimonios de ejemplo y formulario de demostración para escribir una reseña |

---

## ✨ Funciones

- **Splash de entrada**: una gota de café y un chorro en espiral que estalla y deja ver la página (sale una sola vez por pestaña y se omite al entrar directo a una sección). Empieza apenas carga la página, sin esperar a las escenas 3D.
- **Película con scroll**: video filmado sobre fondo verde y recortado en el navegador con WebGL; el chorro pasa por delante de la navegación.
- **Etiquetas 3D y carrusel**: barras tipográficas que salen del vórtice y seis bolsas en anillo con línea luminosa; se cambia arrastrando, con clic, con los puntos o con las flechas.
- **Navegación**: logo centrado con las pestañas debajo, acceso al menú y botón *Reservar*; se compacta sobre las secciones de contenido. Un *scrollspy* resalta la sección visible.
- **Menú por categorías**: cuatro secciones (cafés, bebidas frías, postres y alimentos) con encabezados fotográficos.
- **Visor de productos**: los 32 productos abren una ventana `<dialog>` con su foto, precio, descripción y detalles de preparación, sin botones de más: solo cerrar. Mientras está abierta, la página no se desplaza. La foto se descarga solo al abrirla o al pasar el cursor sobre el nombre, así que no suma a la carga inicial.
- **Reservaciones por WhatsApp**: el formulario valida en tiempo real (fecha, hora, teléfono y correo) y arma un mensaje que abre `wa.me` con todos los datos de la reservación.
- **Validación de fecha y hora**: no se admiten fechas pasadas y, si la reservación es para hoy, la hora debe ser posterior a la actual.
- **Mapa de ubicación**: el iframe de Google Maps se inserta con JavaScript para no bloquear la carga inicial.
- **Opiniones de la comunidad**: panel plegable con calificación por estrellas y respuesta visual (demostración de interfaz, sin backend). Hay avisos visibles de que las reseñas son de ejemplo y de que el formulario no publica nada.
- **Animaciones al desplazarse**: efecto de aparición con `IntersectionObserver` y retrasos escalonados en los grupos de tarjetas.
- **Botón flotante de WhatsApp** para contacto directo desde cualquier página; al pasar el cursor muestra el globito «¿Hablamos?».
- **Diseño adaptable** con CSS Grid, Flexbox y propiedades personalizadas.

---

## ⚡ Rendimiento

La experiencia 3D pesa más que la portada anterior. Descargas principales del inicio:

| Recurso | Peso aproximado |
|---|---|
| Película de la sección 1 | 7.2 MB |
| Modelo de la bolsa (meshopt + WebP) | 302 KB (original 7.7 MB) |
| Modelo de la taza (meshopt + WebP) | 265 KB (original 11 MB) |
| Tipografías locales | 60 KB |

- La película y las imágenes se alojan en el sitio. La película no se descarga con ahorro de datos ni al entrar directo a una sección, salvo que se suba hasta ella.
- `vercel.json` define la caché de los recursos y cabeceras básicas de seguridad.
- Three.js se carga desde jsDelivr mediante *import map* y las escenas 3D se importan de forma diferida.
- El ciclo de dibujo solo corre mientras algo se mueve, y la película no se redibuja si el cuadro no cambió.
- Las escenas 3D y sus sombreadores se preparan cuando termina la animación de entrada (o antes, si se empieza a bajar).
- Los enlaces a una sección lejana llegan directo, sin recorrer la película ni recargar la página.
- Los fotogramas de la película se codifican en un *Web Worker*, fuera del hilo principal.
- La animación persigue al scroll con un suavizado corto, en vez de saltar con cada muesca de la rueda.

<details>
<summary><strong>Volver a comprimir un modelo</strong></summary>

```bash
npm run models:optimize -- original.glb public/assets/models/bag.glb --compress meshopt --texture-compress webp --texture-size 1024
```

</details>

---

## ♿ Accesibilidad

- **`prefers-reduced-motion`**: sin splash, película ni transiciones; se ve la taza fija en una pantalla y el carrusel ya colocado en la siguiente. En Windows se activa al apagar *Configuración → Accesibilidad → Efectos visuales → Efectos de animación*.
- El carrusel se maneja también con teclado (flechas y puntos).
- HTML semántico (`nav`, `main`, `section`, `footer`) e idioma declarado (`lang="es"`).
- Los errores de validación se anuncian a los lectores de pantalla con `role="alert"` y `aria-describedby`.
- Botón flotante de WhatsApp con `aria-label` y calificación por estrellas navegable con teclado.
- Texto oscuro sobre fondo lino y jerarquía de encabezados revisada con axe.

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
| `--linen` | `#F2ECE4` | Fondo de página y escenario |
| `--linen-dim` | `#D9CEC1` | Escenario antes de encenderse |
| `--taupe` | `#C8B8A9` | Bordes |
| `--caramel` | `#C9A27E` | Acentos sobre fondo oscuro |
| `--mocha` | `#8B5E3C` | Botones y punto activo |
| `--ink` | `#2F2219` | Texto y navegación |
| `--head` | `#3B2719` | Titulares |

**Tipografías** (alojadas en el sitio): **Fraunces 800** para titulares, **Manrope** para el texto y **Anton** para las etiquetas 3D.

**Iconos**: [Lucide](https://lucide.dev) y Font Awesome.

---

## 📁 Estructura del proyecto

```text
coffee-shop/
├── index.html              # Inicio: experiencia 3D, reservaciones y ubicación
├── menu.html               # Menú por categorías con visor de fotos
├── comunidad.html          # Opiniones y testimonios
├── css/
│   ├── style.css           # Estilos globales, variables y disposición
│   ├── menu.css            # Estilos propios del menú
│   ├── nav.css             # Navegación compartida
│   ├── experience.css      # Splash, película y carrusel
│   ├── fonts.css           # Tipografías locales
│   └── animations.css      # Animaciones y movimiento reducido
├── js/
│   ├── main.js             # Aparición al desplazar, reservaciones, mapa, reseñas y visor
│   └── experience/         # app, splash, film, encoder (worker), tags, ring y utils
├── docs/                   # Capturas del README
├── public/
│   ├── cafe_icono.ico
│   └── assets/
│       ├── images/
│       │   ├── logo/       # Logotipo SVG
│       │   ├── experience/ # Imágenes de la película y el splash
│       │   └── menu/       # Fotos WebP de los 32 productos
│       ├── fonts/          # Fraunces, Manrope y Anton
│       ├── models/         # Bolsa y taza en GLB comprimido
│       └── videos/         # Película del espresso
├── vercel.json             # Caché y cabeceras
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

El sitio es 100 % estático, pero usa módulos ES: hay que abrirlo con un servidor HTTP (por ejemplo `python -m http.server`), no con doble clic.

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
