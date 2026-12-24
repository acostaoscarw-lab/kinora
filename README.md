# Kinora

Tu centro de películas, series y TV en vivo, al estilo Apple TV: un solo lugar para buscar cualquier título y saber dónde verlo en tus servicios (Netflix, Disney+, HBO Max, Paramount+…), descubrir contenido gratis y legal, y ver canales en vivo gratuitos.

Funciona en PC, iPhone, Android, Samsung, LG, Android TV y Chromecast con Google TV. Es una web app: no hay que compilar nada.

## Qué incluye

- **Bienvenida** en 2 pasos: tu nombre y tus apps.
- **Inicio**: carrusel destacado con «Ver en Netflix» directo, tendencias, una fila por cada servicio que pagas, «Mis apps» (accesos a Netflix, Disney+, HBO Max, Paramount+, YouTube, Spotify, Win Sports…), películas gratis y populares.
- **Películas / Series**: por género, con el filtro «Solo mis servicios».
- **Detalle**: sinopsis, reparto, tráiler, y **dónde ver** en tu país (marca «Lo tienes» en tus servicios y abre la app).
- **Gratis**: títulos con anuncios o gratuitos (Pluto TV, ViX, Tubi, RTVC Play, Plex, YouTube).
- **En vivo**: Canal RCN (señal 24 horas), Noticias Caracol, Citytv/CityNoticias, Noticias RCN y NTN24 con su transmisión oficial de YouTube; Canal 1, Señal Colombia, Canal Institucional, Red+ Noticias, RCN Más, Blu Radio, Radiónica y La Kalle con su señal oficial; accesos a Pluto TV, ViX, Tubi y RTVC Play; y las listas M3U oficiales que agregues. Las señales nacionales solo se ven desde Colombia.
- **Perfiles** para la familia, cada uno con su lista.
- **¿Qué vemos hoy?**: respondes qué te provoca, cuánto tiempo tienes y con quién, y Kinora propone 3 opciones de tus apps (o de Kinora). Con la nube, la familia vota desde sus celulares con un enlace.
- **Series que sigues**: botón «Seguir» en cada serie; el inicio y Mi lista muestran el próximo capítulo y cuándo sale, con aviso al abrir y «Avisos en mi calendario» (.ics con alarma a la hora del estreno). Datos de TVmaze.
- **Para ti**: recomendaciones por perfil (y «Porque viste…») según lo que cada quien ve y guarda; se calculan en el dispositivo.
- **Guía de TV**: qué están pasando ahora y qué sigue en los canales en vivo y en los de antena.
- **Sincronización y Ver juntos** con la nube gratuita de la familia (ver abajo).
- **Control remoto**: se navega con las flechas y el botón Atrás del TV.
- **Compartir con mi familia**: copia la configuración y pégala en otro dispositivo.

## Funciona al abrirla

Sin configurar nada ya tienes: series nuevas de cada plataforma (TVmaze), en qué app está cada serie, búsqueda de series, TV en vivo, perfiles y Mi lista.

## Películas propias y Kinora Player

Kinora trae 5 películas completas que se ven dentro de la app, gratis y sin anuncios: Sintel, Tears of Steel, Big Buck Bunny, Elephants Dream y Caminandes: Gran Dillama. Se reproducen desde el Internet Archive. Son cine abierto de la Blender Foundation (© Blender Foundation · blender.org), con licencia Creative Commons Atribución, así que se pueden distribuir legalmente.

El reproductor propio (`player.js`) tiene:
- Calidad adaptable (HLS) cuando el video la ofrece, como en los canales en vivo.
- Subtítulos en español e inglés, velocidad de 0.5× a 2×.
- Vista previa en miniatura al adelantar, «Saltar intro» y «A continuación» con cuenta regresiva.
- «Seguir viendo» por perfil, pantalla completa, imagen en imagen y controles en la pantalla de bloqueo.
- Gestos en el celular (doble toque a los lados = ±10 s) y control remoto del TV (flechas, OK, Atrás).

En `media/<película>/` solo hay pósters, miniaturas y subtítulos (unos KB): los videos no se guardan aquí.

## 1. Opcional: clave gratuita de TMDB (películas y todo en español)

1. Crea una cuenta en https://www.themoviedb.org
2. Ve a Ajustes → API → solicita una clave (tipo «Personal»).
3. Copia el **Token de acceso de lectura de la API** y pégalo en Kinora.

## 2. Publicarla gratis (GitHub Pages)

1. Sube esta carpeta a un repositorio **público** de GitHub (Pages gratis solo funciona en repos públicos; el código no contiene claves).
2. En el repositorio: Settings → Pages → Source: «Deploy from a branch», rama `main`, carpeta `/ (root)`.
3. En 1–2 minutos queda en `https://TU-USUARIO.github.io/kinora/`.

## 3. Instalarla en cada dispositivo

