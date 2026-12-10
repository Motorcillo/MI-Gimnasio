# Mi Gimnasio — PWA final

Versión de trabajo: **v0.77 PWA**. Proyecto preparado a partir del HTML original v0.76, sin sobrescribirlo.

## Contenido

- `index.html`: aplicación principal.
- `manifest.webmanifest`: identidad e instalación PWA.
- `sw.js`: Service Worker con caché del shell y fallback offline.
- `icons/`: iconos PNG para navegador, Android y Apple, más el SVG maestro.
- `_headers`: cabeceras de seguridad y caché para Netlify.
- `Mi_Gimnasio_PWA_FINAL.html`: copia independiente con iconos embebidos; no registra Service Worker al abrirse como `file://`.
- `INFORME_TECNICO.md`: auditoría, cambios, pruebas y limitaciones.

## Ejecutar en ordenador

No abras `index.html` con doble clic para probar la PWA: los Service Workers necesitan un contexto seguro (`https://` o `localhost`).

En Windows, abre PowerShell dentro de esta carpeta y ejecuta:

```powershell
py -m http.server 8000
```

Después abre `http://localhost:8000` en Chrome o Edge.

Si `py` no está disponible, utiliza:

```powershell
python -m http.server 8000
```

Para detener el servidor, vuelve a la terminal y pulsa `Ctrl+C`.

## Publicar en Netlify

1. Descomprime `Mi_Gimnasio_PWA_FINAL.zip`.
2. Publica el contenido de la carpeta `Mi_Gimnasio_PWA_FINAL` como raíz del sitio. `index.html` debe quedar en la raíz publicada, no dentro de otra subcarpeta.
3. Espera a que Netlify termine el despliegue y comprueba que la dirección se abre mediante HTTPS.
4. Abre la web una primera vez con conexión para que se instale el Service Worker y se almacene el shell offline.

El archivo `_headers` se aplica en Netlify. No se aplica cuando se utiliza el servidor sencillo de Python.

## Instalar en Android

1. Abre la dirección HTTPS del sitio en Google Chrome.
2. Espera a que cargue completamente y vuelve a abrirla una vez si es necesario.
3. Abre el menú `⋮`.
4. Selecciona **Instalar aplicación** o **Añadir a pantalla de inicio** (el texto depende de la versión de Chrome).
5. Confirma la instalación y abre Mi Gimnasio desde el icono del teléfono.

La instalación real en un dispositivo Android debe comprobarse en el teléfono. No se ha certificado desde este entorno.

## Comprobar el Service Worker y el modo offline

En escritorio, abre DevTools → **Application**:

- **Manifest**: verifica nombre, iconos, `standalone` y colores.
- **Service Workers**: comprueba que `sw.js` aparece como activo y que la página está controlada.
- En la consola ejecuta `navigator.serviceWorker.controller !== null`; debe devolver `true` después de que el Service Worker controle la página.

Para comprobar offline:

1. Carga la aplicación con conexión y espera a que el Service Worker se active.
2. En DevTools → Application → Service Workers, activa **Offline**; o desconecta la red en el teléfono.
3. Recarga la página o cierra y vuelve a abrir la PWA.
4. Comprueba navegación, ejercicios, rutinas, historial y estadísticas ya guardados.

La primera visita requiere conexión para descargar el shell. Los datos personales no se guardan en Cache Storage: permanecen en el almacenamiento local del navegador.

## Comprobar la recuperación de un entrenamiento

1. Crea o abre un entrenamiento.
2. Añade ejercicios y registra pesos y repeticiones; completa varias series.
3. Espera un segundo para que se ejecute el guardado automático.
4. Inicia un descanso.
5. Cambia a otra aplicación o bloquea el teléfono durante varios minutos.
6. Vuelve a Mi Gimnasio.
7. Comprueba que se recuperan ejercicios, series, pesos, repeticiones y que el descanso refleja el tiempo real transcurrido.
8. Para una prueba más exigente, cierra la aplicación desde el selector de tareas y vuelve a abrirla desde el icono.

El comportamiento tras suspensión o terminación del proceso debe validarse en el Android real: este entorno no puede reproducir el ciclo de vida del sistema operativo del teléfono. El contador se recalcula al regresar, pero no se garantiza una alerta sonora en el instante exacto mientras Android tenga suspendido JavaScript.

## Actualizaciones

El Service Worker descarga la nueva versión y espera para no interrumpir una sesión. Cuando hay una versión pendiente, la aplicación muestra un aviso con el botón **Actualizar**. Antes de activar la nueva versión se intenta guardar el entrenamiento y confirmar las escrituras pendientes.

Al publicar una nueva versión del shell, incrementa `CACHE_NAME` en `sw.js` (por ejemplo, `v1.0.0` → `v1.0.1`) para invalidar la caché anterior. Después despliega todos los archivos juntos.

## Versión HTML independiente

Abre `Mi_Gimnasio_PWA_FINAL.html` con doble clic para revisar la interfaz sin servidor. Los iconos están embebidos y el registro del Service Worker está desactivado en `file://`.

Esta copia no puede demostrar la instalación PWA ni el funcionamiento offline del Service Worker. Para esas pruebas utiliza `localhost` o HTTPS. El almacenamiento de archivos `file://` depende del navegador y no debe utilizarse como entorno principal de datos.

## Datos y copias de seguridad

La aplicación no incorpora servidor ni sincronización entre dispositivos. Los datos se guardan localmente en el navegador/dispositivo. Si se borra el almacenamiento del navegador, se pierde el dispositivo o se desinstala sin conservar los datos, puede perderse información.

La interfaz existente incluye **Exportar copia completa** e **Importar copia** en el área de historial. Exporta una copia periódica y guárdala fuera del teléfono. La importación existente añade sesiones que no reconoce como duplicadas y no está diseñada como sincronización en la nube.


### Actualización visual v1.0.1
Se han retirado los avisos emergentes verdes de activación/desactivación del aviso de descanso y el aviso inferior «Serie completada». Las funciones de aviso del temporizador y marcado de series se mantienen.
