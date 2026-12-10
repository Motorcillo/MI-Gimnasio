# Informe técnico — Mi Gimnasio PWA v0.77

**Fecha:** 10 de diciembre de 2026  
**Base auditada:** `Mi_Gimnasio_v0.76_android_pro(2).html` (archivo original conservado sin modificaciones).  
**Alcance del paquete:** HTML, manifest, Service Worker, iconos, cabeceras Netlify, versión HTML independiente y documentación.

## 1. Resumen ejecutivo

Se ha creado una versión PWA independiente que conserva el HTML de la aplicación como núcleo y añade los archivos que faltaban para su despliegue como aplicación instalable. Se han mantenido las secciones, los datos, los estilos y las funciones existentes. No se ha realizado una reescritura completa ni se han eliminado ejercicios, rutinas, estadísticas o historial.

Los cambios funcionales de mayor impacto se concentran en almacenamiento, recuperación del entrenamiento y temporizador. Se ha unificado la recuperación del descanso para que utilice el mismo reloj que la interfaz principal y un timestamp persistente, y se ha reforzado el arranque del almacenamiento local para que un fallo al abrir IndexedDB no bloquee automáticamente la aplicación.

**Estado honesto:** el código y los archivos pasan comprobaciones estáticas y el servidor HTTP local entrega los recursos con respuesta 200. No ha sido posible completar una prueba real de renderizado, interacción, instalación, offline o Android en este entorno. Por ello, esta entrega está preparada para probarse y desplegarse, pero no se certifica como lanzamiento comercial validado.

## 2. Arquitectura observada

- Aplicación concentrada en un HTML de aproximadamente 2.7 mil líneas.
- CSS y JavaScript mayoritariamente inline, organizados en bloques y capas de mejoras acumuladas.
- 14 bloques JavaScript inline en la versión entregada.
- Almacenamiento existente basado en IndexedDB, con una fachada que mantiene la API síncrona `localStorage` utilizada por el código antiguo.
- La aplicación ya contiene exportación e importación de copias: el flujo de exportación incluye entrenamientos, rutinas, rutinas personalizadas y datos locales.
- No se detectaron llamadas `fetch()` ni `XMLHttpRequest` en el HTML inspeccionado, ni dependencias JavaScript externas declaradas. La aplicación funciona como aplicación local; no hay backend ni sincronización entre dispositivos.
- El HTML referenciaba un manifest, iconos y `sw.js`, pero esos archivos no formaban parte del único archivo fuente recibido.

Se ha mantenido la arquitectura monolítica para reducir el riesgo de romper el orden de inicialización y las dependencias entre funciones. La separación progresiva de CSS y JavaScript queda como mejora futura, no como refactor masivo de esta entrega.

## 3. Hallazgos y correcciones

### 3.1 PWA y recursos

**Hallazgo**
- Había referencias a `manifest.webmanifest`, iconos y `sw.js`, pero no se proporcionaron esos recursos junto al HTML.
- Había metadatos y referencias PWA duplicados en el `<head>`.

**Corrección**
- Creado `manifest.webmanifest` con nombre, nombre corto, descripción, `start_url`, `scope`, `display: standalone`, orientación, colores e iconos.
- Creado `sw.js` con instalación, activación, control de versiones, caché del shell y fallback de navegación offline.
- Creados iconos PNG de 192×192, 512×512, 512×512 maskable, 180×180 para Apple y 32×32 para favicon, además del SVG maestro.
- Unificadas las referencias del manifest y los iconos en el HTML.
- Actualizado el icono de cabecera al símbolo blanco sobre fondo negro para mantener coherencia con el icono de la aplicación.

### 3.2 Temporizador y segundo plano

**Hallazgo**
- El temporizador principal ya utilizaba `Date.now()` y un timestamp de fin, pero la extensión Android añadía un segundo sistema de restauración con otro `setInterval` y listeners adicionales para los mismos controles.
- La duplicidad podía producir dos relojes visuales y estados de parada/restauración no sincronizados.

**Corrección**
- El temporizador principal es la única fuente de verdad.
- El timestamp de finalización se persiste en la clave local existente `mg_android_rest_end_v076`.
- La restauración llama al mismo temporizador y recalcula el tiempo restante a partir de `Date.now()`.
- Eliminado el intervalo y los listeners duplicados de la restauración Android.
- La restauración del borrador y del temporizador espera a que la aplicación principal haya terminado de inicializarse (`mg:app-ready`), en vez de depender únicamente de un retardo fijo.
- La visibilidad y `pagehide` guardan el borrador y solicitan el vaciado de escrituras pendientes.