| Dispositivo | Cómo |
|---|---|
| PC | Abre el enlace en Chrome o Edge → icono «Instalar» en la barra de direcciones. |
| iPhone | Safari → Compartir → «Agregar a inicio». |
| Android | Chrome → menú ⋮ → «Instalar app». |
| Samsung / LG | Abre el navegador del TV (Internet / Web Browser), entra al enlace y guárdalo en favoritos o en el inicio. |
| Android TV / Chromecast | Instala la app de Kinora (ver «App para Android TV» más abajo). |

## Límites que conviene saber

- Kinora **no reproduce** el contenido de Netflix, Disney+, HBO Max, etc.: te dice dónde está y abre la app oficial. Ninguna plataforma permite reproducir su catálogo fuera de su app.
- Los canales nacionales (Caracol, RCN, Canal 1) se ven gratis por **antena TDT** desde la entrada de TV de tus Samsung y LG; una página web no puede leer esa señal.
- Sin conectar la nube, perfiles y listas se guardan en cada dispositivo (ver «Sincronizar dispositivos»).
- Algunos canales en vivo pueden estar fuera del aire o bloqueados fuera de Colombia.

## Sincronizar dispositivos y «Ver juntos» (Supabase, gratis)

Perfiles, Mi lista, «Seguir viendo», apps y clave de TMDB se comparten entre todos los dispositivos, y el reproductor tiene el botón **Ver juntos** (una sala sincronizada que se comparte con un enlace).

