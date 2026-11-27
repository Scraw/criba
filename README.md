# Criba

**Criba** es una app para Android que rechaza o silencia las llamadas entrantes cuyo número empieza por las cifras que tú elijas. Está pensada para las llamadas comerciales españolas, que desde el 17 de octubre de 2026 deben hacerse desde números que empiezan por **400**, pero sirve para cualquier rango de números españoles de 9 cifras.

Es software libre (GPL-3.0), no tiene anuncios, no usa internet y no envía datos a nadie.

- Android 10 o superior.
- Español e inglés.
- Descarga: [Releases](../../releases) (y próximamente F-Droid).

## Capturas

<p><img src="fastlane/metadata/android/es-ES/images/phoneScreenshots/1.png" width="160" alt="Captura 1"> <img src="fastlane/metadata/android/es-ES/images/phoneScreenshots/2.png" width="160" alt="Captura 2"> <img src="fastlane/metadata/android/es-ES/images/phoneScreenshots/3.png" width="160" alt="Captura 3"> <img src="fastlane/metadata/android/es-ES/images/phoneScreenshots/4.png" width="160" alt="Captura 4"> <img src="fastlane/metadata/android/es-ES/images/phoneScreenshots/6.png" width="160" alt="Captura 6"></p>

## Funcionalidades

### Filtros por prefijo

- Un filtro son las **primeras cifras** de un número, de 3 a 9. Las cifras que faltan hacen de comodín: el filtro `400` abarca del 400000000 al 400999999. Un filtro de 9 cifras es un número concreto.
- Cada filtro tiene su propia acción, **rechazar** o **silenciar**, y la app explica qué supone cada una al crearlo. Por defecto viene marcada rechazar.
  - **Rechazar:** el móvil no suena ni muestra la llamada, se corta al momento y no queda en el registro de llamadas del teléfono, solo en el historial de Criba.
  - **Silenciar:** el móvil no suena ni vibra, pero la llamada aparece en pantalla y puedes contestarla. Queda como perdida en el registro del teléfono y en el historial de Criba.
- Si varios filtros coinciden con un número, manda el **más largo**. Así puedes, por ejemplo, silenciar todo el `400` y rechazar solo el `400123`.
- Los filtros se pueden poner **en pausa** sin borrarlos, y llevar una nota para recordar para qué son.
- El número entrante se normaliza antes de comparar: da igual que llegue como `+34 400 12 34 56`, `0034400123456` o `400123456`. Los números extranjeros y los cortos no se filtran.

### Confirmación antes de bloquear

Al guardar un filtro, Criba te dice **cuántos números** vas a bloquear y **qué rango** abarcan, y te pide confirmarlo. Por ejemplo: "Vas a rechazar 1.000.000 de números, del 400000000 al 400999999".

Además te avisa cuando:

- El rango incluye **móviles o fijos de particulares** (prefijos que empiezan por 6, 7, 8 o 9), con un aviso destacado.
- El filtro ya está cubierto por otro más corto con la misma acción, o va a tener prioridad sobre uno con acción distinta.
- Hay números de tu lista de permitidos dentro del rango.

### Números permitidos

Una lista de números completos que **nunca se bloquean**, aunque coincidan con un filtro. Sirve para excepciones dentro de un rango bloqueado. Los contactos de tu agenda no necesitan estar en ella: Android no pasa por Criba las llamadas de números guardados.

### Números ocultos

Los filtros no pueden actuar sobre números ocultos porque no tienen cifras. Una opción aparte permite no hacer nada (por defecto), rechazarlos o silenciarlos.

### Historial y contador

- Cada llamada rechazada o silenciada queda en el **historial**, con número, fecha y hora, el filtro que coincidió y la acción aplicada. Se guarda de forma permanente.
- Puedes **borrar** entradas sueltas, las de un rango de fechas o todo el historial.
- Un **contador** muestra cuántas llamadas se han filtrado y desde qué fecha. No baja al borrar entradas; al borrarlo todo, puedes elegir ponerlo también a cero.

### Probar un número

Escribe un número y Criba te dice si sonaría, se rechazaría o se silenciaría, y por qué.

### Ajustes

- **Idioma:** el del sistema (español si el teléfono está en español, inglés en otro caso), español o inglés.
- **Tema:** el del sistema, claro u oscuro.

### Privacidad

- Sin permiso de internet, sin anuncios y sin rastreadores.
- Criba solo ve el número de las llamadas entrantes que no están en tu agenda. No accede a tus contactos.
- Los datos no se incluyen en las copias de seguridad en la nube.

### Limitaciones

- Necesita el rol de **app de filtrado de llamadas** de Android, que pide al abrirla. Solo una app puede tenerlo a la vez.
- Las llamadas de WhatsApp, Telegram y otras apps no pasan por el filtro.
- El 400 solo identifica a quien cumple la ley. Las llamadas fraudulentas desde números normales, o con el número falsificado, no se pueden frenar por prefijo.

## Licencia

[GPL-3.0](LICENSE).

## Donaciones

Criba es gratuita y lo seguirá siendo. Si te resulta útil y quieres colaborar con una propina, puedes hacer una donación en Liberapay:

<a href="https://liberapay.com/scrawny/donate"><img alt="Donate using Liberapay" src="https://liberapay.com/assets/widgets/donate.svg"></a>
