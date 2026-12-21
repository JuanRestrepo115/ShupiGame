# Shupi Duel

**Shupi Duel** es una aplicación móvil y de escritorio *local-first* (sin servidores externos) para jugar retos físicos **1v1** entre amigos y hacer apuestas en *pool* sobre los competidores en tiempo real usando la misma red Wi-Fi o Hotspot.

## Stack y Arquitectura

* **Tauri v2** (Rust + Frontend Web)
* **Frontend:** TypeScript, HTML y CSS con arquitectura **MVP (Model–View–Presenter)** en `src/`
* **Backend nativo:** Rust en `src-tauri/`

## Requisitos previos

* [Node.js](https://nodejs.org/) (v18 o superior) y `npm`
* [Rust](https://www.rust-lang.org/tools/install) (`rustup` y `cargo`)
* *(Para compilar en Android)* Java JDK 17+ y Android SDK / NDK

## Instalación y ejecución en desarrollo

1. Clona el repositorio y entra a la carpeta del proyecto:
   ```bash
   git clone https://github.com/JuanRestrepo115/ShupiGame.git
   cd ShupiGame
   ```

2. Instala las dependencias de Node:
   ```bash
   npm install
   ```

3. Ejecuta la aplicación en modo desarrollo:
   ```bash
   npm run tauri dev
   ```