**Límite:** no se ha podido bloquear un teléfono Android real ni verificar la terminación forzada del proceso. El cálculo por timestamp está implementado, pero el ciclo de vida real debe probarse en el dispositivo. El aviso sonoro/notificación de fin no puede garantizarse en el instante exacto mientras Android suspenda JavaScript: al volver a primer plano se recalcula y se muestra el estado real. No se ha añadido un servidor push ni un programador remoto.

### 3.3 Almacenamiento y conservación de datos

**Hallazgo**
- El arranque dependía de que IndexedDB se abriera correctamente; un rechazo podía impedir completar la inicialización.
- La cola de escrituras se encadenaba sin recuperarse de una promesa rechazada. Un error podía dejar bloqueadas las escrituras posteriores.
- No se exponía un mecanismo para esperar las escrituras pendientes antes de una actualización.

**Corrección**
- Añadido fallback al `localStorage` nativo si IndexedDB no está disponible o no puede abrirse.
- Conservada la migración no destructiva: las claves antiguas que faltan en IndexedDB se importan sin sobrescribir claves existentes.
- La cola de escrituras recupera su cadena después de un error.
- Añadido `window.__mgStorageFlush()` para confirmar escrituras pendientes.
- Se conserva una copia secundaria best-effort en el `localStorage` nativo para compatibilidad con los datos anteriores.
- El aviso de actualización intenta guardar el borrador y confirmar la cola antes de activar la nueva versión.

**Límite:** no se ha ejecutado una prueba real de migración con un perfil de navegador que contenga datos de producción, ni una prueba de cuota llena o corrupción de IndexedDB. Haz una exportación completa antes de probar con datos importantes.

### 3.4 Actualizaciones

**Hallazgo**
- La versión previa anunciaba que había una actualización y mencionaba una acción manual, pero el usuario no disponía de un aviso de actualización visible y accionable en la interfaz.

**Corrección**
- Añadido aviso de actualización con botón **Actualizar** y opción de cerrar.
- La actualización activa `skipWaiting` solo tras la acción del usuario.
- La página se recarga al cambiar el controlador del Service Worker.
- El aviso intenta guardar el entrenamiento y vaciar escrituras pendientes antes de aplicar la actualización.

### 3.5 Seguridad y despliegue