1. Crea una cuenta en [supabase.com](https://supabase.com) y un proyecto nuevo (región São Paulo).
2. En **SQL Editor** pega y corre [`supabase/setup.sql`](supabase/setup.sql) (también está en Kinora → Perfil).
3. En **Project Settings → API** copia la *Project URL* y la clave *anon* o *publishable* y pégalas en Kinora → Perfil → «Sincroniza tus dispositivos».
4. Para conectar otro dispositivo de la casa: ábrelo, toma el código de 8 letras que muestra y escríbelo en Kinora → Perfil → **Conectar un TV** de un dispositivo ya conectado (conexión directa con PeerJS; el código cambia cada 10 minutos). Para otra casa: **Invitar a otra casa** comparte un enlace.

Cómo funciona: los datos de la familia viven en una sola fila, cuyo id es un código aleatorio de 32 caracteres que solo viaja al conectar un dispositivo (código o enlace de invitación). La tabla no se puede leer directamente (RLS sin políticas); solo dos funciones (`kinora_get`, `kinora_put`) con ese código. «Ver juntos» usa Supabase Realtime (Broadcast y Presence) sin guardar nada. La clave *anon/publishable* es pública por diseño. Los proyectos gratuitos se pausan tras 7 días sin uso; se reactivan desde el panel de Supabase.

## Avisos al celular con la app cerrada

«¡Gol de tu equipo!», «Empieza en 10 minutos», «Final» y «Capítulo nuevo de tu serie», aunque Kinora esté cerrada (en iPhone, con Kinora agregada a la pantalla de inicio, iOS 16.4+). Los manda la función [`supabase/kinora-push.ts`](supabase/kinora-push.ts), que corre en la nube de la familia cada minuto (pg_cron, [`supabase/push.sql`](supabase/push.sql)) y usa Web Push con claves VAPID que genera y guarda ella misma. Kinora → Perfil → «Avisos en este celular» guía la instalación (copiar el programa y el SQL) y la activación por perfil: goles de mis equipos o de toda la Premier, partido por empezar y capítulos nuevos.

## Guía de TV

`.github/workflows/epg.yml` corre cada hora; cada 6 horas ejecuta `tools/epg.mjs` (programación de mi.tv para Señal Colombia, Canal Institucional, Caracol, RCN, Canal 1 y Canal Capital) y publica `epg.json` en la rama `epg`, que se reemplaza en cada corrida para no ocupar espacio. La app la lee desde `raw.githubusercontent.com`. GitHub pausa las tareas programadas de un repositorio sin actividad en 60 días: se reactivan en la pestaña Actions.

## Fútbol

Por ahora la pestaña **Fútbol** muestra solo la **Premier League** (las demás ligas siguen en `LEAGUES` de `app.js`; se activan en `FUT_ON`):

- **Partidos**: los próximos 21 días por día y los resultados de la última semana, con marcador en vivo cada minuto.
- **Tabla**: posiciones, puntos, goles, diferencia y los últimos 5 resultados, con las zonas de Champions, Europa League y descenso.
- **Ficha de cada partido**: resumen (goles con autor y asistencia, tarjetas y cambios), alineaciones con formación, estadísticas y minuto a minuto; antes del partido, cómo llega cada equipo. El resumen en video se abre en ESPN.
- **Dónde verlo**: todos los partidos en Disney+ Premium (ESPN); el canal exacto no viene en los datos públicos.
- **Jornadas** con flechas para ir a la anterior o la siguiente (se calculan con los partidos jugados de cada equipo).
- **Goleadores y asistidores** de la liga.
- **Página de cada equipo** (desde la tabla, los goleadores o la ficha): próximo partido con cuenta regresiva, racha, últimos resultados, próximos partidos y sus goleadores.
- **Avisos de gol** mientras Kinora está abierta: de tus equipos, de toda la liga o apagados.
- **Enlace de Disney+**: el botón abre la Premier League en Disney+; si alguien de la familia pega el enlace exacto del partido (Disney+ → Compartir → Copiar enlace), el botón abre ese partido y el enlace se sincroniza con la nube. Disney no publica esos enlaces, por eso no se pueden obtener solos.
- **Mis equipos** con la estrella y sus partidos al calendario.

Datos: API pública de ESPN en español (`espn.js` los compacta). Si el navegador no logra leerla, la app usa `futbol.json`, que GitHub Actions publica cada hora en la rama `epg` (`tools/futbol.mjs`), con la tabla y las fichas de los partidos recientes.

## App para celulares Android

[`kinora.apk`](kinora.apk) (código en `android/phone/`, se compila con `android/build.sh phone`): Kinora a pantalla completa, más lo que la web no puede hacer en Android:

- **Avisos** 15 minutos antes de cada partido de tus equipos y cuando sale un capítulo de tus series (alarmas locales con la agenda que le pasa la web; sin servidor).
- **Marcador en vivo fijo en las notificaciones** durante el partido (ESPN cada minuto), con aviso de cada gol y del final. Empieza solo con el aviso del partido o con «Marcador en las notificaciones» en la ficha.
- **Widget «Kinora hoy»** con lo próximo de tu agenda.

En un celular Android, Kinora → Perfil → «Kinora para Android» la descarga.

## App para Android TV y Chromecast con Google TV

`android/` es una app pequeña (unos 80 KB) que muestra Kinora a pantalla completa y abre «Ver en Netflix», «Ver en Disney+», YouTube, etc. en la app oficial del TV. El contenido sigue viniendo de GitHub Pages, así que se actualiza solo; la app casi nunca hay que reinstalarla.

Instalar en el TV: en Google Play del TV instala **Downloader** (de AFTVnews). Luego en Ajustes → Sistema → Información, presiona 7 veces «Compilación del SO de Android TV» para activar las opciones de desarrollador, y en Ajustes → Apps → Seguridad y restricciones → Fuentes desconocidas activa Downloader. En Downloader escribe `https://acostaoscarw-lab.github.io/kinora/tv.apk` e instala.

**Protector de pantalla:** dentro de Kinora aparece solo tras 5 minutos sin usar el control (Perfil → Al abrir Kinora → Protector de pantalla). La app también trae el protector para el sistema (`KinoraDream`). Google TV no deja elegirlo en Ajustes; se puede activar desde un computador con `adb` (opciones de desarrollador → Depuración por red):

```
adb connect IP_DEL_TV:5555
adb shell settings put secure screensaver_components app.kinora.tv/.KinoraDream
adb shell settings put secure screensaver_enabled 1
```

Para volver al de Google: Ajustes → Sistema → Modo ambiente, y elegir de nuevo una opción.

**¿Seguimos?:** al volver de Netflix, Disney+ u otra app abierta desde Kinora, el TV pregunta si seguir ahí o ver otra cosa. En el celular y el PC sale una tarjeta abajo.

Compilar: `android/build.sh` (ver el encabezado del script). La clave de firma no está en el repositorio: una versión firmada con otra clave obliga a desinstalar la anterior antes de instalarla.

---
Este producto usa la API de TMDB pero no está avalado ni certificado por TMDB. Datos de disponibilidad: JustWatch.

### Cine libre dentro de Kinora

**Cine clásico del Internet Archive:** Explorar → Clásicos (y la fila «Más cine clásico» del inicio, la búsqueda y «Más clásicos» en cada ficha) carga en vivo miles de películas de la colección *Feature Films* del Internet Archive, solo con licencia de dominio público o Creative Commons y filtrando contenido para adultos. La sinopsis llega en el idioma original (casi siempre inglés). Las que alguien empieza a ver se recuerdan en su perfil para «Seguir viendo» y se sincronizan.


Además de las películas propias, Kinora reproduce dentro de la app:

- **Clásicos de dominio público** (25 películas) del Internet Archive (archive.org, colección Feature Films), con el reproductor Kinora.
- **Cortos de Blender Studio** (11) con el video oficial de su canal de YouTube, dentro de Kinora y guardando por dónde vas.
- **Tráileres** (con clave TMDB) y **canales en vivo** oficiales.

Ningún video se guarda en este repositorio: las 5 películas propias de Blender también se reproducen desde el Internet Archive, así que el sitio pesa unos 2 MB.
