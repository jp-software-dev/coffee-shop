<div align="center">

# ☕ Café Rústico

**A multi-page website for an urban specialty coffee shop with a rustic soul.**
Semantic HTML5, modern CSS3 and vanilla JavaScript: no frameworks, no build dependencies, and designed to load fast even on mobile data.

🌐 **Live site:** [coffee-rustico.vercel.app](https://coffee-rustico.vercel.app)

![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)
![License: MIT](https://img.shields.io/badge/license-MIT-C48B5A?style=for-the-badge)

</div>

---

## 📑 Contents

- [Overview](#-overview)
- [Pages](#-pages)
- [Features](#-features)
- [Performance](#-performance)
- [Accessibility](#-accessibility)
- [Form security](#-form-security)
- [Design system](#-design-system)
- [Project structure](#-project-structure)
- [Installation and usage](#-installation-and-usage)
- [Branches and deployment](#-branches-and-deployment)
- [License](#-license)

---

## 📖 Overview

**Café Rústico** is the frontend of a contemporary coffee shop. It presents the brand identity, a menu organized by category, a booking system that sends the request straight over **WhatsApp**, and a community reviews section. The site content is in Spanish.

The project prioritizes three things: a polished visual experience, **low page weight** (under 3 MB in total, video included) and accessibility.

---

## 🗂 Pages

| Page | File | Content |
|---|---|---|
| **Home** | `index.html` | Video hero, bookings, location with map and footer |
| **Menu** | `menu.html` | Coffees, cold drinks, desserts and food, with a photo viewer on each product |
| **Community** | `comunidad.html` | Sample testimonials and a demo form for writing a review |

---

## ✨ Features

- **Video hero**: lightweight self-hosted video, with a mobile version and a poster that paints instantly.
- **Dynamic navbar**: transparent over the hero and solid on scroll; hamburger menu on mobile and a *scrollspy* that highlights the visible section.
- **Categorized menu**: four sections (coffees, cold drinks, desserts and food) with photo headers.
- **Product viewer**: all 32 menu products open a `<dialog>` window with their photo, price, description and preparation details, with no extra buttons: only close. While it is open, the page cannot scroll. The photo is downloaded only when you open it or hover over the name, so it adds nothing to the initial load.
- **WhatsApp bookings**: the form validates in real time (date, time, phone and email) and builds a pre-filled message that opens `wa.me` with all the booking details.
- **Date and time validation**: past dates are not allowed, and if the booking is for today the time must be later than now.
- **Location map**: the Google Maps iframe is injected with JavaScript so it does not block the initial load.
- **Community reviews**: collapsible panel with star ratings and visual feedback (interface demo, no backend). Visible notices state that the reviews are samples and that the form publishes nothing.
- **Scroll animations**: *reveal* with `IntersectionObserver` and staggered delays on card groups.
- **Floating WhatsApp button** for direct contact from any page.
- **Responsive design** with CSS Grid, Flexbox and Custom Properties.

---

## ⚡ Performance

| Asset | Before | Now |
|---|---|---|
| Hero video | 16 MB (UHD 2560×1440 from an external CDN) | **2.1 MB** (720p) · **1.1 MB** (480p on mobile) |
| Hero poster | 137 KB external JPG | **74 KB** local **WebP** |
| Total weight of `index.html` | > 16 MB | **≈ 2.9 MB** desktop · **≈ 1.9 MB** mobile |

Techniques applied:

- **H.264** video at CRF 26, **with no audio track** and with `-movflags +faststart` so playback starts before the download finishes.
- `<source media="(max-width: 768px)">` serves the **854×480** version on small screens.
- **WebP** poster with `<link rel="preload">` for a fast first paint.
- Secondary images with `loading="lazy"` and the map injected on demand.
- Icon library pinned to a fixed version and loaded with `defer`.

<details>
<summary><strong>Regenerate the hero videos with ffmpeg</strong></summary>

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

## ♿ Accessibility

- **`prefers-reduced-motion`**: when the user enables it, the entrance and floating button animations are turned off. The hero video still plays automatically.
- The hero video is decorative: it loops with no audio and no controls.
- Semantic HTML (`nav`, `main`, `section`, `footer`) and a declared language (`lang="es"`).
- Validation errors are announced to screen readers with `role="alert"` and `aria-describedby`.
- Floating WhatsApp button with `aria-label`, and keyboard-navigable star rating.
- Palette contrast designed for light text over the dark hero overlay.

---

## 🛡 Form security

The booking form has no backend, but includes client-side protections against spam and bots:

- **Double honeypot**: two invisible fields that only bots fill in; if they have content, the submission is discarded.
- **Time trap**: rejects forms completed in under 3 seconds.
- **Rate limit**: one submission every 45 seconds per browser.
- **Spam filter**: blocks links and HTML tags in free text fields.
- **Sanitization**: strips `<` and `>` before building the message, which is also encoded with `encodeURIComponent`.

> These measures reduce casual abuse, but they do not replace server-side validation if a backend is added in the future.

---

## 🎨 Design system

**Palette** (defined as variables in `css/style.css`):

| Token | Color | Use |
|---|---|---|
| `--color-primary` | `#352A22` | Espresso: text and dark backgrounds |
| `--color-secondary` | `#C48B5A` | Cinnamon: accents and buttons |
| `--color-surface` | `#EBE5D9` | Latte: surfaces and cards |
| `--color-bg-light` | `#FCFAED` | Cream: page background |
| `--color-text-muted` | `#6E5C4C` | Secondary text |
| `--color-success-sage` | `#3A6B4F` | Success states |

**Typefaces** (Google Fonts): **Roboto Slab** for headings, **DM Sans** for body text and **Italiana** as a decorative accent.

**Icons**: [Lucide](https://lucide.dev) and Font Awesome.

---

## 📁 Project structure

```text
coffee-shop/
├── index.html              # Home: hero, bookings and location
├── menu.html               # Categorized menu with photo viewer
├── comunidad.html          # Reviews and testimonials
├── css/
│   ├── style.css           # Global styles, tokens and layout
│   ├── menu.css            # Menu-specific styles
│   └── animations.css      # Animations and reduced motion
├── js/
│   └── main.js             # Navbar, scroll reveal, bookings, map, reviews and photo viewer
├── public/
│   ├── cafe_icono.ico
│   └── assets/
│       ├── images/
│       │   ├── hero/       # Hero WebP poster
│       │   ├── logo/       # SVG logo
│       │   └── menu/       # WebP photos of the 32 products
│       └── videos/         # Hero video in 720p and 480p
└── package.json
```

---

## 🚀 Installation and usage

Requirements: **Git** and **Node.js 18+** (only for the development server).

```bash
# 1. Clone the repository
git clone https://github.com/jp-software-dev/coffee-shop.git
cd coffee-shop

# 2. Start the local server with live reload
npx live-server
```

The site is 100% static: you can also open it with any HTTP server, for example `python -m http.server`.

---

## 🌐 Branches and deployment

| Branch | Use | Vercel |
|---|---|---|
| `main` | Main branch, stable version | Production |
| `development` | Integrates changes before they reach `main` | Preview |

Workflow: changes are made on `development`, reviewed in its preview and then merged into `main`.

The site is published on **Vercel** as a static project, with no build step.

---

## 📄 License

Distributed under the **MIT** license.