**Corrección**
- Añadido `_headers` para Netlify con `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y una Content Security Policy compatible con los scripts y estilos inline actuales.
- El Service Worker solo intercepta peticiones GET del mismo origen.
- No se guardan entrenamientos ni datos personales en Cache Storage.
- La caché se limita al shell y recursos estáticos; al activar una versión nueva se eliminan únicamente cachés con el prefijo propio de Mi Gimnasio.
- No se han añadido dependencias externas.
- El HTML no declara `fetch()` ni `XMLHttpRequest`; no se observan integraciones de red en el código inspeccionado.
- Se han contado 65 asignaciones a `innerHTML`. Muchas plantillas revisadas escapan valores dinámicos mediante `esc()`, pero se mantiene el riesgo residual hasta revisar cada ruta de entrada/salida.

**Límite**
- Las cabeceras `_headers` solo se aplican si se despliega en Netlify (o se traducen a la configuración del servidor utilizado).
- No se ha verificado un dominio, un certificado HTTPS ni una configuración real de Netlify.
- El HTML utiliza `innerHTML` en numerosos renderizadores. En las plantillas revisadas se observa uso de `esc()` para muchos valores dinámicos, pero no se certifica una auditoría XSS completa de cada ruta de datos.

## 4. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Parseo HTML con parser disponible | Correcto; no se detectaron IDs estáticos duplicados |
| IDs estáticos | 144; duplicados: 0 |
| Sintaxis JavaScript inline | 14/14 bloques pasan `node --check` |
| Sintaxis `sw.js` | Pasa `node --check` |
| Parseo de `manifest.webmanifest` | JSON válido |
| Manifest | `display: standalone`; `start_url` y `scope` relativos |
| Iconos PNG | Dimensiones verificadas: 192, 512, 512 maskable, 180 y 32 px |
| CSS | 21 bloques analizados; sin errores de sintaxis detectados por `tinycss2` |
| Recursos locales del HTML | Referencias locales comprobadas presentes |
| Referencias duplicadas del manifest | Una referencia |
| Servidor HTTP local | HTML, manifest, Service Worker e iconos respondieron HTTP 200 |
| Temporizador duplicado | No quedan referencias a `startRestRestore` ni `restRestoreTimer` |
| Navegador real / renderizado | No se ha podido comprobar desde este entorno |
| Instalación Chrome / Android | No se ha podido comprobar desde este entorno |
| Offline real con Service Worker | No se ha podido comprobar desde este entorno |
| Bloqueo y terminación de proceso Android | No se ha podido comprobar desde este entorno |
| Lighthouse / rendimiento real | No se ha podido comprobar desde este entorno |

### Intento de prueba visual

Se intentó iniciar Chromium headless para cargar la página, pero el proceso terminó con error del entorno y un segundo intento quedó bloqueado hasta agotar el tiempo. Por tanto, no se afirma que la interfaz haya sido validada visualmente en navegador ni que se hayan comprobado todos los botones.

## 5. Funciones conservadas

Se conserva el código funcional existente de:
- Inicio y panel principal.
- Registro de entrenamientos y series.
- Ejercicios y biblioteca.
- Rutinas y rutinas personalizadas.
- Favoritos.
- Historial y calendario.
- Estadísticas, progreso y gráficos.
- Mapas musculares y recomendaciones.
- Coach local.
- Temas y personalización visual.
- Exportación e importación de copias.
- Ajustes Android existentes, vibración y Wake Lock cuando el navegador los admite.

La conservación del código no equivale a una prueba manual individual de cada botón. Esa validación sigue pendiente en navegador y teléfono.

## 6. Archivos creados

- `index.html`
- `manifest.webmanifest`
- `sw.js`
- `icons/icon-192.png`
- `icons/icon-512.png`
- `icons/icon-maskable-512.png`
- `icons/apple-touch-icon.png`
- `icons/favicon-32.png`
- `icons/icon.svg`
- `_headers`
- `README.md`
- `INFORME_TECNICO.md`
- `Mi_Gimnasio_PWA_FINAL.html` (copia independiente con iconos embebidos)

## 7. Pendiente para producción real

1. Publicar el contenido en Netlify con `index.html` en la raíz.
2. Verificar HTTPS real y el dominio definitivo.
3. Abrir la URL en Chrome Android e instalar la PWA.
4. Confirmar manifest, iconos, Service Worker y `navigator.serviceWorker.controller`.
5. Probar offline después de una primera carga online.
6. Ejecutar el escenario de entrenamiento + bloqueo + varios minutos + recuperación.
7. Probar cierre forzado del proceso y reapertura.
8. Probar tamaños 320, 360, 375, 390, 412, 430 px, tablet y escritorio en navegador real.
9. Completar auditoría manual de todos los botones, modales, formularios, navegación y lectores de pantalla.
10. Ejecutar Lighthouse y pruebas de rendimiento en un navegador real.
11. Verificar copia y restauración con un conjunto de datos de prueba y con datos reales respaldados.

## 8. Datos, privacidad y copias

La aplicación guarda los datos en el almacenamiento local del navegador/dispositivo. **No existe sincronización automática entre dispositivos ni servidor de cuenta.** La pérdida del dispositivo o el borrado de los datos del navegador puede implicar pérdida de información. Utiliza periódicamente la función existente **Exportar copia completa** y guarda el JSON fuera del teléfono.

## 9. Conclusión

La entrega incluye una PWA estructuralmente completa (HTML, manifest, iconos, Service Worker, caché offline del shell y cabeceras para Netlify) y corrige problemas concretos detectados en el almacenamiento y la doble gestión del temporizador. Las comprobaciones estáticas y de entrega HTTP son satisfactorias.

No debe etiquetarse aún como “probada en Android” o “certificada para producción”: falta validación real de navegador, instalación, offline, accesibilidad, rendimiento y ciclo de vida Android. El siguiente paso técnico es desplegarla en HTTPS y completar esa matriz de pruebas con un dispositivo real.


## Ajuste visual solicitado — 10/12/2026

- Se han eliminado los avisos emergentes verdes al activar o desactivar el aviso del temporizador. La preferencia y la función de sonido/vibración se mantienen.
- Se ha eliminado el aviso emergente inferior «Serie completada». La serie sigue marcándose como completada y se conserva la vibración breve del dispositivo cuando está disponible.
- Se ha incrementado la versión de caché del service worker a `v1.0.1` para que los dispositivos descarguen esta actualización.
