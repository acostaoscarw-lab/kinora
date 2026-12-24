/* Kinora: películas, series y TV en vivo en un solo lugar.
   JavaScript plano (sin compilación) para que funcione también en los navegadores de los TVs.
   Fuentes: TVmaze (series, sin clave), TMDB (películas y "dónde ver", con clave gratuita opcional). */
(function () {
  'use strict';

  /* ================= Datos fijos ================= */
  var TVM = 'https://api.tvmaze.com';
  var TMDB = 'https://api.themoviedb.org/3';
  var IMG = 'https://image.tmdb.org/t/p/';
  var REGIONS = [['CO', 'Colombia'], ['MX', 'México'], ['US', 'Estados Unidos'], ['ES', 'España'], ['AR', 'Argentina'], ['CL', 'Chile'], ['PE', 'Perú'], ['EC', 'Ecuador'], ['VE', 'Venezuela']];

  // s = URL de búsqueda dentro de la app (solo donde existe); m = cómo se llama en los catálogos.
  var APPS = [
    { id: 'netflix', n: 'Netflix', k: 'N', c: '#c50f1c', u: 'https://www.netflix.com', s: 'https://www.netflix.com/search?q=', m: /netflix/i },
    { id: 'disney', n: 'Disney+', k: 'D+', c: '#113ccf', u: 'https://www.disneyplus.com', s: 'https://www.disneyplus.com/search?q=', m: /disney|star\+|hulu/i },
    { id: 'hbomax', n: 'HBO Max', k: 'max', c: '#5a26c9', u: 'https://play.hbomax.com', s: 'https://play.hbomax.com/search?q=', m: /^(hbo ?)?max$|hbo/i },
    { id: 'prime', n: 'Prime Video', k: 'P', c: '#1a98ff', u: 'https://www.primevideo.com', s: 'https://www.primevideo.com/search?phrase=', m: /amazon|prime video/i },
    { id: 'paramount', n: 'Paramount+', k: 'P+', c: '#0064ff', u: 'https://www.paramountplus.com', m: /paramount/i },
    { id: 'appletv', n: 'Apple TV+', k: 'tv', c: '#333', u: 'https://tv.apple.com', s: 'https://tv.apple.com/search?term=', m: /apple tv/i },
    { id: 'youtube', n: 'YouTube', k: '▶', c: '#e30f0f', u: 'https://www.youtube.com', s: 'https://www.youtube.com/results?search_query=', m: /youtube/i, free: 1 },
    { id: 'spotify', n: 'Spotify', k: 'S', c: '#1aa34a', u: 'https://open.spotify.com', music: 1 },
    { id: 'winsports', n: 'Win Sports', k: 'W', c: '#00843d', u: 'https://www.winsports.co', sport: 1 },
    { id: 'crunchyroll', n: 'Crunchyroll', k: 'C', c: '#f47521', u: 'https://www.crunchyroll.com', s: 'https://www.crunchyroll.com/search?q=', m: /crunchyroll/i },
    { id: 'vix', n: 'ViX', k: 'V', c: '#ff5c00', u: 'https://vix.com', m: /\bvix\b/i, free: 1 },
    { id: 'pluto', n: 'Pluto TV', k: 'P', c: '#2d2d9b', u: 'https://pluto.tv', m: /pluto/i, free: 1 },
    { id: 'tubi', n: 'Tubi', k: 'T', c: '#7408ff', u: 'https://tubitv.com', m: /tubi/i, free: 1 },
    { id: 'rtvcplay', n: 'RTVC Play', k: 'R', c: '#0a6b5d', u: 'https://www.rtvcplay.co', free: 1 },
    { id: 'plex', n: 'Plex', k: 'P', c: '#c98a00', u: 'https://watch.plex.tv', m: /plex/i, free: 1 }
  ];

  // Canales gratuitos transmitidos por el propio canal o por una plataforma oficial.
  // yt = canal oficial de YouTube: se ve su transmisión en vivo dentro de Kinora (los canales permiten insertarla).
  var CHANNELS = [
    { n: 'Canal RCN', g: 'Nacionales', yt: 'UCSCAJJ1RJ4rfRTVW4gjYTpQ', c: '#e2001a', k: 'RCN', ep: 'rcn' },
    { n: 'Noticias Caracol', g: 'Nacionales', yt: 'UC2Xq2PK-got3Rtz9ZJ32hLQ', c: '#0a58d0', k: 'C' },
    { n: 'Canal 1', g: 'Nacionales', u: 'https://mdstrm.com/live-stream-playlist/5a5e1c2568b1910913db5fe2.m3u8', c: '#222', k: '1', ep: 'canal-1' },
    { n: 'Citytv · CityNoticias', g: 'Nacionales', yt: 'UCVm8Hx9VVUskLNBbb7uhzUg', c: '#7a2b8f', k: 'City' },
    { n: 'Señal Colombia', g: 'TV pública', u: 'https://streaming.rtvc.gov.co/TV_Senal_Colombia_live/smil:live.smil/playlist.m3u8', c: '#e5007d', k: 'SC', ep: 'senal-colombia' },
    { n: 'Canal Institucional', g: 'TV pública', u: 'https://streaming.rtvc.gov.co/TV_CanalInstitucional_live/smil:live.smil/playlist.m3u8', c: '#003b7a', k: 'CI', ep: 'canal-institucional' },
    { n: 'Noticias RCN', g: 'Noticias', yt: 'UCnr6pbeXJmkNQJ9PSYle7QQ', c: '#e2001a', k: 'NR' },
    { n: 'NTN24', g: 'Noticias', yt: 'UCEJs1fTF3KszRJGxJY14VrA', c: '#c8102e', k: 'NTN' },
    { n: 'Red+ Noticias', g: 'Noticias', u: 'https://inforedvos.lcdn.claro.net.co/Content/HLS_HLS_DIR/Live/channel(REDMASHDWEB)/master.m3u8', c: '#d00', k: 'R+' },
    { n: 'RCN Más', g: 'Novelas', u: 'https://rcntv-rcnmas-1-us.roku.wurl.tv/3000.m3u8', c: '#0047ab', k: 'R+' },
    { n: 'Blu Radio', g: 'Radio', u: 'https://mdstrm.com/live-stream-playlist/58d1921a72e2b22e2905e493.m3u8', c: '#0057b8', k: 'BLU' },
    { n: 'Radiónica', g: 'Radio', u: 'https://streaming.rtvc.gov.co/TV_Radionica_live/live-750/playlist.m3u8', c: '#222', k: 'Rn' },
    { n: 'La Kalle', g: 'Radio', u: 'https://mdstrm.com/live-stream-playlist/58d191f07290fbb058025843.m3u8', c: '#e09b00', k: 'LK' }
  ];
  // Canales de la antena digital (TDT): no se transmiten por internet, pero mostramos su programación.
  var TDT = [
    { n: 'Caracol', ep: 'caracol', c: '#0a58d0', k: 'C' },
    { n: 'Canal Capital', ep: 'canal-capital', c: '#7a2b8f', k: 'CC' }
  ];
  // Películas propias: cine abierto de la Blender Foundation (licencia CC BY), servido por Kinora en HLS adaptable.
  var FILMS = [
    { id: 'sintel', ia: 'Sintel', file: 'sintel-2048-stereo.mp4', title: 'Sintel', year: 2010, dur: 888, age: '+12', g: ['Fantasía', 'Aventura', 'Animación'], dir: 'Colin Levy',
      tag: 'Una cazadora. Un dragón. Una promesa.',
      ov: 'Sintel cruza montañas heladas y desiertos interminables buscando a Scales, la cría de dragón que rescató y crió como a un hermano hasta que se la arrebataron. Al final del camino la espera una verdad que lo cambia todo.',
      subs: [['es', 'Español'], ['en', 'English']], intro: null, credits: 742, thumbs: 68 },
    { id: 'tos', ia: 'Tears-of-Steel', file: 'tears_of_steel_720p.mp4', title: 'Tears of Steel', year: 2012, dur: 734, age: '+12', g: ['Ciencia ficción', 'Acción'], dir: 'Ian Hubert',
      tag: 'Para salvar el futuro, hay que reparar el pasado.',
      ov: 'En una Ámsterdam devastada por robots, un grupo de científicos y guerreros prepara un plan desesperado: recrear en un puente el momento exacto en que una pareja se separó, para cambiar el destino del mundo.',
      subs: [['es', 'Español'], ['en', 'English']], intro: null, credits: 588, thumbs: 66 },
    { id: 'bbb', ia: 'BigBuckBunny_124', file: 'Content/big_buck_bunny_720p_surround.mp4', title: 'Big Buck Bunny', year: 2008, dur: 596, age: 'TP', g: ['Comedia', 'Animación', 'Familiar'], dir: 'Sacha Goedegebure',
      tag: 'No le busques pelea a un conejo gigante.',
      ov: 'Un conejo enorme y bonachón despierta con ganas de disfrutar la primavera, hasta que tres roedores bravucones se meten con él y con las mariposas del bosque. Lo que sigue es la venganza más ingeniosa de la pradera. Sin diálogos: ideal para toda la familia.',
      subs: [], intro: null, credits: 490, thumbs: 90 },
    { id: 'ed', ia: 'ElephantsDream', file: 'ed_hd.mp4', title: 'Elephants Dream', year: 2006, dur: 658, age: '+7', g: ['Ciencia ficción', 'Animación', 'Surrealista'], dir: 'Bassam Kurdali',
      tag: 'La primera película abierta de la historia.',
      ov: 'Proog guía al joven Emo por una máquina infinita de cables, teléfonos y puertas imposibles. Lo que para uno es un mundo maravilloso, para el otro es una prisión. Un viaje surrealista que inauguró el cine de código abierto.',
      subs: [], intro: [0, 22], credits: 568, thumbs: 90 },
    { id: 'cam', ia: 'Caminandes2GranDillama', file: '02_gran_dillama_1080p.mp4', title: 'Caminandes: Gran Dillama', year: 2013, dur: 146, age: 'TP', g: ['Comedia', 'Animación', 'Familiar'], dir: 'Pablo Vázquez',
      tag: 'Una llama. Una cerca eléctrica. Cero paciencia.',
      ov: 'Koro, una llama de la Patagonia, ve que el pasto del otro lado de la cerca es mucho más verde. El problema: la cerca está electrificada. Un corto sin diálogos, perfecto para los más pequeños.',
      subs: [], intro: null, credits: 128, thumbs: 90 }
  ];
  FILMS.forEach(function (f) { f.col = 'kin'; });
  /* Cortos de Blender Studio: video oficial de su canal de YouTube, reproducido dentro de Kinora */
  var BS = [
    ['spring', 'WhWc3b3KhnY', 'Spring', 2019, 464, '+7', ['Fantasía', 'Animación'], 'Andy Goralczyk', 'Una pastora, su perro y los espíritus de la montaña.', 'Una joven pastora y su perro se enfrentan a antiguos espíritus para que el ciclo de la vida siga su curso. Un cuento visual sobre el miedo, la pérdida y la primavera que siempre vuelve.'],
    ['sprite', '_cMxraX_5RE', 'Sprite Fright', 2021, 629, '+12', ['Comedia', 'Terror', 'Animación'], 'Matthew Luhn y Hjalti Hjálmarsson', 'Unos adolescentes, un bosque y unos duendes nada amigables.', 'Un grupo de adolescentes llega a un bosque británico para pasar el día. Lo que no saben es que lo cuidan unos pequeños seres de hongo que no toleran a los visitantes maleducados. Comedia de terror al estilo de los 80.'],
    ['cosmos', 'Y-rmzh0PI3c', 'Cosmos Laundromat', 2015, 730, '+12', ['Ciencia ficción', 'Comedia', 'Animación'], 'Mathieu Auvray', 'Una oveja cansada de vivir. Un vendedor con otra idea.', 'En una isla desolada, Franck, una oveja harta de todo, conoce a Victor, un extraño vendedor que le ofrece el regalo de una vida. Y luego otra, y otra más.'],
    ['agent', 'mN0zPOpADL4', 'Agent 327: Operation Barbershop', 2017, 231, '+7', ['Acción', 'Comedia', 'Animación'], 'Colin Levy y Hjalti Hjálmarsson', 'El agente secreto más torpe de Holanda.', 'El agente 327 se infiltra en una barbería de Ámsterdam que esconde mucho más que tijeras y navajas. Acción y humor con el espía clásico del cómic holandés.'],
    ['coffee', 'PVGeM40dABA', 'Coffee Run', 2020, 182, 'TP', ['Comedia', 'Animación'], 'Hjalti Hjálmarsson', 'Un café de más puede cambiarlo todo.', 'Impulsada por la cafeína, una joven atraviesa a toda velocidad sus recuerdos y sus pérdidas en una carrera que no puede detener.'],
    ['charge', 'UXqq0ZvbOnk', 'Charge', 2022, 240, '+12', ['Acción', 'Ciencia ficción', 'Animación'], 'Blender Studio', 'Un mundo sin energía. Una anciana con un plan.', 'En un futuro donde la energía vale más que el oro, una anciana se enfrenta a un robot de seguridad para conseguir lo que necesita.'],
    ['wing', 'u9lj-c29dxI', 'Wing It!', 2023, 260, 'TP', ['Comedia', 'Animación', 'Familiar'], 'Blender Studio', 'Un gato y un perro quieren volar.', 'Un gato y un perro construyen un cohete con lo que encuentran en la granja. ¿Qué podría salir mal? Todo.'],
    ['llamigos', 'SkVqJ1SGeL0', 'Caminandes 3: Llamigos', 2016, 150, 'TP', ['Comedia', 'Animación', 'Familiar'], 'Pablo Vázquez', 'Koro vuelve, ahora con un pingüino.', 'En pleno invierno patagónico, la llama Koro busca comida y se cruza con Oti, un pingüino con el que tendrá que compartir mucho más que unas bayas.'],
    ['hero', 'pKmSdY56VtY', 'Hero', 2018, 238, '+7', ['Aventura', 'Animación'], 'Daniel Martínez Lara', 'Dibujada a mano, en 3D.', 'Una joven y un dragón en un duelo épico, animado a mano en un espacio tridimensional. Una demostración de lo que se puede hacer con Grease Pencil.'],
    ['glass', 'lqiN98z6Dak', 'Glass Half', 2015, 193, 'TP', ['Comedia', 'Animación'], 'Beau Janzen', 'Dos críticos, una galería y ningún acuerdo.', 'En una galería de arte, dos críticos no logran ponerse de acuerdo sobre nada. Un duelo de egos donde el arte es lo de menos.']
  ].map(function (a) { return { id: 'bs-' + a[0], yt: a[1], title: a[2], year: a[3], dur: a[4], age: a[5], g: a[6], dir: a[7], tag: a[8], ov: a[9], col: 'bs', subs: [] }; });
  /* Clásicos de dominio público del Internet Archive (archive.org, colección Feature Films) */
  var IA = [
    ['his_girl_friday', 'his_girl_friday.mp4', 'Luna nueva', 'His Girl Friday', 1940, 5504, 'TP', ['Comedia', 'Romance'], 'Howard Hawks', 'Cary Grant y Rosalind Russell a toda velocidad.', 'Un editor de periódico hace lo imposible para que su exesposa, la mejor reportera de la ciudad, no se case y cubra una última gran noticia. Una de las comedias más rápidas e ingeniosas de Hollywood.'],
    ['The_General_Buster_Keaton', 'The_General.mp4', 'El maquinista de la General', 'The General', 1926, 4723, 'TP', ['Comedia', 'Aventura', 'Cine mudo'], 'Buster Keaton y Clyde Bruckman', 'La persecución en tren más famosa del cine mudo.', 'Durante la guerra civil estadounidense, un maquinista persigue a los espías que le robaron su locomotora, La General, y a su novia. Buster Keaton en estado puro.'],
    ['charlie_chaplin_film_fest', 'charlie_chaplin_film_fest.mp4', 'Festival Charlie Chaplin', 'Charlie Chaplin Festival', 1938, 4646, 'TP', ['Comedia', 'Cine mudo'], 'Charles Chaplin', 'Cuatro cortos clásicos de Charlot.', 'Una selección de los cortos que Chaplin rodó en 1916 y 1917, reunidos con música y efectos. Risas para toda la familia con el vagabundo más famoso del cine.'],
    ['TheFlyingDeuces', 'The_Flying_Deuces.mp4', 'Laurel y Hardy en la Legión Extranjera', 'The Flying Deuces', 1939, 4077, 'TP', ['Comedia'], 'A. Edward Sutherland', 'El Gordo y el Flaco se alistan por despecho.', 'Después de un desengaño amoroso, Oliver arrastra a Stan a la Legión Extranjera francesa. Los problemas, los aviones y las canciones no tardan en llegar.'],
    ['gullivers_travels1939', 'gullivers_travels1939.mp4', 'Los viajes de Gulliver', "Gulliver's Travels", 1939, 4359, 'TP', ['Animación', 'Familiar', 'Aventura'], 'Dave Fleischer', 'Un gigante en el país de los diminutos.', 'Tras un naufragio, Gulliver despierta en Liliput, un reino de personas diminutas a punto de entrar en guerra por una canción de boda. Clásico de la animación de los estudios Fleischer.'],
    ['JungleBook', 'Jungle_Book.mp4', 'El libro de la selva', 'Jungle Book', 1942, 6294, 'TP', ['Aventura', 'Familiar'], 'Zoltan Korda', 'Mowgli, el niño criado por lobos.', 'Mowgli vuelve a la aldea después de crecer entre los animales de la selva, pero la codicia de los hombres pone en peligro a todos. Adaptación en Technicolor del libro de Kipling.'],
    ['little_princess', 'little_princess.mp4', 'La princesita', 'The Little Princess', 1939, 5566, 'TP', ['Drama', 'Familiar'], 'Walter Lang', 'Shirley Temple nunca pierde la esperanza.', 'Sara vive como una princesa en un internado de Londres hasta que su padre desaparece en la guerra. Convertida en sirvienta, se niega a creer que él haya muerto.'],
    ['royal_wedding', 'royal_wedding.mp4', 'Bodas reales', 'Royal Wedding', 1951, 5497, 'TP', ['Musical', 'Romance'], 'Stanley Donen', 'Fred Astaire baila por las paredes y el techo.', 'Dos hermanos bailarines viajan a Londres para actuar durante la boda real y cada uno encuentra el amor. Incluye el famoso número en el que Astaire baila en el techo.'],
    ['meet_john_doe', 'meet_john_doe.mp4', 'Juan Nadie', 'Meet John Doe', 1941, 7371, 'TP', ['Drama', 'Comedia'], 'Frank Capra', 'Un hombre común contra un país entero.', 'Una periodista inventa a «Juan Nadie», un hombre que amenaza con quitarse la vida en protesta contra la injusticia. Cuando contratan a un vagabundo para interpretarlo, el personaje se vuelve un movimiento nacional.'],
    ['penny_serenade', 'penny_serenade.mp4', 'Serenata nostálgica', 'Penny Serenade', 1941, 7147, '+7', ['Drama', 'Romance'], 'George Stevens', 'Una pareja recuerda su vida canción por canción.', 'A punto de separarse, Julie escucha los discos que marcaron su matrimonio con Roger. Cada canción la devuelve a un momento de alegría o de dolor. Con Cary Grant e Irene Dunne.'],
    ['mclintok_widescreen', 'McLintock_512kb.mp4', 'McLintock!', 'McLintock!', 1963, 7607, '+7', ['Western', 'Comedia'], 'Andrew V. McLaglen', 'John Wayne y Maureen O’Hara, a los golpes.', 'Un poderoso ganadero ve llegar a su pueblo a su esposa, que lo dejó hace años y viene dispuesta a llevarse a su hija. Western de comedia con una de las peleas en el barro más famosas del cine.'],
    ['lost_world', 'lost_world.mp4', 'El mundo perdido', 'The Lost World', 1925, 4085, 'TP', ['Aventura', 'Ciencia ficción', 'Cine mudo'], 'Harry O. Hoyt', 'Dinosaurios vivos en plena selva.', 'Una expedición viaja a la Amazonía para probar que los dinosaurios siguen vivos en una meseta aislada. Basada en Arthur Conan Doyle, con efectos especiales pioneros.'],
    ['ThePhantomoftheOpera', 'Phantom_of_the_Opera_512kb.mp4', 'El fantasma de la ópera', 'The Phantom of the Opera', 1925, 6388, '+12', ['Terror', 'Cine mudo'], 'Rupert Julian', 'Lon Chaney y la máscara más famosa del cine.', 'Bajo la Ópera de París vive un hombre enmascarado obsesionado con una joven cantante. El clásico de terror mudo que hizo legendario a Lon Chaney.'],
    ['Nosferatu_most_complete_version_93_mins.', 'Nosferatu_1922_Symphony_of_Horror_512kb.mp4', 'Nosferatu', 'Nosferatu', 1922, 5601, '+12', ['Terror', 'Cine mudo'], 'F. W. Murnau', 'El vampiro original.', 'Un agente inmobiliario viaja a los Cárpatos para cerrar un negocio con el conde Orlok, sin saber que llevará la muerte de vuelta a su ciudad. La obra maestra del expresionismo alemán.'],
    ['DasKabinettdesDoktorCaligariTheCabinetofDrCaligari', 'The_Cabinet_of_Dr._Caligari_512kb.mp4', 'El gabinete del doctor Caligari', 'Das Cabinet des Dr. Caligari', 1920, 3061, '+12', ['Terror', 'Cine mudo'], 'Robert Wiene', 'Un sonámbulo, un doctor y una ola de crímenes.', 'En una feria de pueblo, el doctor Caligari exhibe a un sonámbulo que predice el futuro. Esa misma noche empiezan los asesinatos. Decorados imposibles y un final que cambió el cine.'],
    ['BattleshipPotemkin', 'Battleship_Potemkin_512kb.mp4', 'El acorazado Potemkin', 'Bronenosets Potyomkin', 1925, 4381, '+12', ['Drama', 'Historia', 'Cine mudo'], 'Serguéi Eisenstein', 'La escalera de Odesa.', 'Los marineros del acorazado Potemkin se rebelan contra sus oficiales en 1905, y la ciudad de Odesa se une a ellos. Una de las películas más influyentes de la historia.'],
    ['night_of_the_living_dead_dvd', 'Night.mp4', 'La noche de los muertos vivientes', 'Night of the Living Dead', 1968, 5731, '+15', ['Terror'], 'George A. Romero', 'La película que inventó a los zombis modernos.', 'Un grupo de desconocidos se atrinchera en una granja mientras los muertos vuelven a la vida y rodean la casa. El clásico independiente que cambió el cine de terror.'],
    ['house_on_haunted_hill_ipod', 'house_on_haunted_hill_512kb.mp4', 'House on Haunted Hill', 'House on Haunted Hill', 1959, 4483, '+12', ['Terror', 'Misterio'], 'William Castle', 'Una noche en una casa embrujada. Diez mil dólares de premio.', 'Un millonario excéntrico, interpretado por Vincent Price, invita a cinco desconocidos a pasar la noche en una mansión con fama de asesina. Quien sobreviva hasta el amanecer, cobra.'],
    ['CarnivalofSouls', 'CarnivalOfSouls.mp4', 'El carnaval de las almas', 'Carnival of Souls', 1962, 4979, '+12', ['Terror', 'Misterio'], 'Herk Harvey', 'Sobrevivió al accidente. ¿O no?', 'Tras salir ilesa de un accidente, una organista se muda a otra ciudad, donde la persigue un hombre pálido y la atrae un salón de baile abandonado. Un clásico de culto.'],
    ['TheLittleShopOfHorrors1960_765', 'TheLittleShopOfHorrors1960.mp4', 'La pequeña tienda de los horrores', 'The Little Shop of Horrors', 1960, 4288, '+12', ['Comedia', 'Terror'], 'Roger Corman', 'Una planta con mucha, mucha hambre.', 'El torpe empleado de una floristería cría una planta extraña que se alimenta de sangre humana y pide cada vez más. Comedia negra de culto, con un joven Jack Nicholson.'],
    ['Detour', 'Detour.mp4', 'Detour', 'Detour', 1945, 4058, '+12', ['Cine negro', 'Suspenso'], 'Edgar G. Ulmer', 'Un viaje a dedo que termina muy mal.', 'Un pianista cruza Estados Unidos haciendo autostop para reunirse con su novia, pero una muerte inesperada lo arrastra a una pesadilla. Joya del cine negro de bajo presupuesto.'],
    ['TheStranger_0', 'The_Stranger.mp4', 'El extraño', 'The Stranger', 1946, 5472, '+12', ['Cine negro', 'Suspenso'], 'Orson Welles', 'Un criminal de guerra escondido en un pueblo tranquilo.', 'Un investigador sigue la pista de un criminal nazi que vive con otro nombre en un pequeño pueblo de Connecticut, a punto de casarse con la hija de un juez. Dirige y protagoniza Orson Welles.'],
    ['ScarletStreet', 'Scarlet_Street.mp4', 'Perversidad', 'Scarlet Street', 1945, 6086, '+15', ['Cine negro', 'Drama'], 'Fritz Lang', 'Un hombre tímido, una mujer peligrosa.', 'Un cajero que pinta en sus ratos libres se enamora de una joven que, junto a su novio, planea quedarse con todo su dinero y con sus cuadros. Cine negro de Fritz Lang.'],
    ['suddenly', 'suddenly.mp4', 'Suddenly', 'Suddenly', 1954, 4533, '+12', ['Suspenso', 'Cine negro'], 'Lewis Allen', 'Frank Sinatra como un asesino a sueldo.', 'Tres hombres toman una casa con vista a la estación de un pequeño pueblo, donde está por pasar el presidente de Estados Unidos. Thriller tenso con Frank Sinatra.'],
    ['Sita_Sings_the_Blues', 'Sita_Sings_the_Blues.mp4', 'Sita canta el blues', 'Sita Sings the Blues', 2008, 4891, '+12', ['Animación', 'Musical', 'Comedia'], 'Nina Paley', 'El Ramayana, con canciones de jazz de los años 20.', 'La epopeya india de Sita y Rama se cruza con la historia de una animadora a la que su esposo deja por correo. Animación libre, con canciones de Annette Hanshaw.']
  ].map(function (a) { return { id: 'ia-' + a[0].replace(/[^A-Za-z0-9]/g, '').toLowerCase().slice(0, 24), ia: a[0], file: a[1], title: a[2], orig: a[3], year: a[4], dur: a[5], age: a[6], g: a[7], dir: a[8], tag: a[9], ov: a[10], col: 'ia', subs: [] }; });
  FILMS = FILMS.concat(BS, IA);
  function iaUrl(f) { return 'https://archive.org/download/' + encodeURIComponent(f.ia) + '/' + f.file.split('/').map(encodeURIComponent).join('/'); }
  function filmsOf(col) { return FILMS.filter(function (f) { return f.col === col && (!isKid() || kidFilm(f)); }); }
  function playable() { // incluye los clásicos del Archive que ya se vieron o se cargaron en esta sesión
    var out = FILMS.slice(), seenIx = {};
    for (var k in S.ixf || {}) { var f = filmById(k); if (f) { out.push(f); seenIx[k] = 1; } }
    return out;
  }

  /* ================= Cine clásico del Internet Archive (miles de películas de dominio público) ================= */
  // Solo la colección «Feature Films» con licencia de dominio público o Creative Commons, y sin contenido para adultos.
  var IAQ = 'collection:feature_films AND mediatype:movies AND licenseurl:(*publicdomain* OR *creativecommons*) AND year:[1925 TO 2030] AND downloads:[15000 TO 1000000000]' +
    ' AND -subject:(sex OR sexploitation OR exploitation OR nudist OR nudie OR erotic OR erotica OR adult OR burlesque OR stripping OR stripper OR nudity OR porn OR "sex hygiene" OR fetish OR "concentration camp" OR "concentration camps" OR atrocities OR holocaust)' +
    ' AND -title:(sex OR nudist OR nude OR nudie OR strip OR erotic OR porno OR porn OR "child bride")';
  var IA_BLOCK = /porn|sex|nud(e|i|ist)|erot|strip|burlesque|child bride|exploit|concentration camp|holocaust|atrocit|birth of a nation|fetish|bondage|episodes|festival|collection|compilation|public domain movies|trailers?\b|\.avi$/i;
  var IAG = [ // [clave, nombre, consulta de temas]
    ['', 'Todas'], ['comedy', 'Comedia', 'comedy'], ['drama', 'Drama', 'drama'], ['horror', 'Terror', '(horror OR monster OR vampire)'],
    ['noir', 'Cine negro', '(noir OR "film-noir" OR "film noir" OR crime OR gangster)'], ['western', 'Western', 'western'],
    ['scifi', 'Ciencia ficción', '("science fiction" OR sci-fi OR scifi OR space)'], ['adventure', 'Aventura', '(adventure OR action OR swashbuckler)'],
    ['mystery', 'Misterio', '(mystery OR thriller OR suspense OR detective OR "sherlock holmes")'], ['romance', 'Romance', 'romance'],
    ['animation', 'Animación', '(animation OR animated OR cartoon)'], ['silent', 'Cine mudo', 'silent'], ['musical', 'Musical', '(musical OR dance)'], ['war', 'Bélica', '(war OR "world war")']
  ];
  var IXF = {}; // películas del Archive que esta sesión ya conoce
  var CURATED_IA = {}; FILMS.forEach(function (f) { if (f.ia) CURATED_IA[f.ia.toLowerCase()] = 1; });
  function ixGenres(subj) {
    var t = fold([].concat(subj || []).join(' ')), out = [];
    IAG.forEach(function (g) { if (g[2] && new RegExp('\\b(' + g[2].replace(/[()"]/g, '').replace(/ OR /g, '|') + ')\\b').test(t) && out.length < 3) out.push(g[1]); });
    return out.length ? out : ['Clásico'];
  }
  function ixTitle(t) { return String(t || '').replace(/\s*[\(\[]\s*(19|20)\d\d\s*[\)\]]\s*$/, '').replace(/\s+-\s+[^-]*\((19|20)\d\d\)$/, '').replace(/^(.*), (The|A)$/, '$2 $1').trim(); }
  function ixFilm(doc) {
    var id = 'ix-' + doc.identifier;
    var f = IXF[id] || (IXF[id] = { id: id, ia: doc.identifier, col: 'ix', subs: [], age: '', dir: '', tag: '', ov: '', dur: 0 });
    if (doc.title) { f.title = ixTitle(doc.title); f.orig = f.title; }
    if (doc.year) f.year = +String(doc.year).slice(0, 4);
    if (doc.subject && !f.g) f.g = ixGenres(doc.subject);
    f.g = f.g || ['Clásico'];
    return f;
  }
  function iaSearch(o) { // o = { q, g, page, rows } → lista de películas
    var q = IAQ, g = null;
    IAG.forEach(function (x) { if (x[0] && x[0] === o.g) g = x; });
    if (g) q += ' AND subject:' + g[2];
    if (o.q) { var t = o.q.replace(/["():\[\]{}\\^~*?!+\-&|\/]/g, ' ').trim(); if (t) q += ' AND (title:(' + t + ') OR subject:(' + t + ') OR creator:(' + t + '))'; }
    var url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + ['identifier', 'title', 'year', 'subject'].map(function (k) { return '&fl[]=' + k; }).join('') +
      '&sort[]=' + encodeURIComponent(o.sort || 'downloads desc') + '&rows=' + (o.rows || 48) + '&page=' + (o.page || 1) + '&output=json';
    return getJSON(url).then(function (d) {
      var seenT = {};
      return ((d.response || {}).docs || []).filter(function (x) {
        if (!x.title || !x.year || CURATED_IA[String(x.identifier).toLowerCase()]) return false;
        if (IA_BLOCK.test(x.title + ' ' + x.identifier) || IA_BLOCK.test([].concat(x.subject || []).join(' '))) return false;
        var k = fold(ixTitle(x.title)).replace(/^(the|a|an) /, '').replace(/[^a-z0-9]/g, '');
        if (seenT[k]) return false; seenT[k] = 1; return true;
      }).map(ixFilm);
    });
  }
  function ixLoad(f) { // trae el archivo de video y la sinopsis la primera vez que se abre
    if (f.file && f.ov) return Promise.resolve(f);
    return getJSON('https://archive.org/metadata/' + encodeURIComponent(f.ia)).then(function (d) {
      var m = d.metadata || {}, best = null, rank = function (x) {
        var n = x.name.toLowerCase(), h = +x.height || 0;
        if (!/\.(mp4|m4v)$/.test(n)) return -1;
        return (/h\.264|mpeg4/i.test(x.format || '') ? 2000 : 1000) + (h && h <= 720 ? h : h ? 100 : 300) - (/512kb/.test(n) ? 50 : 0);
      };
      (d.files || []).forEach(function (x) { var r = rank(x); if (r >= 0 && (!best || r > best.r)) best = { r: r, x: x }; });
      if (!f.title) { f.title = f.orig = ixTitle([].concat(m.title)[0] || f.ia); }
      if (!f.year && m.year) f.year = +String(m.year).slice(0, 4);
      if (!f.g || f.g[0] === 'Clásico') f.g = ixGenres(m.subject);
      f.dir = [].concat(m.creator || m.director || [])[0] || '';
      f.ov = strip([].concat(m.description || '')[0]).slice(0, 700);
      if (best) { f.file = best.x.name; f.dur = Math.round(+best.x.length || 0) || f.dur; }
      if (!f.dur && m.runtime) { var p = String(m.runtime).match(/\d+/g) || []; f.dur = p.length >= 2 && /:/.test(m.runtime) ? (p.length === 3 ? +p[0] * 3600 + +p[1] * 60 + +p[2] : +p[0] * 60 + +p[1]) : +p[0] * 60 || 0; }
      if (!f.file) { var e = new Error('noplay'); throw e; }
      return f;
    });
  }
  function keepIx(f) { // se recuerda en el perfil (y se sincroniza) para «Seguir viendo» y Mi lista
    S.ixf = S.ixf || {};
    if (!S.ixf[f.id]) S.ixf[f.id] = { ia: f.ia, file: f.file, title: f.title, year: f.year, dur: f.dur, g: f.g, dir: f.dir };
  }
  function ytImg(id, q) { return 'https://i.ytimg.com/vi/' + id + '/' + q + '.jpg'; }

  function filmById(id) {
    for (var i = 0; i < FILMS.length; i++) if (FILMS[i].id === id) return FILMS[i];
    if (String(id).indexOf('ix-') !== 0) return null;
    if (IXF[id]) return IXF[id];
    var k = (S.ixf || {})[id], f = ixFilm({ identifier: id.slice(3) });
    if (k) { f.file = k.file; f.title = f.orig = k.title; f.year = k.year; f.dur = k.dur; f.g = k.g || f.g; f.dir = k.dir || ''; }
    return f;
  }
  function filmItem(f) {
    var it = { s: 'kin', id: f.id, t: 'movie', title: f.title, y: String(f.year), ov: f.ov, plat: 'Kinora', col: f.col };
    if (f.col === 'bs') { it.poster = ytImg(f.yt, 'hqdefault'); it.back = ytImg(f.yt, 'maxresdefault'); it.fb = ytImg(f.yt, 'hqdefault'); }
    else if (f.col === 'ia' || f.col === 'ix') { it.poster = it.back = 'https://archive.org/services/img/' + encodeURIComponent(f.ia); }
    else { it.poster = 'media/' + f.id + '/poster.jpg'; it.back = 'media/' + f.id + '/back.jpg'; }
    return it;
  }
  function bgUrl(it) { return "url('" + esc(it.back || it.poster) + "')" + (it.fb ? ", url('" + esc(it.fb) + "')" : ''); }
  var COLNAME = { kin: 'Kinora', bs: 'Blender Studio', ia: 'Clásico', ix: 'Clásico' };
  function fmtMin(sec) { var m = Math.round(sec / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }

  var COLORS = ['#ff5a5f', '#3a86ff', '#2ec4b6', '#f4a100', '#8338ec', '#fb5607', '#06b98a'];

  var I = { // iconos (trazo)
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    tv: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 2l4 4 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    share: '<path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    signal: '<path d="M5 12a7 7 0 0 1 14 0M8.5 12a3.5 3.5 0 0 1 7 0"/><circle cx="12" cy="16" r="1.5" fill="currentColor"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    belloff: '<path d="M6 16V11a6 6 0 0 1 9.5-4.9M18 11v5l2 2H8"/><path d="M10 20a2 2 0 0 0 4 0M3 3l18 18"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/><path d="M12 7V3M16 10l4-1.5M14.5 14.5L17 18M9.5 14.5L7 18M8 10L4 8.5"/>',
    vote: '<path d="M4 13h3l2-3v10H4zM9 10l3-6a2 2 0 0 1 3 1.7V9h4.5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 18.3 20H9"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>'; }

  var TABS = [['inicio', 'Inicio', 'home'], ['explorar', 'Explorar', 'compass'], ['en-vivo', 'En vivo', 'tv'], ['futbol', 'Fútbol', 'ball'], ['buscar', 'Buscar', 'search'], ['mi-lista', 'Mi lista', 'bookmark']];

  /* ================= Estado (en este dispositivo) ================= */
  var KEY = 'kinora.v1';
  var S = load();
  function load() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    d = d || {};
    if (!d.profiles || !d.profiles.length) d.profiles = [{ id: 'p1', name: 'Yo', color: COLORS[0] }];
    if (!d.cur) d.cur = d.profiles[0].id;
    d.region = d.region || 'CO';
    d.apps = d.apps || ['netflix', 'disney', 'hbomax', 'paramount', 'youtube', 'spotify', 'winsports'];
    d.lists = d.lists || {};
    d.recent = d.recent || {};
    d.searches = d.searches || [];
    d.m3u = d.m3u || [];
    d.key = d.key || '';
    d.dlinks = d.dlinks || {};
    d.dev = d.dev || ('d' + Math.random().toString(36).slice(2, 10)); // identifica este dispositivo (no se sincroniza)
    for (var um in d.usage || {}) { var uv = d.usage[um]; for (var uk in uv) { var inner = uv[uk]; for (var uk2 in inner) { if (typeof inner[uk2] === 'number') { var fix = {}; fix[uk] = inner; d.usage[um] = {}; d.usage[um][d.dev] = fix; } break; } break; } } // formato anterior
    if (d.chv !== 2) { d.lastCh = null; d.chv = 2; } // la lista de canales cambió de orden
    return d;
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function save() { stamp(); persist(); if (S.sync) schedulePush(); }

  /* ================= Nube: sincronización entre dispositivos (Supabase de la familia) ================= */
  // Cada parte lleva la hora de su último cambio (S.ts); al unir dos dispositivos gana el cambio más reciente.
  // El progreso de cada película se une por su propia hora (at); los perfiles borrados quedan en S.gone.
  var SYNC_PARTS = ['apps', 'region', 'key', 'm3u', 'dlinks'];
  function parts() {
    var o = {};
    SYNC_PARTS.forEach(function (k) { o[k] = JSON.stringify(S[k]); });
    S.profiles.forEach(function (p) { o['p:' + p.id] = JSON.stringify(p); });
    for (var pid in S.lists) o['l:' + pid] = JSON.stringify(S.lists[pid]);
    for (var fid in S.follow || {}) o['f:' + fid] = JSON.stringify(S.follow[fid]);
    for (var tid in S.teams || {}) o['t:' + tid] = JSON.stringify(S.teams[tid]);
    o.u = JSON.stringify(S.usage || {});
    return o;
  }
  var lastParts = parts();
  function stamp() {
    S.ts = S.ts || {}; S.gone = S.gone || {};
    var now = Date.now(), cur = parts(), k;
    for (k in cur) if (cur[k] !== lastParts[k]) S.ts[k] = now;
    for (k in lastParts) if (!(k in cur) && k.indexOf('p:') === 0) S.gone[k.slice(2)] = now;
    lastParts = cur;
    if (S.sync) S.sync.dirty = 1;
  }
  function payload() { return { v: 1, usage: S.usage || {}, profiles: S.profiles, lists: S.lists, prog: S.prog || {}, apps: S.apps, region: S.region, key: S.key, m3u: S.m3u, ixf: S.ixf || {}, follow: S.follow || {}, teams: S.teams || {}, dlinks: S.dlinks || {}, ts: S.ts || {}, gone: S.gone || {} }; }
  function mergeRemote(R) { // devuelve { changed: cambió algo aquí, ahead: este dispositivo tiene algo que la nube no }
    var res = { changed: false, ahead: false };
    if (!R || !R.v) { res.ahead = true; return res; }
    var ts = S.ts = S.ts || {}, rts = R.ts || {}, gone = S.gone = S.gone || {}, k, before = JSON.stringify(payload());
    function newer(key) { return (rts[key] || 0) > (ts[key] || 0); }
    function older(key) { return (ts[key] || 0) > (rts[key] || 0); }
    if (S.joinFresh) { // recién unido con una invitación: lo de la familia reemplaza lo que había en este dispositivo
      delete S.joinFresh;
      SYNC_PARTS.forEach(function (key) { if (R[key] !== undefined) S[key] = R[key]; });
      if ((R.profiles || []).length) { S.profiles = R.profiles; if (!R.profiles.some(function (p) { return p.id === S.cur; })) S.cur = R.profiles[0].id; }
      ['lists', 'follow', 'teams', 'prog', 'ixf'].forEach(function (key) { if (R[key]) S[key] = R[key]; });
      S.ts = JSON.parse(JSON.stringify(rts)); S.gone = R.gone || {}; lastParts = parts();
      res.changed = true; return res;
    }
    var empty = function (v) { return v == null || v === '' || (typeof v === 'object' && !Object.keys(v).length); };
    SYNC_PARTS.forEach(function (key) {
      if (newer(key) && R[key] !== undefined) { S[key] = R[key]; ts[key] = rts[key]; }
      else if (older(key)) res.ahead = true;
      else if (empty(S[key]) && !empty(R[key])) S[key] = R[key]; // sin fecha en ninguno de los dos: llena lo vacío
    });
    for (k in R.gone || {}) if (R.gone[k] > (gone[k] || 0)) gone[k] = R.gone[k];
    for (k in gone) if (!(R.gone || {})[k]) res.ahead = true;
    var mine = {}, order = [];
    S.profiles.forEach(function (p) { mine[p.id] = p; order.push(p.id); });
    (R.profiles || []).forEach(function (p) {
      var key = 'p:' + p.id;
      if (!mine[p.id]) { mine[p.id] = p; order.push(p.id); ts[key] = rts[key] || 0; }
      else if (newer(key)) { mine[p.id] = p; ts[key] = rts[key]; }
      else if (older(key)) res.ahead = true;
    });
    order.forEach(function (id) { if (!(R.profiles || []).some(function (p) { return p.id === id; })) res.ahead = true; });
    var profs = order.filter(function (id) { return !(gone[id] > (ts['p:' + id] || 0)); }).map(function (id) { return mine[id]; });
    if (profs.length) S.profiles = profs;
    for (k in R.lists || {}) { if (!S.lists[k] || newer('l:' + k)) { S.lists[k] = R.lists[k]; ts['l:' + k] = rts['l:' + k] || 0; } else if (older('l:' + k)) res.ahead = true; }
    for (k in S.lists) if (!(R.lists || {})[k]) res.ahead = true;
    S.follow = S.follow || {};
    for (k in R.follow || {}) { if (!S.follow[k] || newer('f:' + k)) { S.follow[k] = R.follow[k]; ts['f:' + k] = rts['f:' + k] || 0; } else if (older('f:' + k)) res.ahead = true; }
    for (k in S.follow) if (!(R.follow || {})[k]) res.ahead = true;
    S.teams = S.teams || {};
    for (k in R.teams || {}) { if (!S.teams[k] || newer('t:' + k)) { S.teams[k] = R.teams[k]; ts['t:' + k] = rts['t:' + k] || 0; } else if (older('t:' + k)) res.ahead = true; }
    for (k in S.teams) if (!(R.teams || {})[k]) res.ahead = true;
    S.prog = S.prog || {};
    var rp = R.prog || {};
    for (k in rp) { var lp = S.prog[k] = S.prog[k] || {}; for (var f in rp[k]) if (!lp[f] || rp[k][f].at > lp[f].at) lp[f] = rp[k][f]; }
    for (k in S.prog) for (var g in S.prog[k]) if (!rp[k] || !rp[k][g] || rp[k][g].at < S.prog[k][g].at) res.ahead = true;
    S.usage = S.usage || {}; // cada dispositivo cuenta lo suyo: se toma el mayor por contador
    var ru = R.usage || {};
    for (var ym in ru) for (var dv in ru[ym]) for (var pp in ru[ym][dv]) for (var ap in ru[ym][dv][pp]) {
      var L1 = S.usage[ym] = S.usage[ym] || {}, L2 = L1[dv] = L1[dv] || {}, L3 = L2[pp] = L2[pp] || {};
      if ((ru[ym][dv][pp][ap] || 0) > (L3[ap] || 0)) L3[ap] = ru[ym][dv][pp][ap];
    }
    for (var ym2 in S.usage) for (var dv2 in S.usage[ym2]) for (var pp2 in S.usage[ym2][dv2]) for (var ap2 in S.usage[ym2][dv2][pp2])
      if ((S.usage[ym2][dv2][pp2][ap2] || 0) > (((((ru[ym2] || {})[dv2] || {})[pp2] || {})[ap2]) || 0)) res.ahead = true;
    S.ixf = S.ixf || {};
    for (k in R.ixf || {}) if (!S.ixf[k]) S.ixf[k] = R.ixf[k];
    for (k in S.ixf) if (!(R.ixf || {})[k]) res.ahead = true;
    var alive = {}; S.profiles.forEach(function (p) { alive[p.id] = 1; });
    for (k in S.lists) if (!alive[k]) delete S.lists[k];
    for (k in S.teams || {}) if (!alive[k]) delete S.teams[k];
    for (k in S.follow) if (!alive[k]) delete S.follow[k];
    if (!alive[S.cur]) S.cur = S.profiles[0].id;
    lastParts = parts();
    res.changed = JSON.stringify(payload()) !== before;
    if (res.changed) { cache = {}; providers = null; extraCh = null; }
    persist();
    return res;
  }
  var syncBusy = null, syncAgain = false, pushT = 0;
  function schedulePush() {
    clearTimeout(pushT);
    pushT = setTimeout(function () { syncNow(); }, window.KinoraPlayerOpen ? 30000 : 2500);
  }
  function syncNow() {
    var C = window.KinoraCloud;
    if (!S.sync || !C) return Promise.resolve();
    if (syncBusy) { syncAgain = true; return syncBusy; }
    var cfg = S.sync;
    syncBusy = C.get(cfg).then(function (R) {
      var r = mergeRemote(R);
      var push = r.ahead || cfg.dirty;
      cfg.dirty = 0;
      return (push ? C.put(cfg, payload()) : Promise.resolve()).then(function () { return r.changed; });
    }).then(function (changed) {
      cfg.ok = Date.now(); cfg.err = ''; persist();
      if (changed) refreshAfterSync();
    }, function (e) { cfg.err = e && e.message || 'error'; persist(); })
      .then(function () { syncBusy = null; if (syncAgain) { syncAgain = false; syncNow(); } });
    return syncBusy;
  }
  function refreshAfterSync() {
    var a = document.activeElement;
    if (window.KinoraPlayerOpen || !$layer.hidden || (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) return;
    if (['inicio', 'mi-lista', 'perfil', 'explorar'].indexOf(current()) >= 0) route();
  }
  function inviteLink() { return location.origin + location.pathname + '#unir=' + window.KinoraCloud.pack({ u: S.sync.u, k: S.sync.k, f: S.sync.f }); }
  function cloudCfg() { return S.sync || S.cloud || null; } // S.cloud: solo para «Ver juntos» (sin sincronizar)
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'hace un momento' : m < 60 ? 'hace ' + m + ' min' : 'hace ' + Math.round(m / 60) + ' h'; }
  function prof() { for (var i = 0; i < S.profiles.length; i++) if (S.profiles[i].id === S.cur) return S.profiles[i]; return S.profiles[0]; }
  function myList() { return S.lists[S.cur] || (S.lists[S.cur] = []); }
  function myProg() { S.prog = S.prog || {}; return S.prog[S.cur] || (S.prog[S.cur] = {}); }
  function progOf(id) { var p = myProg()[id]; return p && p.d ? p : null; }
  function myRecent() { return S.recent[S.cur] || (S.recent[S.cur] = []); }
  function lang() { return 'es-' + (S.region === 'US' ? 'MX' : S.region); }
  function owns(appId) { return S.apps.indexOf(appId) >= 0; }

  /* ================= Utilidades ================= */
  var $view = document.getElementById('view');
  var $layer = document.getElementById('layer');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function strip(h) { var d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<[^>]*>/g, ' '); return d.textContent.replace(/\s+/g, ' ').trim(); }
  function year(d) { return d ? String(d).slice(0, 4) : ''; }
  function ymd(off) { var d = new Date(); d.setDate(d.getDate() + (off || 0)); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmtDay(s) {
    var p = String(s).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    var diff = Math.round((d - new Date(new Date().toDateString())) / 864e5);
    if (diff === 0) return 'hoy'; if (diff === 1) return 'mañana';
    return d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function initials(n) { return String(n || '?').trim().charAt(0).toUpperCase(); }
  function toast(msg) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2400);
  }
  function appFor(name) { if (!name) return null; for (var i = 0; i < APPS.length; i++) if (APPS[i].m && APPS[i].m.test(name)) return APPS[i]; return null; }
  function appById(id) { for (var i = 0; i < APPS.length; i++) if (APPS[i].id === id) return APPS[i]; return null; }
  function platBadge(a, label) { return '<span class="plat"><i style="background:' + a.c + '">' + esc(a.k) + '</i>' + (label ? esc(label) : '') + '</span>'; }
  function openUrl(a, title) { return a.s ? a.s + encodeURIComponent(title) : a.u; }
  function jw(title) { return 'https://www.justwatch.com/' + S.region.toLowerCase() + '/buscar?q=' + encodeURIComponent(title); }

  var cache = {};
  function getJSON(url, opts, tries) {
    if (cache[url]) return cache[url];
    tries = tries == null ? 2 : tries;
    cache[url] = fetch(url, opts).then(function (r) {
      if (r.status === 429 && tries > 0) { delete cache[url]; return new Promise(function (ok) { setTimeout(ok, 1800); }).then(function () { return getJSON(url, opts, tries - 1); }); }
      if (!r.ok) { delete cache[url]; var e = new Error(r.status === 401 ? 'badkey' : 'http' + r.status); e.status = r.status; throw e; }
      return r.json();
    }, function (e) { delete cache[url]; throw e; });
    return cache[url];
  }
  function tvm(path) { return getJSON(TVM + path); }
  /* ---------- Perfil infantil: solo contenido para niños ---------- */
  function isKid() { var p = prof(); return !!(p && p.kids); }
  var KID_OK = [16, 10751, 10762], KID_NO = [27, 53, 80, 10752, 10768, 9648, 99, 10763, 10764, 10766, 10767];
  function kidTmdb(x) { var g = x.genre_ids || (x.genres || []).map(function (y) { return y.id; }); return !x.adult && g.some(function (i) { return KID_OK.indexOf(i) >= 0; }) && !g.some(function (i) { return KID_NO.indexOf(i) >= 0; }); }
  function kidTvm(it) { var g = it.g || []; return (g.indexOf('Children') >= 0 || g.indexOf('Family') >= 0 || it.ty === 'Animation') && !g.some(function (x) { return /Horror|Crime|Thriller|Adult|War/.test(x); }); }
  function kidKeep(list) { return isKid() ? list.filter(function (it) { return it.s === 'tvm' ? kidTvm(it) : it.s === 'tmdb' ? it.kid !== false : true; }) : list; }
  function kidFilm(f) { return f.age === 'TP' || f.age === '+7'; }
  function tmdb(path, params) {
    params = params || {};
    if (isKid()) {
      if (/^\/discover\/movie/.test(path)) { params.certification_country = 'US'; params['certification.lte'] = 'PG'; params.with_genres = params.with_genres || '16|10751'; }
      if (/^\/discover\/tv/.test(path)) params.with_genres = params.with_genres ? params.with_genres : '10762|16|10751';
      return tmdbRaw(path, params).then(function (d) { if (d && d.results) d = Object.assign({}, d, { results: d.results.filter(function (x) { return x.media_type === 'person' || kidTmdb(x); }) }); return d; });
    }
    return tmdbRaw(path, params);
  }
  function tmdbRaw(path, params) {
    var q = [], bearer = S.key.length > 60;
    if (params.language === undefined) params.language = lang();
    if (!bearer) params.api_key = S.key;
    for (var k in params) if (params[k] !== undefined && params[k] !== '') q.push(k + '=' + encodeURIComponent(params[k]));
    return getJSON(TMDB + path + '?' + q.join('&'), bearer ? { headers: { Authorization: 'Bearer ' + S.key, accept: 'application/json' } } : undefined);
  }

  /* ================= Modelo común ================= */
  // it = { s:'tvm'|'tmdb', id, t:'tv'|'movie', title, poster, back, y, ov, r, plat }
  function fromTvm(x) {
    var ch = x.webChannel || x.network || {};
    return { s: 'tvm', id: x.id, t: 'tv', title: x.name, poster: x.image ? (x.image.medium || x.image.original) : '', back: '', y: year(x.premiered), ov: strip(x.summary), r: x.rating && x.rating.average, plat: ch.name || '', w: x.weight || 0, g: x.genres || [], ty: x.type || '' };
  }
  function fromTmdb(x, t, plat) {
    var type = x.media_type || t || (x.first_air_date !== undefined ? 'tv' : 'movie');
    return { s: 'tmdb', id: x.id, t: type, title: x.title || x.name || '', poster: x.poster_path ? IMG + 'w342' + x.poster_path : '', back: x.backdrop_path ? IMG + 'w1280' + x.backdrop_path : '', y: year(x.release_date || x.first_air_date), ov: x.overview || '', r: x.vote_average, plat: plat || '', pop: x.popularity || 0 };
  }
  function fixOld(it) { // listas guardadas por la versión anterior
    if (!it.s) { it.s = 'tmdb'; if (it.poster && it.poster.charAt(0) === '/') it.poster = IMG + 'w342' + it.poster; if (it.back && it.back.charAt(0) === '/') it.back = IMG + 'w1280' + it.back; }
    return it;
  }
  function slim(it) { var o = { s: it.s, id: it.id, t: it.t, title: it.title, poster: it.poster, y: it.y, plat: it.plat }; if (it.g && it.g.length) o.g = it.g.slice(0, 4); return o; }

  function card(it, opt) {
    it = fixOld(it); opt = opt || {};
    var a = appFor(it.plat);
    if (it.s === 'kin') {
      var pg = progOf(it.id), pct = pg && pg.t / pg.d < 0.95 ? Math.round(pg.t / pg.d * 100) : 0;
      var src = opt.wide ? it.back : it.poster, fb = opt.wide && it.fb ? ' data-fb="' + esc(it.fb) + '" onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.removeAttribute(\'data-fb\')}"' : '';
      var sub2 = opt.sub || (pct ? 'Quedan ' + fmtMin(pg.d - pg.t) : 'Película' + (it.y && it.y !== 'undefined' ? ' · ' + it.y : ''));
      return '<button class="card' + (opt.wide ? ' wide' : '') + '" data-s="kin" data-id="' + esc(it.id) + '" data-t="movie" data-amb="' + esc(it.back || it.poster) + '" aria-label="' + esc(it.title + ', ' + sub2) + '"><div class="ph' + ((it.col === 'ia' || it.col === 'ix') && !opt.wide ? ' ia' : '') + '"><img loading="lazy" alt="" src="' + esc(src) + '"' + fb + '>' +
        '<span class="play">' + ic('play') + '</span>' + (pct ? '<span class="bar"><i style="width:' + pct + '%"></i></span>' : '') + (opt.badge ? '<span class="new">' + esc(opt.badge) + '</span>' : '') +
        '</div><b>' + esc(it.title) + '</b><small>' + esc(sub2) + '</small></button>';
    }
    var ph = it.poster ? '<img loading="lazy" alt="" src="' + esc(it.poster) + '">' : '<span class="nt">' + esc(it.title) + '</span>';
    var sub = opt.sub || (it.fresh ? (a ? a.n : it.plat || 'Serie') + (it.today ? ' · Nuevo hoy' : ' · Capítulo nuevo') : (it.t === 'tv' ? 'Serie' : 'Película') + (it.y ? ' · ' + it.y : ''));
    var bk = it.back && !opt.noback ? ' has-bk" style="--bk:url(\'' + esc(it.back) + '\')' : '';
    return '<button class="card' + bk + '" data-s="' + it.s + '" data-id="' + esc(it.id) + '" data-t="' + it.t + '" data-amb="' + esc(it.poster || it.back) + '" aria-label="' + esc(it.title + ', ' + sub) + '"><div class="ph">' + ph + (bk ? '<span class="bkx"><b>' + esc(it.title) + '</b><small>' + esc(sub) + '</small></span>' : '') +
      (opt.badge ? '<span class="new">' + esc(opt.badge) + '</span>' : '') + (a && !opt.noplat ? platBadge(a) : '') +
      '</div><b>' + esc(it.title) + '</b><small>' + esc(sub) + '</small></button>';
  }
  function row(title, items, o) {
    o = o || {};
    if (!items || !items.length) return '';
    return '<section class="row"><div class="rh"><h2>' + (o.icon || '') + esc(title) + '</h2>' + (o.more ? '<a href="' + o.more + '">Ver todo</a>' : (o.note ? '<small>' + esc(o.note) + '</small>' : '')) + '</div><div class="track">' +
      items.map(function (it, i) { return card(it, o.opts ? o.opts(it, i) : o.card); }).join('') + '</div></section>';
  }
  function appTile(a) {
    return '<a class="tile" href="' + esc(a.u) + '" target="_blank" rel="noopener" style="background:' + a.c + '">' + (a.free ? '<small>Gratis</small>' : a.sport ? '<small>Deportes</small>' : a.music ? '<small>Música</small>' : '') + '<span>' + esc(a.n) + '</span></a>';
  }
  function skeleton(hero) {
    var r = '<div class="skt sk"></div><div class="skrow">' + new Array(9).join('<div class="sk"></div>') + '</div>';
    return (hero ? '<div class="sk skhero"></div>' : '<div class="head"><div class="sk" style="height:40px;width:220px"></div></div>') + r + r;
  }
  function empty(icon, title, text, btn) {
    return '<div class="empty">' + ic(icon) + '<h3>' + esc(title) + '</h3><p>' + text + '</p>' + (btn || '') + '</div>';
  }
  function errBox(e) {
    if (e && e.message === 'badkey') return empty('key', 'La clave de TMDB no funciona', 'Revisa que la copiaste completa.', '<a class="btn acc" href="#perfil">Revisar clave</a>');
    return empty('signal', 'No pudimos cargar esto', 'Revisa tu conexión a internet e inténtalo otra vez.', '<button class="btn acc" data-act="reload">Reintentar</button>');
  }
  function unlockBanner() {
    return '<div class="banner"><div><h3>Desbloquea películas y «dónde ver» en español</h3><p>Con una clave gratuita de TMDB verás películas, sinopsis en español y en qué app está cada título en tu país.</p></div><a class="btn acc" href="#perfil">Activar gratis</a></div>';
  }

  /* ================= Catálogo de series sin clave (TVmaze) ================= */
  // Estrenos de episodios en plataformas de streaming de los últimos días: sirve para "lo nuevo en Netflix", etc.
  var fresh = null;
  function freshShows() {
    if (fresh) return fresh;
    var days = [0, -1, -2, -3];
    fresh = Promise.all(days.map(function (d) {
      return tvm('/schedule/web?date=' + ymd(d)).catch(function () { return []; });
    })).then(function (lists) {
      var map = {};
      lists.forEach(function (eps, di) {
        eps.forEach(function (ep) {
          var sh = ep._embedded && ep._embedded.show;
          if (!sh || !sh.image || /^(Sports|Talk Show|News|Variety|Award Show|Game Show)$/.test(sh.type)) return;
          var it = map[sh.id];
          if (!it) { it = map[sh.id] = fromTvm(sh); it.eps = 0; it.today = false; it.fresh = true; it.genres = sh.genres || []; it.lang = sh.language; }
          it.eps++;
          if (di === 0) it.today = true;
        });
      });
      var all = []; for (var k in map) all.push(map[k]);
      all.sort(function (a, b) { return b.w - a.w || b.eps - a.eps; });
      if (!all.length) { fresh = null; throw new Error('empty'); }
      return all;
    }, function (e) { fresh = null; throw e; });
    return fresh;
  }
  function backdrop(it) {
    if (it.s !== 'tvm') return Promise.resolve(it.back);
    return tvm('/shows/' + it.id + '/images').then(function (imgs) {
      var bg = imgs.filter(function (x) { return x.type === 'background'; })[0] || imgs.filter(function (x) { return x.type === 'banner'; })[0];
      return bg ? (bg.resolutions.original || bg.resolutions.medium).url : '';
    }).catch(function () { return ''; });
  }

  /* ================= Proveedores TMDB ================= */
  var providers = null;
  function loadProviders() {
    if (!S.key) return Promise.resolve([]);
    if (providers) return Promise.resolve(providers);
    return tmdb('/watch/providers/movie', { watch_region: S.region }).then(function (d) {
      providers = (d.results || []).sort(function (a, b) {
        var pa = a.display_priorities && a.display_priorities[S.region], pb = b.display_priorities && b.display_priorities[S.region];
        return (pa == null ? a.display_priority : pa) - (pb == null ? b.display_priority : pb);
      });
      return providers;
    });
  }
  // apps gratuitas con catálogo en TMDB (Pluto TV, ViX, Tubi…), aunque el usuario no las haya marcado
  function freeProviders() {
    var out = [], seen = {};
    (providers || []).forEach(function (p) {
      var a = appFor(p.provider_name);
      if (a && a.free && a.id !== 'youtube' && !seen[a.id]) { seen[a.id] = 1; out.push({ p: p, a: a }); }
    });
    return out.slice(0, 3);
  }
  // proveedores TMDB que corresponden a las apps que el usuario tiene
  function myProviders() {
    var out = [], seen = {};
    (providers || []).forEach(function (p) {
      var a = appFor(p.provider_name);
      if (a && owns(a.id) && !seen[a.id] && !/ads|channel|kids|basic|standard/i.test(p.provider_name)) { seen[a.id] = 1; out.push({ p: p, a: a }); }
    });
    return out;
  }

  /* ================= Router ================= */
  var token = 0;
  var ALIAS = { peliculas: 'explorar', series: 'explorar', gratis: 'explorar', clasicos: 'explorar', ajustes: 'perfil' };
  function current() { var h = (location.hash || '#inicio').slice(1) || 'inicio'; return ALIAS[h] || h; }
  function tabs() { return isKid() ? TABS.filter(function (t) { return t[0] !== 'en-vivo' && t[0] !== 'futbol'; }) : TABS; }
  function drawNav() {
    var h = current();
    document.documentElement.classList.toggle('kid', isKid());
    var html = tabs().map(function (t) { return '<a href="#' + t[0] + '"' + (h === t[0] ? ' class="on" aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span></a>'; }).join('');
    document.getElementById('nav').innerHTML = html;
    document.getElementById('tabs').innerHTML = tabs().filter(function (t) { return t[0] !== 'buscar'; }).map(function (t) { return '<a href="#' + t[0] + '"' + (h === t[0] ? ' class="on" aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span></a>'; }).join('');
    var sb = document.getElementById('srchbtn'); if (sb) sb.innerHTML = ic('search');
    if (miniOk() && !document.getElementById('minibtn')) {
      var mb = document.createElement('button'); mb.id = 'minibtn'; mb.className = 'minibtn'; mb.setAttribute('data-act', 'mini'); mb.title = 'Kinora Mini: ventana flotante encima de todo';
      mb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor"/></svg><span>Kinora Mini</span>';
      var me = document.querySelector('#top .me'); if (me) me.parentNode.insertBefore(mb, me);
    }
    var av = document.getElementById('avatar'); av.textContent = initials(prof().name); av.style.background = prof().color;
  }
  function route() {
    if (!S.onb) { onboarding(); return; }
    if (isKid() && /^(en-vivo|futbol)$/.test(current())) { location.replace('#inicio'); return; }
    var h = current(), raw = (location.hash || '').slice(1);
    document.body.setAttribute('data-route', h);
    if (raw === 'clasicos') ex.t = 'ia'; else if (raw === 'peliculas') ex.t = 'movie'; else if (raw === 'series') ex.t = 'tv'; else if (raw === 'gratis') ex.free = true;
    drawNav();
    if (h !== 'en-vivo') stopLive();
    if (h !== 'futbol') clearTimeout(fut.timer);
    ambTok++; setAmb(AMB0);
    var v = VIEWS[h] || VIEWS.inicio, my = ++token;
    $view.innerHTML = v.skel === false ? '' : skeleton(h === 'inicio');
    window.scrollTo(0, 0);
    Promise.resolve().then(v).then(function (html) {
      if (my !== token) return;
      $view.innerHTML = html;
      if (v.after) v.after();
      startHero();
    }).catch(function (e) { if (my === token) $view.innerHTML = errBox(e); });
  }

  /* ================= Guía de TV (la publica GitHub Actions en la rama «epg») ================= */
  var EPG = null, epgP = null;
  function epgUrl() {
    var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname), repo = location.pathname.split('/')[1] || 'kinora';
    return m ? 'https://raw.githubusercontent.com/' + m[1] + '/' + repo + '/epg/epg.json' : 'epg.json';
  }
  function loadEpg() {
    if (!epgP || (EPG && Date.now() / 1000 - EPG.got > 1800)) epgP = fetch(epgUrl(), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { d.got = Date.now() / 1000; EPG = d; return d; }, function () { epgP = null; return EPG; });
    return epgP;
  }
  function hhmm(sec) { var d = new Date(sec * 1000); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function onAir(ep) { // { now, next, pct } del canal, según la hora de este dispositivo
    var l = EPG && ep && EPG.ch[ep]; if (!l) return null;
    var t = Date.now() / 1000;
    for (var i = 0; i < l.length; i++) if (l[i].s <= t && t < l[i].e) return { now: l[i], next: l[i + 1] || null, pct: Math.round((t - l[i].s) / (l[i].e - l[i].s) * 100) };
    return l[0] && l[0].s > t ? { now: null, next: l[0], pct: 0 } : null;
  }
  function nowLine(ep, fallback) { var a = onAir(ep); return a && a.now ? 'Ahora: ' + a.now.t : fallback; }
  function guideRow(c, i) { // fila de la guía: ahora, luego y barra de avance
    var a = onAir(c.ep);
    var body = a ? (a.now ? '<b>' + esc(a.now.t) + '</b><small>' + hhmm(a.now.s) + ' – ' + hhmm(a.now.e) + (a.now.d ? ' · ' + esc(a.now.d) : '') + '</small><span class="gbar"><i style="width:' + a.pct + '%"></i></span>' : '') +
      (a.next ? '<small class="gnext">Luego ' + hhmm(a.next.s) + ' · ' + esc(a.next.t) + '</small>' : '') : '<small>Programación no disponible</small>';
    var open = i != null ? 'button class="gch" data-act="play" data-i="' + i + '"' : 'div class="gch"';
    return '<' + open + '><span class="lg" style="background:' + esc(c.c) + '">' + esc(c.k) + '</span><span class="grow"><span class="gname">' + esc(c.n) + (i == null ? ' <em>Antena</em>' : '') + '</span>' + body + '</span></' + open.split(' ')[0] + '>';
  }

  var VIEWS = {};

  /* ---------- Inicio ---------- */
  VIEWS.inicio = function () {
    var shows = [], follows = [];
    var p = Promise.all([S.key ? homeTmdb() : homeTvm(), loadEpg(), freshShows().catch(function () { return []; }), followAll().catch(function () { return []; }), loadFut().catch(function () { return null; })])
      .then(function (r) { shows = r[2] || []; follows = homeFollows = r[3] || []; newToday(follows); futToday(); androidSync(); return r[0]; });
    return p.then(function (o) {
      var feat = filmItem(FILMS[0]); feat.ov = FILMS[0].tag + ' ' + FILMS[0].ov;
      var hero = o.hero || [];
      // con tráileres (TMDB), la portada arranca con lo más visto de hoy; la película de Kinora va segunda
      hero = S.key && hero.length ? [hero[0], feat].concat(hero.slice(1)) : [feat].concat(hero);
      var html = heroHTML(hero.slice(0, 6), tonightHTML(follows));
      var pairRow = tvLike() && !S.sync && window.KinoraCloud && S.pairHide !== true ? '<section class="row pairrow">' + pairHTML(true).replace('</div>', '') + '<button class="btn ghost sm" data-act="pairhide">Ahora no</button></div></section>' : '';
      var apps = APPS.filter(function (a) { return owns(a.id); });
      var cont = continueRow(), top10 = topRow(o.top || []), rest = o.rows || '', first = cont || top10;
      if (!first) { var cut = rest.indexOf('</section>'); if (cut > 0) { first = rest.slice(0, cut + 10); rest = rest.slice(cut + 10); } }
      html += first.replace('<section class="row', '<section class="row lift') + pairRow;
      if (!isKid()) html += todayRow(follows);
      html += '<section class="row"><button class="tonight" data-act="tonight">' + ic('spark') + '<span class="grow"><b>¿Qué vemos hoy?</b><small>Tres respuestas, tres opciones de tus apps. También para votar en familia.</small></span>' + ic('next') + '</button></section>';
      if (cont) html += top10;
      var mine = forYou(shows);
      if (mine.length >= 4) html += row(prof().name && prof().name !== 'Yo' ? 'Para ti, ' + prof().name : 'Para ti', mine);
      if (!S.key) html += '<section class="row"><a class="cta-card" href="#perfil"><b>Activa las películas de estreno</b><span>Netflix, Disney+, HBO Max, Prime y gratis en Pluto TV, ViX y Tubi: qué ver y dónde. Gratis, 2 minutos.</span></a></section>';
      html += rest;
      html += row('Películas Kinora', filmsOf('kin').map(filmItem));
      var l = myList();
      if (l.length) html += row('Mi lista', l.map(fixOld), { more: '#mi-lista' });
      html += becauseRow();
      if (apps.length) html += '<section class="row"><div class="rh"><h2>Mis apps</h2><a href="#perfil">Editar</a></div><div class="tiles">' + apps.map(appTile).join('') + '</div></section>';
      html += row('Cortos animados', filmsOf('bs').map(filmItem), { card: { wide: true } });
      return html;
    });
  };
  /* ---------- Tu agenda sin choques: lo de hoy y mañana de todas las apps, con aviso si se cruza ---------- */
  function agendaItems(follows) {
    var now = Date.now(), end = now + 36 * 36e5, out = [];
    if (fut.m) {
      var mine = fut.m.filter(function (m) { return (m.st === 'in' || m.st === 'pre') && m.at < end && m.at > now - 2 * 36e5 && mineIn(m); });
      var top = mine.length ? [] : futPick(fut.m).filter(function (m) { return m.st !== 'post' && m.at < end; }).slice(0, 1);
      mine.concat(top).forEach(function (m) { out.push({ k: 'match', at: m.at, dur: 115, t: m.h.n + ' vs ' + m.a.n, app: 'Disney+', live: true, id: m.id, mine: mine.indexOf(m) >= 0 }); });
    }
    (follows || []).forEach(function (o) {
      if (!o.ep) return; var w = +epWhen(o.ep), a = appFor(o.it.plat);
      if (w > now - 36e5 && w < end) out.push({ k: 'ep', at: w, dur: o.ep.runtime || 45, t: o.it.title + ' · ' + epCode(o.ep), app: a ? a.n : '', it: o.it });
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return out;
  }
  function clashes(items) { // pares que se cruzan; lo en vivo gana porque lo demás se puede ver después
    var c = [];
    for (var i = 0; i < items.length; i++) for (var j = i + 1; j < items.length; j++) {
      var a = items[i], b = items[j];
      if (b.at < a.at + a.dur * 6e4) c.push(a.live && !b.live ? [a, b] : b.live && !a.live ? [b, a] : [a, b]);
    }
    return c;
  }
  function tonightHTML(follows) {
    var items = agendaItems(follows).filter(function (x) { return x.at + x.dur * 6e4 > Date.now(); }).slice(0, 4);
    if (!items.length) return '';
    var cl = clashes(items)[0];
    var line = function (x) { return '<li><b>' + esc(dstr(new Date(x.at)) === dstr(new Date()) ? hm(x.at) : cap(fmtDay(dstr(new Date(x.at)))) + ' ' + hm(x.at)) + '</b> ' + esc(x.t) + (x.app ? ' <small>' + esc(x.app) + '</small>' : '') + '</li>'; };
    return '<aside class="tonight-chip"><h3>' + (new Date().getHours() >= 17 ? 'Esta noche en casa' : 'Hoy en casa') + '</h3><ul>' + items.slice(0, 3).map(line).join('') + '</ul>' +
      (cl ? '<p class="clash">⚠️ Se cruzan «' + esc(cl[0].t) + '» y «' + esc(cl[1].t) + '». ' + (cl[0].live && !cl[1].live ? 'Mira primero lo en vivo: lo otro queda disponible para después de las ' + esc(hm(cl[0].at + cl[0].dur * 6e4)) + '.' : 'Elige uno o pon «Avísame» en el otro.') + '</p>' : '') + '</aside>';
  }
  /* ---------- «Hoy para ti»: capítulos nuevos de tus series, partidos y lo que dan ahora en vivo ---------- */
  function todayRow(follows) {
    var out = [], now = Date.now();
    (follows || []).forEach(function (o) {
      if (!o.ep) return;
      var w = +epWhen(o.ep), a = appFor(o.it.plat);
      if (o.k === 'new' && now - w < 2 * 864e5) out.push({ w: 0, html: hoyCard('data-s="' + o.it.s + '" data-id="' + esc(o.it.id) + '" data-t="tv"', o.it.poster, 'Capítulo nuevo' + (a ? ' · ' + a.n : ''), o.it.title, epCode(o.ep)) });
      else if (o.k === 'next' && w - now < 2 * 864e5) out.push({ w: 3, html: hoyCard('data-s="' + o.it.s + '" data-id="' + esc(o.it.id) + '" data-t="tv"', o.it.poster, cap(fmtDay(dstr(new Date(w)))) + (a ? ' · ' + a.n : ''), o.it.title, epCode(o.ep)) });
    });
    if (fut.m) futPick(fut.m).filter(function (m) { return m.st !== 'post' && (m.st === 'in' || mineIn(m) || dstr(new Date(m.at)) === dstr(new Date())); }).slice(0, 4).forEach(function (m) {
      var lg = lgById(m.lg), tv = tvOf(m)[0];
      out.push({ w: m.st === 'in' ? -1 : mineIn(m) ? 1 : 2, html: '<button class="hoy" data-act="match" data-id="' + esc(m.id) + '"><span class="hthumb crests">' + crest(m.h, 34) + crest(m.a, 34) + '</span><span class="htext"><small' + (m.st === 'in' ? ' class="live"' : '') + '>' +
        (m.st === 'in' ? 'En vivo · ' + esc(m.clock || '') : esc(dayLabel(m.at) + ' ' + hm(m.at))) + ' · ' + esc(lg ? lg.n : '') + '</small><b>' + esc(m.h.n + (m.st === 'in' ? ' ' + m.h.g + '-' + m.a.g + ' ' : ' vs ') + m.a.n) + '</b><span>' + esc(tv ? tv.n : '') + '</span></span></button>' });
    });
    CHANNELS.forEach(function (c, i) {
      var a = c.ep && onAir(c.ep); if (!a || !a.now || out.length > 9) return;
      out.push({ w: 4, html: '<button class="hoy" data-act="golive" data-i="' + i + '"><span class="hthumb ch" style="background:' + esc(c.c) + '">' + esc(c.k || initials(c.n)) + '</span><span class="htext"><small class="live">En vivo · ' + esc(c.n) + '</small><b>' + esc(a.now.t) + '</b><span>' + (a.next ? 'Luego: ' + esc(a.next.t) : '') + '</span></span></button>' });
    });
    if (!out.length) return '';
    out.sort(function (a, b) { return a.w - b.w; });
    return '<section class="row"><div class="rh"><h2>Hoy para ti</h2></div><div class="tiles hoys">' + out.slice(0, 10).map(function (x) { return x.html; }).join('') + '</div></section>';
  }
  function hoyCard(attrs, img, kicker, title, sub) {
    return '<button class="hoy" ' + attrs + '><span class="hthumb">' + (img ? '<img loading="lazy" alt="" src="' + esc(img) + '">' : '') + '</span><span class="htext"><small>' + esc(kicker) + '</small><b>' + esc(title) + '</b><span>' + esc(sub || '') + '</span></span></button>';
  }
  /* ---------- Top 10 de hoy en tus apps ---------- */
  function topRow(list) {
    if (!list || list.length < 5) return '';
    return '<section class="row"><div class="rh"><h2>Top 10 de hoy en tus apps</h2>' + (S.key ? '<small>Según TMDB</small>' : '<small>Series de la semana</small>') + '</div><div class="track top10">' +
      list.map(function (it, i) { return '<div class="topi"><span class="rank" aria-hidden="true">' + (i + 1) + '</span>' + card(it) + '</div>'; }).join('') + '</div></section>';
  }
  /* ---------- Recomendaciones por perfil (se calculan en el dispositivo, con lo que ve y guarda cada perfil) ---------- */
  var GEN = { comedy: 'comedia', 'science-fiction': 'ciencia ficcion', 'sci-fi & fantasy': 'ciencia ficcion', horror: 'terror', thriller: 'suspenso', suspense: 'suspenso',
    anime: 'animacion', children: 'familiar', family: 'familiar', familia: 'familiar', kids: 'familiar', adventure: 'aventura', action: 'accion', 'action & adventure': 'accion',
    fantasy: 'fantasia', supernatural: 'fantasia', surrealista: 'fantasia', music: 'musica', musical: 'musica', crime: 'crimen', 'cine negro': 'crimen', mystery: 'misterio',
    war: 'belica', 'war & politics': 'belica', history: 'historia', documentary: 'documental', nature: 'documental', espionage: 'suspenso', legal: 'drama', medical: 'drama' };
  function canon(g) { var k = fold(g); return GEN[k] || k; }
  function genresOf(it) {
    var f = it.s === 'kin' && filmById(it.id);
    return ((f && f.g) || it.g || it.genres || []).map(canon);
  }
  function taste() { // { género: peso } del perfil actual
    var w = {}, n = 0;
    function add(gs, k) { gs.forEach(function (g) { w[g] = (w[g] || 0) + k / Math.sqrt(gs.length); n++; }); }
    var pr = myProg();
    for (var id in pr) { var f = filmById(id), p = pr[id]; if (f && p.d) add(f.g.map(canon), 1 + 2 * Math.min(1, p.t / p.d)); }
    myList().forEach(function (it) { add(genresOf(it), 2); });
    myRecent().slice(0, 12).forEach(function (it) { add(genresOf(it), 0.7); });
    return n ? w : null;
  }
  function score(gs, w) { var s = 0; gs.forEach(function (g) { s += w[g] || 0; }); return gs.length ? s / Math.sqrt(gs.length) : 0; }
  function seen(id) { var p = myProg()[id]; return p && p.d && p.t > 20; }
  function forYou(shows) {
    var w = taste(); if (!w) return [];
    var out = playable().filter(function (f) { return !seen(f.id); }).map(function (f) { return { it: filmItem(f), s: score(f.g.map(canon), w) + 0.3 }; })
      .concat((shows || []).map(function (x) { return { it: x, s: score((x.genres || []).map(canon), w) + Math.min(0.3, (x.w || 0) / 300) }; }))
      .filter(function (o) { return o.s > 0.31; });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, 16).map(function (o) { return o.it; });
  }
  function becauseRow() { // «Porque viste…»: lo último que vio con más de 5 minutos
    var pr = myProg(), last = null;
    for (var id in pr) if (pr[id].t > 300 && filmById(id) && (!last || pr[id].at > pr[last].at)) last = id;
    if (!last) return '';
    var f = filmById(last), gs = f.g.map(canon);
    var sim = playable().filter(function (x) { return x.id !== last && !seen(x.id); }).map(function (x) { return { f: x, s: score(x.g.map(canon), arrW(gs)) + (x.col === f.col ? 0.2 : 0) }; })
      .filter(function (o) { return o.s > 0.2; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 12);
    return row('Porque viste «' + f.title + '»', sim.map(function (o) { return filmItem(o.f); }));
  }
  function arrW(gs) { var w = {}; gs.forEach(function (g) { w[g] = 1; }); return w; }
  function continueRow() {
    var items = playable().filter(function (f) { var p = progOf(f.id); return p && p.t > 20 && p.t / p.d < 0.95; })
      .sort(function (a, b) { return myProg()[b.id].at - myProg()[a.id].at; }).map(filmItem);
    return row('Seguir viendo', items, { card: { wide: true } });
  }
  function liveTile(i, cont) {
    var c = CHANNELS[i], a = onAir(c.ep);
    return '<button class="tile" data-act="golive" data-i="' + i + '" style="background:' + c.c + '"><span class="dot"></span>' + (cont ? '<small>Continuar</small>' : '') + '<span>' + esc(c.n) + '</span>' + (a && a.now ? '<em class="tnow">' + esc(a.now.t) + '</em>' : '') + '</button>';
  }
  function homeTvm() {
    return freshShows().then(kidKeep).then(function (all) {
      var pool = all;
      var hero = pool.filter(function (x) { var a = appFor(x.plat); return a && owns(a.id); }).slice(0, 5);
      if (hero.length < 3) hero = pool.slice(0, 5);
      var groups = [], mineNew = [];
      APPS.forEach(function (a) { if (owns(a.id)) groups.push(all.filter(function (x) { var b = appFor(x.plat); return b && b.id === a.id; })); });
      for (var gi = 0; gi < 6; gi++) groups.forEach(function (g) { if (g[gi]) mineNew.push(g[gi]); });
      var used = {}, take = function (l, n) { return l.filter(function (x) { if (used[x.id]) return false; used[x.id] = 1; return true; }).slice(0, n); };
      hero.forEach(function (x) { used[x.id] = 1; });
      var top = all.filter(function (x) { var b = appFor(x.plat); return b && owns(b.id) && !used[x.id]; }).slice(0, 10);
      top.forEach(function (x) { used[x.id] = 1; });
      var rows = row('Nuevo en tus apps', take(mineNew, 24));
      rows += row('Populares esta semana', take(all, 20));
      return Promise.all(hero.map(backdrop)).then(function (bgs) {
        hero.forEach(function (h, i) { h.back = bgs[i] || (h.poster || '').replace('medium_portrait', 'original_untouched'); });
        return { hero: hero, top: top, rows: rows };
      });
    });
  }
  function homeTmdb() {
    return loadProviders().then(function () {
      var mine = myProviders().slice(0, 6), ids = mine.map(function (m) { return m.p.provider_id; }).join('|');
      var jobs = [tmdb('/trending/all/day'), discover('movie', { with_watch_monetization_types: 'free|ads' })];
      jobs.push(ids ? Promise.all([discover('movie', { with_watch_providers: ids }), discover('tv', { with_watch_providers: ids })]) : Promise.resolve([[], []]));
      mine.forEach(function (m) {
        jobs.push(Promise.all([discover('movie', { with_watch_providers: m.p.provider_id }, m.p.provider_name), discover('tv', { with_watch_providers: m.p.provider_id }, m.p.provider_name)]).then(function (r) { return mix(r[0], r[1]); }));
      });
      var freeP = freeProviders();
      var fj = Promise.all(freeP.map(function (m) { return Promise.all([discover('movie', { with_watch_providers: m.p.provider_id, with_watch_monetization_types: 'free|ads', 'primary_release_date.gte': '2005-01-01' }, m.p.provider_name), discover('tv', { with_watch_providers: m.p.provider_id, with_watch_monetization_types: 'free|ads' }, m.p.provider_name)]).then(function (x) { return mix(x[0], x[1]); }).catch(function () { return []; }); }));
      return Promise.all([Promise.all(jobs), fj]).then(function (rr) { var r = rr[0], fr = rr[1];
        var trend = (r[0].results || []).filter(function (x) { return x.media_type !== 'person' && x.backdrop_path; }).map(function (x) { return fromTmdb(x); });
        var hero = trend.slice(0, 5);
        // Top 10: lo más popular hoy (según TMDB) entre las películas y series de tus apps en tu país
        var top = r[2][0].concat(r[2][1]).sort(function (a, b) { return b.pop - a.pop; }).slice(0, 10);
        return Promise.all(hero.concat(top).map(function (h) { return bestProvider(h).catch(function () { return null; }); })).then(function (best) {
          hero.concat(top).forEach(function (h, i) { if (best[i]) h.plat = best[i].provider_name; });
          var used = {}; hero.concat(top).forEach(function (x) { used[x.t + x.id] = 1; });
          var take = function (l, n) { return l.filter(function (x) { var k = x.t + x.id; if (used[k]) return false; used[k] = 1; return true; }).slice(0, n); };
          var inMine = [];
          for (var gi = 0; gi < 6; gi++) mine.forEach(function (m, i) { var x = (r[3 + i] || [])[gi]; if (x) inMine.push(x); });
          var rows = row('Nuevo en tus apps', take(inMine, 24));
          var free = []; for (var fi = 0; fi < 8; fi++) fr.forEach(function (l) { if (l[fi]) free.push(l[fi]); });
          if (!free.length) free = r[1];
          if (free.length) rows += row(freeP.length ? 'Gratis en ' + freeP.map(function (m) { return m.a.n; }).join(', ').replace(/, ([^,]*)$/, ' y $1') : 'Películas gratis', take(free, 24));
          rows += row('Tendencias de hoy', take(trend, 20));
          return { hero: hero, top: top, rows: rows };
        });
      });
    });
  }
  function discover(t, extra, plat) {
    var p = { sort_by: 'popularity.desc', watch_region: S.region, include_adult: 'false' };
    for (var k in extra) p[k] = extra[k];
    return tmdb('/discover/' + t, p).then(function (d) { return (d.results || []).map(function (x) { return fromTmdb(x, t, plat); }); });
  }
  function mix(a, b) { var o = []; for (var i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) o.push(a[i]); if (b[i]) o.push(b[i]); } return o; }
  function pickBest(wp) { // 1) una de tus apps, 2) gratis (Pluto TV, ViX, Tubi…), 3) otra suscripción
    var flat = wp.flatrate || [], free = (wp.free || []).concat(wp.ads || []), all = flat.concat(free);
    for (var i = 0; i < all.length; i++) { var a = appFor(all[i].provider_name); if (a && owns(a.id)) return all[i]; }
    return free[0] || flat[0] || null;
  }
  function bestProvider(it) {
    return tmdb('/' + it.t + '/' + it.id + '/watch/providers', { language: '' }).then(function (d) { return pickBest((d.results || {})[S.region] || {}); });
  }

  /* hero carrusel */
  var heroTimer = null;
  function heroHTML(list, tonight) {
    if (!list || !list.length) return '';
    var hi = '<p class="hgreet">' + esc(greeting()) + '</p>';
    var slides = list.map(function (h, i) {
      var a = appFor(h.plat), img = h.back || h.poster, amb = h.s === 'kin' ? (h.back || h.poster) : (h.poster || img);
      var attrs = ' role="group" aria-roledescription="destacado" aria-label="' + (i + 1) + ' de ' + list.length + '" data-amb="' + esc(amb) + '"';
      if (h.s === 'kin') {
        var pg = progOf(h.id), res = pg && pg.t > 20 && pg.t / pg.d < 0.95;
        return '<div class="slide"' + attrs + ' style="background-image:' + bgUrl(h) + '"><div>' + hi +
          '<span class="kicker"><span class="orig">KINORA</span><span>Película · ' + esc(h.y) + ' · ' + fmtMin(filmById(h.id).dur) + '</span></span>' +
          '<h1>' + esc(h.title) + '</h1><p class="hwhy">' + esc(reasonOf(h)) + '</p><p>' + esc(h.ov) + '</p>' +
          '<div class="acts"><button class="btn main" data-act="playfilm" data-id="' + h.id + '">' + ic('play') + (res ? 'Continuar' : 'Reproducir') + '</button><button class="btn ghost" data-s="kin" data-id="' + h.id + '" data-t="movie">Más info</button></div></div></div>';
      }
      var cta = a ? '<a class="btn main" href="' + esc(openUrl(a, h.title)) + '" target="_blank" rel="noopener" data-watch="' + esc(a.id) + '" data-wt="' + esc(h.title) + '">' + ic('play') + 'Ver en ' + esc(a.n) + '</a>'
        : '<button class="btn main" data-s="' + h.s + '" data-id="' + h.id + '" data-t="' + h.t + '">' + ic('play') + 'Dónde ver</button>';
      return '<div class="slide"' + attrs + ' ' + (h.s === 'tmdb' ? 'data-tid="' + esc(h.id) + '" data-tt="' + esc(h.t) + '" ' : '') + (i ? 'data-bg="' + esc(img) + '"' : 'style="background-image:url(\'' + esc(img) + '\')"') + '><div>' + hi +
        '<span class="kicker">' + (a ? platBadge(a, a.n) : '') + '<span>' + (h.t === 'tv' ? 'Serie' : 'Película') + (h.y ? ' · ' + h.y : '') + '</span></span>' +
        '<h1>' + esc(h.title) + '</h1><p class="hwhy">' + esc(reasonOf(h)) + '</p>' + (h.ov ? '<p>' + esc(h.ov) + '</p>' : '') +
        '<div class="acts">' + cta + '<button class="btn ghost" data-s="' + h.s + '" data-id="' + h.id + '" data-t="' + h.t + '">Más info</button></div></div></div>';
    }).join('');
    return '<section class="hero amb">' + '<div class="slides" id="slides">' + slides + '</div>' + (tonight || '') +
      (list.length > 1 ? '<div class="dots">' + list.map(function (h, i) { return '<button data-act="dot" data-i="' + i + '" aria-label="Destacado ' + (i + 1) + '"' + (i ? '' : ' class="on"') + '></button>'; }).join('') + '</div>' : '') + '</section>';
  }
  /* ---------- Color ambiente: la interfaz toma el color del arte elegido ---------- */
  var ambCache = {}, ambTok = 0;
  function ambColor(url) { // promesa de [r, g, b] oscurecido para fondo, o null si la imagen no deja leer su color
    if (!url) return Promise.resolve(null);
    if (ambCache[url]) return ambCache[url];
    return (ambCache[url] = new Promise(function (ok) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = 32; c.height = 18;
          var x = c.getContext('2d'); x.drawImage(im, 0, 0, 32, 18);
          var d = x.getImageData(0, 0, 32, 18).data, r = 0, g = 0, b = 0, w = 0;
          for (var i = 0; i < d.length; i += 4) {
            var R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2;
            if (l < 18 || l > 235) continue;
            var sat = mx ? (mx - mn) / mx : 0, k = 0.15 + sat * sat * 3; // pesan más los colores vivos
            r += R * k; g += G * k; b += B * k; w += k;
          }
          if (!w) { ok(null); return; }
          r /= w; g /= w; b /= w;
          var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b, f = Math.min(1.6, 70 / Math.max(lum, 1)); // tono oscuro y uniforme para que el texto se lea
          ok([Math.round(Math.min(255, r * f)), Math.round(Math.min(255, g * f)), Math.round(Math.min(255, b * f))]);
        } catch (e) { ok(null); }
      };
      im.onerror = function () { ok(null); };
      im.src = url;
    }));
  }
  function setAmb(rgb) { if (rgb) document.documentElement.style.setProperty('--amb', rgb.join(',')); }
  function ambFrom(url, fallback) { var my = ++ambTok; ambColor(url).then(function (c) { if (my === ambTok) setAmb(c || fallback); }); }
  function hexRGB(c) { var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v * 0.55); }); }
  var AMB0 = [46, 24, 54]; // morado de Kinora cuando no hay arte
  var ambFocusT = 0;
  document.addEventListener('focusin', function (e) { // al moverse con el control, el ambiente sigue a la tarjeta elegida
    var el = e.target.closest && e.target.closest('[data-amb],[data-ambc]');
    if (!el || !$layer.hidden) return;
    clearTimeout(ambFocusT); ambFocusT = setTimeout(function () { if (el.hasAttribute('data-ambc')) { ambTok++; setAmb(hexRGB(el.getAttribute('data-ambc'))); } else ambFrom(el.getAttribute('data-amb')); }, 220);
  });
  function greeting() { var h = new Date().getHours(), n = prof().name; return (h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches') + (n && n !== 'Yo' ? ', ' + n : ''); }
  function reasonOf(h) { // una razón concreta para verlo hoy
    var a = appFor(h.plat);
    if (h.s === 'kin') return 'Película completa y gratis, aquí mismo en Kinora';
    if (h.why) return h.why;
    if (a && owns(a.id)) return 'Está en tu ' + a.n + (h.fresh ? (h.today ? ' · nuevo capítulo hoy' : ' · capítulo nuevo esta semana') : ' · de lo más visto hoy');
    if (a && a.free) return 'Gratis en ' + a.n;
    return h.fresh ? 'Capítulo nuevo esta semana' : 'De lo más visto hoy en Colombia';
  }
  /* ---------- Portada: logo del título y tráiler sin sonido de fondo (TMDB + YouTube) ---------- */
  var heroVid = { el: null, at: 0, tok: 0 };
  function previewOk() { // TV y PC siempre; celular solo con wifi conocido; nunca con ahorro de datos o sin animaciones
    if (S.heroVid === false || !S.key) return false;
    var c = navigator.connection;
    if (c && c.saveData) return false;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return window.innerWidth >= 900 || !!(c && c.type === 'wifi');
  }
  function heroLogos(s) {
    if (!S.key) return;
    [].forEach.call(s.children, function (sl) {
      var id = sl.getAttribute('data-tid'), t = sl.getAttribute('data-tt'); if (!id) return;
      tmdb('/' + t + '/' + id + '/images', { include_image_language: lang().slice(0, 2) + ',es,en,null', language: '' }).then(function (d) {
        var L = (d.logos || []).slice().sort(function (a, b) { return (b.iso_639_1 === 'es') - (a.iso_639_1 === 'es') || (b.vote_average || 0) - (a.vote_average || 0); })[0];
        var h = sl.querySelector('h1'); if (!L || !h || sl.querySelector('.tlogo')) return;
        h.insertAdjacentHTML('beforebegin', '<img class="tlogo" alt="" src="' + IMG + 'w500' + L.file_path + '">');
        h.classList.add('sr');
      }).catch(function () {});
    });
  }
  function stopPreview() { heroVid.tok++; if (heroVid.el) { heroVid.el.remove(); heroVid.el = null; } }
  function playPreview(sl) {
    stopPreview();
    if (!sl || !sl.getAttribute('data-tid') || !previewOk()) return;
    var my = heroVid.tok, t = sl.getAttribute('data-tt'), id = sl.getAttribute('data-tid');
    tmdb('/' + t + '/' + id + '/videos', { include_video_language: 'es,en,null', language: '' }).then(function (d) {
      var v = (d.results || []).filter(function (x) { return x.site === 'YouTube' && /Trailer|Teaser/.test(x.type); });
      v.sort(function (a, b) { return (b.type === 'Trailer') - (a.type === 'Trailer') || (b.iso_639_1 === 'es') - (a.iso_639_1 === 'es'); });
      if (!v[0] || my !== heroVid.tok || !document.body.contains(sl) || !$layer.hidden) return;
      var k = encodeURIComponent(v[0].key), w = document.createElement('div');
      w.className = 'hvid'; w.setAttribute('aria-hidden', 'true');
      w.innerHTML = '<iframe tabindex="-1" title="" allow="autoplay; encrypted-media" src="https://www.youtube-nocookie.com/embed/' + k + '?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&loop=1&playlist=' + k + '&playsinline=1&rel=0&iv_load_policy=3&modestbranding=1&start=4"></iframe>';
      sl.insertBefore(w, sl.firstChild);
      heroVid.el = w; heroVid.at = Date.now();
      setTimeout(function () { if (heroVid.el === w) w.classList.add('on'); }, 2600); // aparece cuando ya arrancó, sin el título de YouTube
    }).catch(function () {});
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopPreview(); });
  function startHero() {
    clearInterval(heroTimer); clearTimeout(heroVid.t);
    heroVid.el = null;
    var s = document.getElementById('slides');
    if (!s) return;
    heroLogos(s);
    var dots = document.querySelectorAll('.dots button'), paused = false, settle = 0;
    function idx() { return Math.round(s.scrollLeft / s.clientWidth); }
    heroVid.t = setTimeout(function () { playPreview(s.children[idx()]); }, 1500);
    if (s.children[0]) ambFrom(s.children[0].getAttribute('data-amb'), AMB0);
    if (s.children.length < 2) return;
    function bg(i) { var el = s.children[i]; if (el && el.getAttribute('data-bg')) { el.style.backgroundImage = "url('" + el.getAttribute('data-bg').replace(/'/g, '%27') + "')"; el.removeAttribute('data-bg'); } }
    setTimeout(function () { bg(1); }, 2500); // el siguiente se precarga cuando el inicio ya cargó
    s.addEventListener('scroll', function () {
      var i = idx(); bg(i); bg(i + 1); for (var k = 0; k < dots.length; k++) dots[k].classList.toggle('on', k === i);
      if (i !== s.__amb && s.children[i]) { s.__amb = i; ambFrom(s.children[i].getAttribute('data-amb'), AMB0); }
      if (heroVid.el && heroVid.el.parentNode !== s.children[i]) stopPreview();
      clearTimeout(settle); settle = setTimeout(function () { if (!heroVid.el) playPreview(s.children[idx()]); }, 700);
    }, { passive: true });
    ['pointerdown', 'focusin', 'touchstart'].forEach(function (ev) { s.addEventListener(ev, function () { paused = true; }, { passive: true }); });
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    heroTimer = setInterval(function () {
      if (paused || !document.body.contains(s) || !$layer.hidden) return;
      if (heroVid.el && Date.now() - heroVid.at < 32000) return; // deja ver el tráiler unos 30 segundos
      var n = (idx() + 1) % s.children.length;
      s.scrollTo({ left: n * s.clientWidth, behavior: 'smooth' });
    }, 7000);
  }

  /* ---------- Explorar ---------- */
  var ex = { t: 'tv', g: '', mine: true, page: 1, plat: '', free: false };
  VIEWS.explorar = function () {
    var seg = '<div class="seg" role="tablist"><button role="tab" data-act="ext" data-t="tv"' + (ex.t === 'tv' ? ' class="on" aria-selected="true"' : '') + '>Series</button><button role="tab" data-act="ext" data-t="movie"' + (ex.t === 'movie' ? ' class="on" aria-selected="true"' : '') + '>Películas</button>' + (isKid() ? '' : '<button role="tab" data-act="ext" data-t="ia"' + (ex.t === 'ia' ? ' class="on" aria-selected="true"' : '') + '>Clásicos</button>') + '</div>';
    if (ex.t === 'ia') return '<div class="head"><h1>Explorar</h1><p>Miles de películas de dominio público, completas y gratis, desde el Internet Archive.</p></div>' + seg +
      '<div class="chips">' + IAG.map(function (g) { return '<button class="chip' + (ex.ig === g[0] || (!ex.ig && !g[0]) ? ' on' : '') + '" data-act="exig" data-g="' + g[0] + '">' + esc(g[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="grid" id="iagrid"></div><div class="morewrap"><button class="btn" id="iamore" data-act="iamore" hidden>Ver más</button></div>';
    var free = APPS.filter(function (a) { return a.free; });
    var freeRow = '<section class="row"><div class="rh"><h2>Apps gratis y legales</h2></div><div class="tiles">' + free.map(appTile).join('') + '</div></section>';
    if (!S.key) {
      if (ex.t === 'movie') return '<div class="head"><h1>Explorar</h1></div>' + seg + filmsGrid() + (empty('film', 'Las películas necesitan tu clave gratuita', 'TMDB nos da el catálogo de películas y en qué app está cada una en tu país. Toma 2 minutos.', '<a class="btn acc" href="#perfil">Activar películas</a>')) + freeRow;
      return freshShows().then(function (all) {
        var plats = [];
        all.forEach(function (x) { var a = appFor(x.plat); if (a && plats.indexOf(a) < 0) plats.push(a); });
        plats.sort(function (a, b) { return owns(b.id) - owns(a.id); });
        var list = all.filter(function (x) { var a = appFor(x.plat); return !ex.plat || (a && a.id === ex.plat); });
        return '<div class="head"><h1>Explorar</h1><p>' + 'Series con episodios nuevos esta semana en las plataformas de streaming.' + '</p></div>' + seg +
          '<div class="chips"><button class="chip' + (!ex.plat ? ' on' : '') + '" data-act="explat" data-p="">Todas</button>' +
          plats.map(function (a) { return '<button class="chip' + (ex.plat === a.id ? ' on' : '') + '" data-act="explat" data-p="' + a.id + '">' + esc(a.n) + (owns(a.id) ? ' ✓' : '') + '</button>'; }).join('') + '</div>' +
          '<div class="grid">' + list.map(function (x) { return card(x); }).join('') + '</div>' + freeRow;
      });
    }
    return Promise.all([tmdb('/genre/' + ex.t + '/list'), loadProviders()]).then(function (r) {
      var genres = r[0].genres || [], has = myProviders().length;
      var chips = (has ? '<button class="chip' + (ex.mine ? ' on' : '') + '" data-act="exmine">' + (ex.mine ? '✓ ' : '') + 'En mis apps</button>' : '') +
        '<button class="chip' + (ex.free ? ' on' : '') + '" data-act="exfree">' + (ex.free ? '✓ ' : '') + 'Gratis</button>' +
        '<button class="chip' + (!ex.g ? ' on' : '') + '" data-act="exg" data-g="">Todos los géneros</button>' +
        genres.map(function (g) { return '<button class="chip' + (String(ex.g) === String(g.id) ? ' on' : '') + '" data-act="exg" data-g="' + g.id + '">' + esc(g.name) + '</button>'; }).join('');
      return '<div class="head"><h1>Explorar</h1></div>' + seg + (ex.t === 'movie' ? filmsGrid() + '<div class="rh" style="margin-top:26px"><h2>Más películas para ver en tus apps</h2></div>' : '') + '<div class="chips">' + chips + '</div><div class="grid" id="grid"></div><div id="more" style="height:60px"></div>' + (ex.free ? freeRow : '');
    });
  };
  function iaPage(append) {
    var g = document.getElementById('iagrid'), b = document.getElementById('iamore'); if (!g || ex.ibusy) return;
    ex.ibusy = true; if (b) b.hidden = true;
    if (!append) g.innerHTML = new Array(13).join('<div class="sk" style="aspect-ratio:2/3;border-radius:12px"></div>');
    var want = ex.ig || '', page = ex.ipage;
    iaSearch({ g: want, page: page }).then(function (l) {
      ex.ibusy = false;
      if (!document.body.contains(g) || want !== (ex.ig || '')) return;
      if (!append) g.innerHTML = '';
      g.insertAdjacentHTML('beforeend', l.map(function (f) { return card(filmItem(f)); }).join(''));
      if (!g.children.length) g.innerHTML = empty('film', 'Sin películas', 'Prueba con otro género.');
      if (b) b.hidden = l.length < 10 || page >= 40;
    }, function (e) { ex.ibusy = false; if (!append) g.innerHTML = errBox(e); else if (b) b.hidden = false; });
  }
  VIEWS.explorar.after = function () {
    if (ex.t === 'ia') {
      ex.ipage = 1; ex.ibusy = false; iaPage(false);
      var m = document.getElementById('iamore');
      if (m && window.IntersectionObserver && 'ontouchstart' in window) {
        var io2 = new IntersectionObserver(function (es) { if (es[0].isIntersecting && !m.hidden && document.body.contains(m)) { ex.ipage++; iaPage(true); } }, { rootMargin: '500px' });
        io2.observe(m);
      }
      return;
    }
    if (!S.key || ex.t === 'movie' && !S.key) return;
    if (!document.getElementById('grid')) return;
    ex.page = 1; fillGrid(false);
    var m = document.getElementById('more');
    if (m && window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting && !ex.busy && ex.page < 20 && document.body.contains(m)) { ex.page++; fillGrid(true); } }, { rootMargin: '600px' });
      io.observe(m);
    }
  };
  function filmsGrid() {
    function sec(col, h, note) {
      var l = filmsOf(col); if (!l.length) return '';
      return '<section class="row"><div class="rh"><h2>' + h + '</h2><small>' + note + '</small></div><div class="grid" style="padding-top:4px">' + l.map(function (f) { return card(filmItem(f)); }).join('') + '</div></section>';
    }
    return sec('kin', '<span class="orig">KINORA</span>&nbsp;Míralas aquí, completas', 'Gratis · sin anuncios') +
      sec('bs', 'Cortos de Blender Studio', 'Gratis · se ven aquí') + sec('ia', 'Clásicos del cine', 'Dominio público · gratis');
  }
  function fillGrid(append) {
    var extra = { page: ex.page };
    if (ex.g) extra.with_genres = ex.g;
    var mine = myProviders();
    if (ex.free) extra.with_watch_monetization_types = 'free|ads';
    else if (ex.mine && mine.length) { extra.with_watch_providers = mine.map(function (m) { return m.p.provider_id; }).join('|'); extra.with_watch_monetization_types = 'flatrate|free|ads'; }
    ex.busy = true;
    return discover(ex.t, extra).then(function (items) {
      ex.busy = false;
      var g = document.getElementById('grid'); if (!g) return;
      if (!append && !items.length) { g.outerHTML = empty('compass', 'Nada por aquí', 'Prueba con otro género o quita un filtro.'); return; }
      g.insertAdjacentHTML('beforeend', items.map(function (x) { return card(x); }).join(''));
    }).catch(function (e) { ex.busy = false; var g = document.getElementById('grid'); if (g && !append) g.outerHTML = errBox(e); });
  }

  /* ---------- Buscar ---------- */
  var lastQ = '';
  VIEWS.buscar = function () {
    return '<div class="search"><label class="sbox">' + ic('search') + '<span class="sr">Buscar</span><input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" placeholder="' + (S.key ? 'Un título, o pídele algo: «una de risa para ver con los niños»' : 'Busca una serie…') + '" value="' + esc(lastQ) + '"><button type="button" data-act="clearq" aria-label="Borrar">' + ic('x') + '</button></label></div><div id="results"></div>';
  };
  VIEWS.buscar.skel = false;
  VIEWS.buscar.after = function () {
    var q = document.getElementById('q'), timer;
    if (!('ontouchstart' in window)) q.focus();
    function idle() {
      var out = document.getElementById('results');
      var rec = S.searches.length ? '<section class="row"><div class="rh"><h2>Búsquedas recientes</h2><a href="#" data-act="clearrec">Borrar</a></div><div class="chips" style="padding-top:0">' + S.searches.map(function (s) { return '<button class="chip" data-act="rec" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div></section>' : '';
      out.innerHTML = rec + '<section class="row"><div class="rh"><h2>Abre tus apps</h2></div><div class="tiles">' + APPS.filter(function (a) { return owns(a.id); }).map(appTile).join('') + '</div></section>' +
        (S.key ? '' : '<p class="note pad">Sin clave de TMDB se buscan series. <a href="#perfil">Activa películas</a>.</p>');
    }
    function go(commit) {
      lastQ = q.value.trim();
      var out = document.getElementById('results');
      if (!lastQ) { idle(); return; }
      if (commit) { S.searches = [lastQ].concat(S.searches.filter(function (s) { return s.toLowerCase() !== lastQ.toLowerCase(); })).slice(0, 8); save(); }
      var job = S.key ? tmdb('/search/multi', { query: lastQ, include_adult: 'false' }).then(function (d) {
        var people = [], items = [];
        (d.results || []).forEach(function (x) {
          if (x.media_type === 'person') (x.known_for || []).forEach(function (k) { people.push(fromTmdb(k)); });
          else items.push(fromTmdb(x));
        });
        return { items: items, people: people };
      }) : tvm('/search/shows?q=' + encodeURIComponent(aliasQ(lastQ))).then(function (d) { return { items: kidKeep(d.map(function (x) { return fromTvm(x.show); })), people: [] }; });
      var asked = lastQ, fq = fold(lastQ), ask = S.key ? parseAsk(lastQ) : null;
      if (ask) askPicks(ask).then(function (l) {
        var box = document.getElementById('askbox'); if (!box || asked !== lastQ) return;
        box.querySelector('.qvlist').innerHTML = l.length ? l.map(qvCard).join('') : '<p class="note">No encontré algo así en tus apps. Prueba con otras palabras.</p>';
      }, function () { var box = document.getElementById('askbox'); if (box) box.querySelector('.qvlist').innerHTML = '<p class="note">No se pudo buscar ahora.</p>'; });
      var askHTML = ask ? '<section class="askbox" id="askbox"><div class="rh"><h2>' + ic('spark') + 'Kinora te propone</h2></div><div class="chips" style="padding-top:0">' + ask.labels.map(function (x) { return '<span class="chip on">' + esc(x) + '</span>'; }).join('') + '</div><div class="qvlist pad"><p class="note">Buscando en tus apps…</p></div></section>' : '';
      var own = playable().filter(function (f) { return fold(f.title + ' ' + (f.orig || '') + ' ' + f.dir + ' ' + f.g.join(' ') + ' pelicula').indexOf(fq) >= 0; }).map(filmItem);
      job = job.then(function (r) { r.items = own.concat(r.items); return r; }, function (e) { if (own.length) return { items: own, people: [] }; throw e; });
      var iaJob = lastQ.length < 3 || isKid() ? Promise.resolve([]) : iaSearch({ q: lastQ, rows: 16 }).catch(function () { return []; });
      job = job.catch(function (e) { return iaJob.then(function (l) { if (l.length) return { items: [], people: [] }; throw e; }); });
      job.then(function (r) {
        if (asked !== lastQ) return;
        var known = {}; r.items.forEach(function (x) { known[x.id] = 1; });
        var ia = '<div id="iares"></div>';
        iaJob.then(function (l) {
          l = l.filter(function (f) { return !known[f.id]; });
          var box = document.getElementById('iares'); if (!box || asked !== lastQ || !l.length || r.items.length >= 8) return;
          if (!r.items.length) { out.innerHTML = '<div id="iares"></div>'; box = document.getElementById('iares'); }
          box.innerHTML = row('Clásicos completos', l.slice(0, 12).map(filmItem));
        });
        out.innerHTML = askHTML + (r.items.length ? (ask ? '<div class="rh" style="margin-top:22px"><h2>Títulos con esas palabras</h2></div>' : '') + '<div class="grid" style="padding-top:14px">' + r.items.map(function (x) { return card(x); }).join('') + '</div>' + ia + row('De las personas que buscaste', r.people)
          : ia + (ask ? '' : empty('search', 'Sin resultados', 'No encontramos «' + esc(asked) + '». Revisa cómo se escribe o prueba con el título original.')));
      }).catch(function (e) { out.innerHTML = askHTML || errBox(e); });
    }
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { go(false); }, 300); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); go(true); q.blur(); } });
    q.addEventListener('blur', function () { if (q.value.trim()) go(true); });
    window.kinoraSearch = function (s) { q.value = s; go(true); };
    lastQ ? go(false) : idle();
  };

  /* ---------- Pregúntale a Kinora: entiende frases como «algo de miedo corto para hoy» ---------- */
  var ASK_G = [[/miedo|terror|susto|horror/, 'Terror', '27', '9648'], [/risa|reir|comedia|chist|divertid|gracios/, 'Comedia', '35', '35'], [/accion|pelea|explosi/, 'Acción', '28', '10759'],
    [/romantic|amor|romance|enamor/, 'Romance', '10749', '18'], [/drama|llorar|emotiv/, 'Drama', '18', '18'], [/animad|animaci|dibujos|anime/, 'Animación', '16', '16'],
    [/ciencia ficci|espacio|futur|sci ?fi|extraterrestre/, 'Ciencia ficción', '878', '10765'], [/suspenso|thriller|tension/, 'Suspenso', '53', '9648'], [/document/, 'Documental', '99', '99'],
    [/crimen|polic|narco|mafia|detective|asesin/, 'Crimen', '80', '80'], [/misterio|intriga/, 'Misterio', '9648', '9648'], [/fantasi|magia|dragon/, 'Fantasía', '14', '10765'],
    [/aventura/, 'Aventura', '12', '10759'], [/guerra|belic/, 'Bélica', '10752', '10768'], [/deport|futbol/, 'Deportes', '', '']];
  var ASK_O = [[/colombian/, 'Colombiana', 'CO'], [/corean/, 'Coreana', 'KR'], [/japones/, 'Japonesa', 'JP'], [/espanol/, 'Española', 'ES'], [/mexican/, 'Mexicana', 'MX'], [/argentin/, 'Argentina', 'AR'], [/turc/, 'Turca', 'TR'], [/frances/, 'Francesa', 'FR'], [/britanic|ingles/, 'Británica', 'GB']];
  function parseAsk(q) {
    var f = ' ' + fold(q) + ' ', o = { labels: [], g: [], p: {} };
    var words = f.trim().split(/\s+/).length;
    o.t = /serie|temporada|capitulo|maraton/.test(f) ? 'tv' : 'movie';
    ASK_G.forEach(function (g) { if (g[0].test(f) && g[2]) { o.g.push(o.t === 'tv' ? g[3] : g[2]); o.labels.push(g[1]); } });
    if (/ cort[ao]s? |rapid|poco tiempo|menos de (una|1) hora/.test(f)) { o.p['with_runtime.lte'] = o.t === 'tv' ? 35 : 100; o.labels.push(o.t === 'tv' ? 'Capítulos cortos' : 'Menos de 1 h 40 min'); }
    if (/ larg[ao]s? |epic/.test(f)) { o.p['with_runtime.gte'] = 140; o.labels.push('Larga'); }
    if (/nin[oa]s|infantil|familia|hijos|pequen/.test(f)) { o.kids = true; o.labels.push('Para niños'); }
    if (/nuev|estreno|reciente|de este ano/.test(f)) { o.p[o.t === 'tv' ? 'first_air_date.gte' : 'primary_release_date.gte'] = (new Date().getFullYear() - 1) + '-01-01'; o.labels.push('Reciente'); }
    if (/clasic|antigu|viej|de los (70|80|90)/.test(f)) { o.p[o.t === 'tv' ? 'first_air_date.lte' : 'primary_release_date.lte'] = '2000-12-31'; o.labels.push('Clásica'); }
    if (/buen[ao]|mejor|premiad|aclamad|obra maestra/.test(f)) { o.p['vote_average.gte'] = 7.5; o.p['vote_count.gte'] = 500; o.labels.push('Muy bien calificada'); }
    if (/gratis|sin pagar/.test(f)) { o.free = true; o.labels.push('Gratis'); }
    ASK_O.forEach(function (x) { if (x[0].test(f)) { o.p.with_origin_country = x[2]; o.labels.push(x[1]); } });
    APPS.forEach(function (a) { if (a.m && new RegExp(' ' + fold(a.n).replace(/\+/g, '\\+').replace(/ /g, '\\s?') + '\\b').test(f)) { o.app = a; o.labels.push('En ' + a.n); } });
    if (!o.labels.length) return null;
    if (words < 2 && !/^(algo|una|un)\b/.test(f.trim())) return null; // una sola palabra suele ser un título
    o.labels.unshift(o.t === 'tv' ? 'Serie' : 'Película');
    return o;
  }
  function askPicks(o) {
    var p = { 'vote_count.gte': o.t === 'movie' ? 150 : 80 };
    for (var k in o.p) p[k] = o.p[k];
    if (o.g.length) p.with_genres = o.g.join(',');
    if (o.kids) { if (o.t === 'movie') { p.certification_country = 'US'; p['certification.lte'] = 'PG'; } p.without_genres = o.t === 'movie' ? '27|53|80|10749' : '80|9648|10768'; if (!o.g.length) p.with_genres = o.t === 'movie' ? '10751|16' : '10751|10762|16'; }
    p.with_watch_monetization_types = o.free ? 'free|ads' : 'flatrate|free|ads';
    return loadProviders().then(function () {
      var provs = o.app ? (providers || []).filter(function (x) { var a = appFor(x.provider_name); return a && a.id === o.app.id; }) : myProviders().concat(freeProviders()).map(function (x) { return x.p; });
      if (o.free) provs = freeProviders().map(function (x) { return x.p; });
      if (provs.length) p.with_watch_providers = provs.map(function (x) { return x.provider_id; }).join('|');
      return discover(o.t, p);
    }).then(function (l) { if (l.length < 3 && p.with_watch_providers && !o.app && !o.free) { delete p.with_watch_providers; return discover(o.t, p); } return l; })
      .then(function (l) { var pick = qvPick(l.filter(function (x) { return x.poster; }), 3); return Promise.all(pick.map(function (x) { return bestProvider(x).then(function (b) { if (b) x.plat = b.provider_name; return x; }, function () { return x; }); })); });
  }
  var ALIASES = { merlina: 'wednesday', 'cien anos': 'hundred years', 'casa de papel': 'money heist', calamar: 'squid game', 'ultimo de nosotros': 'last of us', 'casa del dragon': 'house of the dragon', 'oso': 'the bear', 'tronos': 'game of thrones', 'oficina': 'the office', 'chicos': 'the boys', 'brujo': 'witcher', 'pinguino': 'penguin' };
  function fold(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function aliasQ(q) { // nombres en español → título original («merlina» → Wednesday)
    var f = fold(q);
    for (var k in ALIASES) if (f === k || (f.length > 3 && k.indexOf(f) === 0)) return ALIASES[k];
    return q;
  }

  /* ---------- Mi lista ---------- */
  VIEWS['mi-lista'] = function () {
    var l = myList().map(fixOld), r = myRecent().map(fixOld);
    return followAll().catch(function () { return []; }).then(function (fl) { return '<div class="head"><h1>Mi lista</h1><p>De ' + esc(prof().name) + ' · ' + l.length + (l.length === 1 ? ' título' : ' títulos') + '</p></div>' + followSection(fl) +
      (l.length ? '<div class="grid" style="padding-top:14px">' + l.map(function (x) { return card(x); }).join('') + '</div>'
        : empty('bookmark', 'Tu lista está vacía', 'Guarda lo que quieras ver después con el botón «Mi lista» de cada título.', '<a class="btn acc" href="#explorar">Explorar títulos</a>')) +
      row('Vistos recientemente', r); });
  };
  function followSection(fl) {
    var head = '<section class="row"><div class="rh"><h2>Series que sigues</h2>' + (fl.length ? '<a href="#" data-act="ics">' + 'Avisos en mi calendario</a>' : '') + '</div>';
    if (!fl.length) return head + '<p class="note pad">Toca <b>Seguir</b> en cualquier serie y aquí verás cuándo sale cada capítulo nuevo y en qué app.</p></section>';
    return head + '<div class="eplist">' + fl.map(function (o, i) {
      var a = appFor(o.it.plat), ep = o.ep;
      return '<div class="epi' + (o.k === 'new' ? ' new' : '') + '"><button class="epp" data-s="tvm" data-id="' + esc(o.it.id) + '" data-t="tv" aria-label="' + esc(o.it.title) + '">' + (o.it.poster ? '<img alt="" loading="lazy" src="' + esc(o.it.poster) + '">' : '') + '</button>' +
        '<div class="grow"><b>' + esc(o.it.title) + '</b><small class="when">' + esc(o.label) + '</small>' + (ep && ep.name && !/^Episode \d+$/.test(ep.name) ? '<small>' + esc(ep.name) + '</small>' : '') + '</div>' +
        (a && o.k === 'new' ? '<a class="btn sm acc" href="' + esc(openUrl(a, o.it.title)) + '" target="_blank" rel="noopener">Ver en ' + esc(a.n) + '</a>' : a ? '<small class="plt">' + esc(a.n) + '</small>' : '') +
        '<button class="btn round sm ghost" data-act="unfollow" data-i="' + myFollow().map(function (x) { return String(x.id); }).indexOf(String(o.f.id)) + '" aria-label="Dejar de seguir ' + esc(o.it.title) + '">' + ic('x') + '</button></div>';
    }).join('') + '</div><p class="note pad" style="margin-top:10px">«Avisos en mi calendario» agrega los capítulos de los próximos 60 días a tu calendario, con aviso a la hora del estreno.</p></section>';
  }
  VIEWS['mi-lista'].skel = false;

  /* ================= TV en vivo ================= */
  var extraCh = null, allCh = CHANNELS.slice(), liveG = '', hls = null, playing = -1;
  function parseM3U(txt) {
    var out = [], lines = txt.split(/\r?\n/), cur = null;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (l.indexOf('#EXTINF') === 0) {
        var g = /group-title="([^"]*)"/.exec(l);
        cur = { n: l.split(',').slice(1).join(',').replace(/\s*[\[(].*?[\])]/g, '').trim(), g: g ? g[1].split(';')[0] : 'Mis listas', c: COLORS[out.length % COLORS.length] };
        cur.k = cur.n.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g, '').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
      } else if (l && l.charAt(0) !== '#' && cur) { if (l.indexOf('https://') === 0) { cur.u = l; out.push(cur); } cur = null; }
    }
    return out;
  }
  function loadExtra() {
    if (extraCh) return Promise.resolve(extraCh);
    return Promise.all(S.m3u.map(function (u) { return fetch(u).then(function (r) { return r.ok ? r.text() : ''; }).then(parseM3U).catch(function () { return []; }); }))
      .then(function (ls) { extraCh = [].concat.apply([], ls); return extraCh; });
  }
  VIEWS['en-vivo'] = function () {
    return Promise.all([loadExtra(), loadEpg()]).then(function (r) {
      var extra = r[0];
      allCh = CHANNELS.concat(extra);
      var groups = [];
      allCh.forEach(function (c) { if (groups.indexOf(c.g) < 0) groups.push(c.g); });
      var list = allCh.map(function (c, i) { return i; }).filter(function (i) { return !liveG || allCh[i].g === liveG; });
      return '<div class="livewrap"><div class="stagecol"><div class="stage idle" id="stage">' + stageEmpty() + '</div><p class="later" id="later">' + laterLine(S.lastCh != null && allCh[S.lastCh] ? S.lastCh : 0) + '</p></div><div><h2 class="lnow">Lo que dan ahora</h2>' +
        '<div class="chips" style="padding-left:0;padding-right:0">' + '<button class="chip' + (!liveG ? ' on' : '') + '" data-act="lg" data-g="">Todos</button>' +
        groups.map(function (g) { return '<button class="chip' + (g === liveG ? ' on' : '') + '" data-act="lg" data-g="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') + '</div>' +
        '<div class="chlist">' + list.map(function (i) {
          var c = allCh[i];
          return '<button class="ch" data-act="play" data-i="' + i + '" id="ch' + i + '" data-ambc="' + esc(c.c) + '" style="--chc:' + esc(c.c) + '"><span class="lg" style="background:' + esc(c.c) + '">' + esc(c.k || initials(c.n)) + '</span><span class="grow"><b>' + esc(c.n) + '</b><small>' + esc(nowLine(c.ep, c.g)) + '</small>' + chProg(c) + '</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></button>';
        }).join('') + '</div>' +
        (EPG ? '<section class="guide"><h3>Guía de TV</h3>' + CHANNELS.map(function (c, i) { return c.ep ? guideRow(c, i) : ''; }).join('') + TDT.map(function (c) { return guideRow(c, null); }).join('') +
          '<p class="note">«Antena»: la programación completa de Caracol y Canal Capital (y también RCN y Canal 1) se ve gratis en HD por la antena digital (TDT) de tus TVs Samsung y LG. Conecta una antena UHF y en el TV ve a Fuente → TV → Búsqueda automática de canales.</p></section>'
          : '<div class="info"><h3>Caracol, RCN y Canal 1 gratis en HD</h3><p>Se ven por la antena digital (TDT) en tus TVs Samsung y LG: conecta una antena UHF y en el TV ve a Fuente → TV → Búsqueda automática de canales.</p></div>') +
        '<section class="row" style="padding:0"><div class="rh" style="padding:0"><h2>Más canales gratis</h2></div><p class="note" style="margin:0 0 10px">Cientos de canales con anuncios: películas, series, novelas, noticias y deportes. Se abren en su app oficial.</p><div class="tiles" style="padding:0">' +
          ['pluto', 'vix', 'tubi', 'rtvcplay'].map(function (id) { return appTile(appById(id)); }).join('') + '</div></section>' +
        '<div class="info"><h3>¿Tienes otra lista de canales?</h3><p>Agrega listas M3U oficiales en <a href="#perfil" style="color:var(--acc2)">Perfil</a>.</p></div></div></div>';
    });
  };
  VIEWS['en-vivo'].after = function () {
    var want = S.pending != null ? S.pending : null;
    S.pending = null;
    if (want != null && allCh[want]) play(want);
  };
  function nowNext(c) {
    var a = onAir(c.ep); if (!a || !a.now) return c.g;
    return a.now.t + ' · hasta ' + hhmm(a.now.e) + (a.next ? ' · Luego: ' + a.next.t : '');
  }
  function chProg(c) { var a = onAir(c.ep); return a && a.now ? '<i class="chprog"><b style="width:' + a.pct + '%"></b></i>' : ''; }
  function laterLine(i) { var c = allCh[i] || CHANNELS[i], a = c && onAir(c.ep); return a && a.next ? 'Luego en ' + esc(c.n) + ': <b>' + esc(a.next.t) + '</b> a las ' + esc(hm(a.next.s * 1000)) : ''; }
  function stagePreview(i) { // vista previa del canal elegido antes de darle play (como la maqueta)
    var c = allCh[i] || CHANNELS[i]; if (!c) return '';
    var a = onAir(c.ep), mins = a && a.now ? Math.max(1, Math.round((a.now.e - Date.now() / 1000) / 60)) : 0;
    return '<button class="prev" data-act="play" data-i="' + i + '" style="--cc:' + esc(c.c) + '" aria-label="Ver ' + esc(c.n) + '"><span class="livepill">EN VIVO</span><span class="biglg">' + esc(c.k || initials(c.n)) + '</span>' +
      '<span class="pv"><b>' + esc(c.n) + '</b><small>' + (a && a.now ? 'Ahora: ' + esc(a.now.t) + ' · termina en ' + mins + ' min' : esc(c.g)) + '</small></span><span class="pvplay">' + ic('play') + '</span></button>';
  }
  function stageEmpty() {
    var i = S.lastCh != null && (allCh[S.lastCh] || CHANNELS[S.lastCh]) ? S.lastCh : 0;
    return '<video id="vid" playsinline controls hidden></video><div class="ov2" id="ov2">' + stagePreview(i) + '</div>';
  }
  document.addEventListener('focusin', function (e) { // al recorrer la lista con el control, la vista previa muestra ese canal
    var ch = e.target.closest && e.target.closest('.chlist .ch'), st = document.getElementById('stage');
    if (!ch || !st || !st.classList.contains('idle')) return;
    var i = +ch.getAttribute('data-i'), ov = document.getElementById('ov2'), lt = document.getElementById('later');
    if (ov) ov.innerHTML = stagePreview(i); if (lt) lt.innerHTML = laterLine(i);
  });
  function play(i) {
    var c = allCh[i], st = document.getElementById('stage');
    if (!c || !st) return;
    stopLive();
    st.classList.remove('idle');
    var ltl = document.getElementById('later'); if (ltl) ltl.innerHTML = laterLine(i);
    setTimeout(function () { var nb = st.querySelector('.nowbar'); if (nb && !nb.querySelector('.sendtv') && i < CHANNELS.length) nb.insertAdjacentHTML('beforeend', sendBtn('data-i="' + i + '"')); }, 0);
    ambTok++; setAmb(hexRGB(c.c) || AMB0);
    playing = i;
    if (i < CHANNELS.length) { S.lastCh = i; save(); }
    var marks = document.querySelectorAll('.ch'); for (var k = 0; k < marks.length; k++) marks[k].classList.toggle('on', marks[k].getAttribute('data-i') === String(i));
    st.innerHTML = '<div class="scr" id="scr"><video id="vid" playsinline controls autoplay></video></div><div class="nowbar"><span class="grow"><b><span class="livepill">EN VIVO</span> ' + esc(c.n) + '</b><small>' + esc(nowNext(c)) + '</small></span>' +
      '<button class="btn round sm" data-act="chstep" data-d="-1" aria-label="Canal anterior">' + ic('prev') + '</button><button class="btn round sm" data-act="chstep" data-d="1" aria-label="Canal siguiente">' + ic('next') + '</button><button class="btn round sm" data-act="fs" aria-label="Pantalla completa">' + ic('full') + '</button></div>';
    var v = document.getElementById('vid');
    if (c.yt) { // transmisión oficial del canal en YouTube
      document.getElementById('scr').innerHTML = '<iframe class="ytlive" src="https://www.youtube.com/embed/live_stream?channel=' + encodeURIComponent(c.yt) + '&autoplay=1&playsinline=1&rel=0&modestbranding=1" title="' + esc(c.n) + ' en vivo" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
      st.insertAdjacentHTML('beforeend', '<p class="ythint">Transmisión oficial de ' + esc(c.n) + ' en YouTube, solo para Colombia. Si dice «no disponible», no está transmitiendo ahora. <a href="https://www.youtube.com/channel/' + esc(c.yt) + '/live" target="_blank" rel="noopener">Abrir en YouTube</a></p>');
      if (window.innerWidth < 900) window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    function fail() {
      var scr = document.getElementById('scr');
      if (playing !== i || !scr || scr.querySelector('.ov2')) return;
      scr.insertAdjacentHTML('beforeend', '<div class="ov2"><div>' + ic('signal') + '<h3>' + esc(c.n) + ' no está transmitiendo</h3><p>Puede estar fuera del aire o no disponible en tu país.</p><button class="btn acc" data-act="chstep" data-d="1">Probar el siguiente</button></div></div>');
    }
    if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = c.u; v.addEventListener('error', fail); }
    else if (!window.Hls) { loadHls().then(function () { if (playing === i && window.Hls) play(i); else fail(); }); return; }
    else if (window.Hls && window.Hls.isSupported()) {
      hls = new window.Hls({ enableWorker: true, lowLatencyMode: true });
      hls.on(window.Hls.Events.ERROR, function (e, d) { if (d.fatal) fail(); });
      hls.loadSource(c.u); hls.attachMedia(v);
    } else fail();
    var pr = v.play && v.play(); if (pr && pr.catch) pr.catch(function () {});
    if (window.innerWidth < 900) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function stopLive() {
    if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
    var v = document.getElementById('vid'); if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
    playing = -1;
  }
  function chStep(d) {
    var vis = Array.prototype.map.call(document.querySelectorAll('.ch'), function (b) { return +b.getAttribute('data-i'); });
    if (!vis.length) return;
    var pos = vis.indexOf(playing); pos = pos < 0 ? 0 : (pos + d + vis.length) % vis.length;
    play(vis[pos]);
  }
  window.KinoraChannel = function (d) { if (current() === 'en-vivo' && $layer.hidden) { chStep(d); return true; } return false; };

  /* ================= ¿Qué vemos hoy? (3 propuestas y votación en familia) ================= */
  // [clave, nombre, géneros TMDB {m: películas, t: series}, géneros de Kinora/TVmaze]
  var MOODS = [
    ['reir', 'Reír', { m: '35', t: '35' }, ['comedia']],
    ['accion', 'Acción', { m: '28|12', t: '10759' }, ['accion', 'aventura']],
    ['miedo', 'Suspenso o miedo', { m: '27|53|9648', t: '9648|80' }, ['terror', 'suspenso', 'misterio', 'crimen']],
    ['atrape', 'Algo que me atrape', { m: '18|80|53', t: '18|80' }, ['drama', 'crimen', 'suspenso']],
    ['amor', 'Romance y novelas', { m: '10749', t: '10766' }, ['romance']],
    ['familia', 'Para toda la familia', { m: '10751|16', t: '10751|10762|16' }, ['familiar', 'animacion']],
    ['sorpresa', 'Sorpréndeme', {}, []]
  ];
  var TIMES = [['rato', 'Un rato', 'menos de 1 hora'], ['peli', 'Una película', '1 a 2 horas'], ['maraton', 'Una serie', 'para engancharme']];
  var WHO = [['solo', 'Solo'], ['pareja', 'En pareja'], ['ninos', 'Con niños'], ['amigos', 'Con amigos']];
  var qv = { mood: '', time: 'peli', who: 'solo', seen: {}, res: null };
  function moodOf(k) { for (var i = 0; i < MOODS.length; i++) if (MOODS[i][0] === k) return MOODS[i]; return MOODS[MOODS.length - 1]; }
  function openTonight() {
    qv.res = null;
    openLayer('<div class="qv" id="qv">' + qvForm() + '</div>');
    setTimeout(function () { var b = $layer.querySelector('.qv .chip'); if (b && !('ontouchstart' in window)) b.focus(); }, 30);
  }
  function qvChips(list, key) {
    return '<div class="chips qvc">' + list.map(function (x) { return '<button class="chip' + (qv[key] === x[0] ? ' on' : '') + '" data-act="qvset" data-k="' + key + '" data-v="' + x[0] + '" aria-pressed="' + (qv[key] === x[0]) + '">' + esc(x[1]) + (x[2] && typeof x[2] === 'string' ? '<small>' + esc(x[2]) + '</small>' : '') + '</button>'; }).join('') + '</div>';
  }
  function qvForm() {
    return '<div class="qvhead">' + ic('spark') + '<h1>¿Qué vemos hoy?</h1><p>Tres respuestas y te damos tres opciones de tus apps.</p></div>' +
      '<h3>¿Qué te provoca?</h3>' + qvChips(MOODS, 'mood') +
      '<h3>¿Cuánto tiempo tienes?</h3>' + qvChips(TIMES, 'time') +
      '<h3>¿Con quién?</h3>' + qvChips(WHO, 'who') +
      '<div class="qvgo"><button class="btn main" data-act="qvgo"' + (qv.mood ? '' : ' disabled') + '>' + ic('spark') + 'Ver propuestas</button></div>' +
      '<div id="qvres"></div>';
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function qvPick(pool, n) { // prefiere lo bien calificado, con algo de azar
    var fresh = pool.filter(function (x) { return !qv.seen[x.s + x.id]; });
    if (fresh.length < n) { qv.seen = {}; fresh = pool; }
    var top = fresh.slice(0, 14);
    var out = shuffle(top).slice(0, n);
    out.forEach(function (x) { qv.seen[x.s + x.id] = 1; });
    return out;
  }
  function qvTmdb() {
    var m = moodOf(qv.mood), t = qv.time === 'peli' ? 'movie' : 'tv';
    var p = { 'vote_average.gte': 6.5, 'vote_count.gte': t === 'movie' ? 250 : 120, page: 1 + Math.floor(Math.random() * 3), with_watch_monetization_types: 'flatrate|free|ads' };
    if (m[2][t === 'movie' ? 'm' : 't']) p.with_genres = m[2][t === 'movie' ? 'm' : 't'];
    if (qv.time === 'rato') p['with_runtime.lte'] = 45;
    if (qv.time === 'maraton') { p['vote_count.gte'] = 400; p.sort_by = 'vote_count.desc'; }
    if (t === 'movie') p['with_runtime.lte'] = 140;
    if (qv.who === 'ninos') { if (t === 'movie') { p.certification_country = 'US'; p['certification.lte'] = 'PG'; } p.without_genres = t === 'movie' ? '27|53|80|10749' : '80|9648|10768'; if (!p.with_genres) p.with_genres = t === 'movie' ? '10751|16' : '10751|10762|16'; }
    if (qv.who === 'pareja' && qv.mood === 'sorpresa') p.with_genres = t === 'movie' ? '10749|35' : '35|18';
    return loadProviders().then(function () {
      var provs = myProviders().concat(freeProviders()).map(function (x) { return x.p.provider_id; });
      if (provs.length) p.with_watch_providers = provs.join('|');
      return discover(t, p);
    }).then(function (l) {
      if (l.length < 3 && p.with_watch_providers) { delete p.with_watch_providers; p.page = 1; return discover(t, p); }
      return l;
    }).then(function (l) {
      var pick = qvPick(l.filter(function (x) { return x.poster; }), 3);
      return Promise.all(pick.map(function (x) { return bestProvider(x).then(function (b) { if (b) x.plat = b.provider_name; return x; }, function () { return x; }); }));
    });
  }
  function qvLocal() { // sin clave de TMDB: películas de Kinora y series de esta semana
    var m = moodOf(qv.mood), want = m[3], kids = qv.who === 'ninos';
    function okG(gs) { gs = gs.map(canon); if (kids && gs.some(function (g) { return /terror|suspenso|crimen/.test(g); })) return false; return !want.length || gs.some(function (g) { return want.indexOf(g) >= 0; }); }
    return freshShows().catch(function () { return []; }).then(function (shows) {
      var films = playable().filter(function (f) { return okG(f.g) && (qv.time !== 'rato' || f.dur < 3600) && (!kids || f.age === 'TP' || f.age === '+7'); }).map(function (f) { var it = filmItem(f); it.g = f.g; return it; });
      var tv = shows.filter(function (x) { return okG(x.genres || []) && /English|Spanish/.test(x.lang || 'English') && appFor(x.plat); })
        .sort(function (a, b) { return (b.w || 0) - (a.w || 0) + (appFor(b.plat) && owns(appFor(b.plat).id) ? 30 : 0) - (appFor(a.plat) && owns(appFor(a.plat).id) ? 30 : 0); });
      var pool = qv.time === 'peli' ? films.concat(tv) : tv.concat(films);
      if (pool.length < 3) pool = pool.concat(playable().map(filmItem));
      return qvPick(pool, 3);
    });
  }
  function qvGo(el) {
    var box = document.getElementById('qvres'); if (!box) return;
    box.innerHTML = '<div class="qvload">' + new Array(4).join('<div class="sk qvsk"></div>') + '</div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    (S.key ? qvTmdb() : qvLocal()).then(function (l) {
      qv.res = l;
      if (!document.getElementById('qvres')) return;
      if (!l.length) { box.innerHTML = empty('search', 'No encontramos opciones', 'Prueba con otro ánimo o con «Sorpréndeme».'); return; }
      box.innerHTML = '<h3>Para hoy</h3><div class="qvlist">' + l.map(qvCard).join('') + '</div>' +
        '<div class="acts qvacts"><button class="btn" data-act="qvgo">' + ic('spark') + 'Otras 3</button><button class="btn acc" data-act="votestart">' + ic('vote') + 'Votar en familia</button></div>' +
        (S.key ? '' : '<p class="note">Con la clave gratuita de TMDB (en Perfil) las propuestas incluyen películas y series de Netflix, Disney+, HBO Max, Prime y más.</p>');
    }, function (e) { if (document.getElementById('qvres')) box.innerHTML = errBox(e); });
  }
  function qvGoto(it) { // [url o null, texto del botón]
    if (it.s === 'kin') return [null, 'Reproducir'];
    var a = appFor(it.plat);
    if (a) return [openUrl(a, it.title), 'Ver en ' + a.n];
    return [jw(it.title), 'Dónde verla'];
  }
  function qvCard(it) {
    var g = qvGoto(it), a = appFor(it.plat);
    var meta = [it.t === 'tv' ? 'Serie' : 'Película', it.y].concat((it.g || []).slice(0, 1)).filter(Boolean).join(' · ');
    var btn = g[0] ? '<a class="btn main sm" href="' + esc(g[0]) + '" target="_blank" rel="noopener">' + ic('play') + esc(g[1]) + '</a>' : '<button class="btn main sm" data-act="playfilm" data-id="' + esc(it.id) + '">' + ic('play') + 'Reproducir</button>';
    return '<div class="qvcard"><button class="qvp" data-s="' + it.s + '" data-id="' + esc(it.id) + '" data-t="' + it.t + '" aria-label="Detalles de ' + esc(it.title) + '"><img alt="" src="' + esc(it.poster) + '"></button>' +
      '<div class="grow"><b>' + esc(it.title) + '</b><small>' + esc(meta) + (it.r ? ' · ★ ' + (+it.r).toFixed(1) : '') + '</small>' + (a ? '<small class="in">' + (owns(a.id) ? 'En tu ' : 'Gratis en ') + esc(a.n) + '</small>' : '') +
      '<p>' + esc(String(it.ov || '').slice(0, 140)) + (String(it.ov || '').length > 140 ? '…' : '') + '</p>' + btn + '</div></div>';
  }

  /* ---------- Votación en familia: cada quien vota desde su celular ---------- */
  var vote = null;
  function voteOpt(it) { var g = qvGoto(it); return { t: it.title, p: it.poster, m: [it.t === 'tv' ? 'Serie' : 'Película', it.y].filter(Boolean).join(' · '), s: it.s, id: it.id, tt: it.t, g: g[0], gn: g[1] }; }
  function voteStart() {
    var C = window.KinoraCloud, cfg = cloudCfg();
    if (!C || !cfg) { toast('Para votar desde varios celulares, conecta la nube gratis en Perfil'); return; }
    if (!qv.res || !qv.res.length) return;
    var code = C.rnd(8);
    vote = { host: true, code: code, opts: qv.res.map(voteOpt), votes: {}, me: C.rnd(8), people: [], win: null };
    voteJoin(cfg);
    var link = location.origin + location.pathname + '#votar=' + C.pack({ u: cfg.u, k: cfg.k, c: code, o: vote.opts, w: prof().name });
    shareLink(link, prof().name + ' pregunta: ¿qué vemos hoy? Vota en Kinora', toast);
    openLayer('<div class="qv" id="vote"></div>'); voteDraw();
  }
  function voteJoin(cfg) {
    var C = window.KinoraCloud, v = vote;
    v.ch = C.channel(cfg, 'kinora-vote-' + v.code, v.me, { name: voteName() }, {
      joined: function () { if (!v.host) v.ch.send({ k: 'hello', from: v.me }); },
      msg: function (m) {
        if (vote !== v || m.from === v.me) return;
        if (m.k === 'hello' && v.host) v.ch.send({ k: 'state', votes: v.votes, win: v.win, from: v.me });
        else if (m.k === 'vote') { v.votes[m.from] = { i: m.i, n: m.who }; if (v.host) v.ch.send({ k: 'state', votes: v.votes, win: v.win, from: v.me }); voteDraw(); }
        else if (m.k === 'state') { for (var x in m.votes) v.votes[x] = m.votes[x]; if (m.win != null) v.win = m.win; voteDraw(); }
      },
      people: function (l) { if (vote === v) { v.people = l; voteDraw(); } },
      error: function () { toast('No se pudo conectar la votación'); }
    });
  }
  function voteName() { var n = prof().name; return n && n !== 'Yo' ? n : (S.voteName || 'Alguien'); }
  function voteCast(i) {
    var v = vote; if (!v || v.win != null) return;
    if (!v.host && prof().name === 'Yo' && !S.voteName) { var n = (document.getElementById('vname') || {}).value; if (!n || !n.trim()) { toast('Escribe tu nombre para votar'); return; } S.voteName = n.trim().slice(0, 20); persist(); }
    v.votes[v.me] = { i: i, n: voteName() };
    v.ch.send({ k: 'vote', i: i, who: voteName(), from: v.me });
    voteDraw();
  }
  function voteClose() {
    var v = vote; if (!v) return;
    var c = v.opts.map(function () { return 0; });
    for (var k in v.votes) c[v.votes[k].i]++;
    var best = 0; c.forEach(function (n, i) { if (n > c[best]) best = i; });
    v.win = best; v.ch.send({ k: 'state', votes: v.votes, win: best, from: v.me }); voteDraw();
  }
  function voteDraw() {
    var box = document.getElementById('vote'), v = vote; if (!box || !v) return;
    var c = v.opts.map(function () { return []; }), mine = v.votes[v.me], total = 0;
    for (var k in v.votes) { c[v.votes[k].i].push(v.votes[k].n); total++; }
    if (v.win != null) {
      var w = v.opts[v.win];
      box.innerHTML = '<div class="qvhead">' + ic('spark') + '<h1>¡Hoy vemos esta!</h1><p>' + total + (total === 1 ? ' voto' : ' votos') + '</p></div>' +
        '<div class="vwin"><img alt="" src="' + esc(w.p) + '"><b>' + esc(w.t) + '</b><small>' + esc(w.m) + '</small>' +
        (w.g ? '<a class="btn main" href="' + esc(w.g) + '" target="_blank" rel="noopener">' + ic('play') + esc(w.gn) + '</a>' : '<button class="btn main" data-act="playfilm" data-id="' + esc(w.id) + '">' + ic('play') + 'Reproducir</button>') + '</div>';
      return;
    }
    var who = v.people.length ? v.people.join(', ') : 'Esperando a tu familia…';
    box.innerHTML = '<div class="qvhead">' + ic('vote') + '<h1>¿Qué vemos hoy?</h1><p>' + (v.host ? 'Envía el enlace y que cada quien vote desde su celular.' : 'Toca la que quieras ver.') + '</p><small class="vppl">En la votación: ' + esc(who) + '</small></div>' +
      (!v.host && prof().name === 'Yo' && !S.voteName ? '<div class="field" style="margin:0 0 14px"><input id="vname" placeholder="Tu nombre" maxlength="20" autocomplete="off"></div>' : '') +
      '<div class="vlist">' + v.opts.map(function (o, i) {
        var n = c[i].length, pct = total ? Math.round(n / total * 100) : 0;
        return '<button class="vopt' + (mine && mine.i === i ? ' on' : '') + '" data-act="vote" data-i="' + i + '"><img alt="" src="' + esc(o.p) + '"><span class="grow"><b>' + esc(o.t) + '</b><small>' + esc(o.m) + '</small>' +
          '<span class="vbar"><i style="width:' + pct + '%"></i></span><small class="vwho">' + (n ? n + (n === 1 ? ' voto: ' : ' votos: ') + esc(c[i].join(', ')) : 'Sin votos') + '</small></span>' + (mine && mine.i === i ? ic('check') : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="acts qvacts">' + (v.host ? '<button class="btn" data-act="voteshare">Enviar el enlace otra vez</button><button class="btn acc" data-act="voteclose"' + (total ? '' : ' disabled') + '>Cerrar y ver el resultado</button>' : '') + '</div>';
  }
  function voteEnd() { if (vote) { try { vote.ch.close(); } catch (e) {} vote = null; } }

  /* ================= Series que sigues: próximos capítulos y avisos ================= */
  function myFollow() { S.follow = S.follow || {}; return S.follow[S.cur] || (S.follow[S.cur] = []); }
  function followIdx(it) { var l = myFollow(); for (var i = 0; i < l.length; i++) if (it.s === 'tvm' ? String(l[i].id) === String(it.id) : String(l[i].tm) === String(it.id)) return i; return -1; }
  function tvmIdOf(it) { // id de TVmaze (de ahí salen las fechas de los capítulos)
    if (it.s === 'tvm') return Promise.resolve(it.id);
    return tmdb('/tv/' + it.id + '/external_ids', { language: '' }).then(function (x) {
      var q = x.imdb_id ? 'imdb=' + x.imdb_id : x.tvdb_id ? 'thetvdb=' + x.tvdb_id : '';
      if (!q) throw new Error('nomap');
      return tvm('/lookup/shows?' + q).then(function (d) { return d.id; });
    });
  }
  function toggleFollow(it, btn) {
    var i = followIdx(it);
    if (i >= 0) { myFollow().splice(i, 1); save(); paintFollow(btn, false); toast('Ya no sigues «' + it.title + '»'); return; }
    if (btn) btn.disabled = true;
    tvmIdOf(it).then(function (tid) {
      myFollow().unshift({ id: tid, tm: it.s === 'tmdb' ? it.id : null, title: it.title, poster: it.poster, plat: it.plat });
      save(); paintFollow(btn, true); toast('Te avisamos de los capítulos nuevos de «' + it.title + '»');
    }, function () { toast('No encontramos el calendario de esta serie'); }).then(function () { if (btn) btn.disabled = false; });
  }
  function paintFollow(btn, on) {
    if (!btn) return;
    btn.innerHTML = ic(on ? 'bell' : 'bell') + '<span>' + (on ? 'Siguiendo' : 'Seguir') + '</span>';
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Siguiendo' : 'Seguir');
  }
  function epWhen(ep) { return ep.airstamp ? new Date(ep.airstamp) : new Date(ep.airdate + 'T20:00:00'); }
  function dstr(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function epCode(ep) { return ep.number ? 'T' + ep.season + ' E' + ep.number : 'Especial'; }
  function followInfo(f) { // { it, k, label, at } de una serie seguida
    return tvm('/shows/' + f.id + '?embed[]=nextepisode&embed[]=previousepisode').then(function (d) {
      var e = d._embedded || {}, n = e.nextepisode, pv = e.previousepisode, now = Date.now();
      var it = fromTvm(d); if (d.image) it.poster = d.image.medium;
      if (!it.plat) it.plat = f.plat || '';
      var o = { it: it, f: f, at: 9e15 };
      if (pv && now - epWhen(pv) < 7 * 864e5 && now >= epWhen(pv)) { o.k = 'new'; o.at = -epWhen(pv); o.ep = pv; o.label = 'Nuevo ' + fmtDay(dstr(epWhen(pv))) + ' · ' + epCode(pv); }
      else if (n) { o.k = 'next'; o.at = +epWhen(n); o.ep = n; o.label = cap(fmtDay(dstr(epWhen(n)))) + ' · ' + epCode(n); }
      else if (d.status === 'Ended') { o.k = 'end'; o.at = 8e15; o.label = 'Serie terminada'; }
      else { o.k = 'wait'; o.at = 7e15; o.label = 'Sin fecha del próximo capítulo'; }
      return o;
    }, function () { return null; });
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function followAll() {
    return Promise.all(myFollow().slice(0, 30).map(followInfo)).then(function (l) {
      l = l.filter(Boolean);
      l.sort(function (a, b) { return a.at - b.at; });
      return l;
    });
  }
  function followRow(list, title) {
    if (!list.length) return '';
    return row(title || 'Tus series', list.map(function (o) { return o.it; }), { more: '#mi-lista', opts: function (it, i) { return { sub: list[i].label, badge: list[i].k === 'new' ? 'Nuevo' : '' }; } });
  }
  function newToday(list) { // aviso al abrir: una vez al día por perfil
    var today = dstr(new Date()), key = S.cur + today, fresh = list.filter(function (o) { return o.k === 'new' && o.ep && dstr(epWhen(o.ep)) === today; });
    if (!fresh.length || S.lastAlert === key) return;
    S.lastAlert = key; persist();
    setTimeout(function () { toast('Hoy sale capítulo nuevo de ' + fresh.map(function (o) { return '«' + o.it.title + '»'; }).slice(0, 2).join(' y ')); }, 1200);
  }
  function icsEscape(t) { return String(t).replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\n/g, ' '); }
  function icsDate(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
  function calendarFile() { // .ics con los capítulos de los próximos 60 días y aviso a la hora de estreno
    var l = myFollow(); if (!l.length) { toast('Primero sigue alguna serie'); return; }
    toast('Preparando tu calendario…');
    var from = Date.now() - 864e5, to = Date.now() + 60 * 864e5;
    Promise.all(l.slice(0, 30).map(function (f) { return tvm('/shows/' + f.id + '/episodes').then(function (eps) { return { f: f, eps: eps }; }, function () { return { f: f, eps: [] }; }); })).then(function (all) {
      var ev = [], stamp = icsDate(new Date());
      all.forEach(function (x) {
        var a = appFor(x.f.plat);
        x.eps.forEach(function (ep) {
          if (!ep.airdate) return;
          var w = +epWhen(ep); if (w < from || w > to) return;
          var title = x.f.title + ' · ' + epCode(ep) + (ep.name && !/^Episode \d+$/.test(ep.name) ? ' · ' + ep.name : '');
          var when = ep.airstamp ? 'DTSTART:' + icsDate(new Date(ep.airstamp)) + '\r\nDURATION:PT' + (ep.runtime || 45) + 'M' : 'DTSTART;VALUE=DATE:' + ep.airdate.replace(/-/g, '') + '\r\nDURATION:P1D';
          ev.push('BEGIN:VEVENT\r\nUID:kinora-' + x.f.id + '-' + ep.id + '@kinora\r\nDTSTAMP:' + stamp + '\r\n' + when + '\r\nSUMMARY:' + icsEscape(title) +
            '\r\nDESCRIPTION:' + icsEscape('Capítulo nuevo' + (a ? ' en ' + a.n : '') + '. Ábrelo desde Kinora.') +
            '\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:' + icsEscape('Nuevo capítulo de ' + x.f.title) + '\r\nTRIGGER:PT0M\r\nEND:VALARM\r\nEND:VEVENT');
        });
      });
      if (!ev.length) { toast('Tus series no tienen capítulos con fecha en los próximos 60 días'); return; }
      var ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Kinora//ES\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:Kinora · Mis series\r\n' + ev.join('\r\n') + '\r\nEND:VCALENDAR\r\n';
      var url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), a = document.createElement('a');
      a.href = url; a.download = 'kinora-mis-series.ics'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      toast(ev.length + ' capítulos listos: ábrelo y toca «Agregar todo»');
    });
  }

  /* ================= Fútbol: agenda, resultados en vivo y dónde verlo (datos públicos de ESPN) ================= */
  // tv: dónde se ve en Colombia. Es una guía por torneo, no por partido: los derechos cambian y se avisa en la app.
  var TVW = {
    win: { n: 'Win Sports+', app: 'winsports' },
    espn: { n: 'Disney+ Premium (ESPN)', app: 'disney' },
    abierta: { n: 'Caracol y RCN', ch: 'Canal RCN', ant: 1 }
  };
  var LEAGUES = [
    { id: 'col.1', n: 'Liga BetPlay', g: 'Colombia', tv: ['win'] },
    { id: 'col.copa', n: 'Copa BetPlay', g: 'Colombia', tv: ['win'] },
    { id: 'fifa.world', n: 'Mundial', g: 'Selección', tv: ['abierta'] },
    { id: 'fifa.worldq.conmebol', n: 'Eliminatorias', g: 'Selección', tv: ['abierta'], only: '208' },
    { id: 'conmebol.america', n: 'Copa América', g: 'Selección', tv: ['abierta'] },
    { id: 'fifa.friendly', n: 'Amistoso', g: 'Selección', tv: ['abierta'], only: '208' },
    { id: 'conmebol.libertadores', n: 'Libertadores', g: 'Copas', tv: ['espn'] },
    { id: 'conmebol.sudamericana', n: 'Sudamericana', g: 'Copas', tv: ['espn'] },
    { id: 'uefa.champions', n: 'Champions League', g: 'Europa', tv: ['espn'] },
    { id: 'uefa.europa', n: 'Europa League', g: 'Europa', tv: ['espn'] },
    { id: 'eng.1', n: 'Premier League', g: 'Europa', tv: ['espn'] },
    { id: 'esp.1', n: 'LaLiga', g: 'Europa', tv: ['espn'] },
    { id: 'ita.1', n: 'Serie A', g: 'Europa', tv: ['espn'] },
    { id: 'ger.1', n: 'Bundesliga', g: 'Europa', tv: ['espn'] }
  ];
  var TEAM_LEAGUES = [['col.1', 'Colombia'], ['eng.1', 'Premier'], ['esp.1', 'LaLiga'], ['ita.1', 'Serie A'], ['ger.1', 'Bundesliga']];
  var SELECCION = { id: '208', n: 'Colombia', logo: 'https://a.espncdn.com/i/teamlogos/countries/500/col.png' };
  var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer/', ESPN_T = 'https://site.api.espn.com/apis/v2/sports/soccer/';
  // Por ahora Fútbol muestra solo la Premier League (las demás ligas siguen en LEAGUES para volver a activarlas)
  var FUT_ON = ['eng.1'];
  function futLeagues() { return LEAGUES.filter(function (l) { return FUT_ON.indexOf(l.id) >= 0; }); }
  var fut = { m: null, at: 0, p: null, g: '', timer: 0 }, teamsCache = {};
  function lgById(id) { for (var i = 0; i < LEAGUES.length; i++) if (LEAGUES[i].id === id) return LEAGUES[i]; return null; }
  function ym(d) { return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2); }
  function espnMonth(lg, m) {
    return fetch(ESPN + lg.id + '/scoreboard?dates=' + m + '&limit=500&lang=es&region=co').then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { return (d.events || []).map(function (e) { return matchOf(e, lg); }).filter(Boolean); }, function () { return null; });
  }
  function matchOf(e, lg) {
    var c = (e.competitions || [])[0]; if (!c || !c.competitors || c.competitors.length < 2) return null;
    var side = function (ha) {
      var t = c.competitors.filter(function (x) { return x.homeAway === ha; })[0] || c.competitors[ha === 'home' ? 0 : 1];
      return { id: String(t.team.id), n: t.team.shortDisplayName || t.team.displayName, full: t.team.displayName, logo: t.team.logo || '', g: t.score != null ? String(t.score) : '', win: !!t.winner, c: t.team.color || '', c2: t.team.alternateColor || '' };
    };
    var h = side('home'), a = side('away');
    if (lg.only && h.id !== lg.only && a.id !== lg.only) return null;
    var st = (e.status || {}).type || {};
    return { id: e.id, lg: lg.id, at: +new Date(e.date), h: h, a: a, st: st.state || 'pre', det: st.shortDetail || st.detail || '', name: st.name || '',
      clock: (e.status || {}).displayClock || '', venue: ((c.venue || {}).fullName) || '', note: ((c.notes || [])[0] || {}).headline || '' };
  }
  function loadFut(force) {
    if (!force && fut.m && Date.now() - fut.at < 5 * 60000) return Promise.resolve(fut.m);
    if (fut.p && !force) return fut.p;
    var now = new Date(), months = [ym(new Date(now.getFullYear(), now.getMonth() - 1, 1)), ym(now), ym(new Date(now.getFullYear(), now.getMonth() + 1, 1))], LG = futLeagues();
    var direct = fut.slow ? Promise.resolve(null) : espnMonth(LG[0], ym(now)).then(function (probe) { return probe === null ? [null] : Promise.all(LG.map(function (lg) {
      return Promise.all(months.map(function (m) { return espnMonth(lg, m); }));
    })); }).then(function (r) {
      var flat = [].concat.apply([], r);
      if (flat.every(function (x) { return x === null; })) return null; // ESPN no respondió: usamos el respaldo
      return [].concat.apply([], flat.filter(Boolean));
    });
    fut.p = direct.then(function (all) {
      if (all) return all;
      fut.slow = true;
      return futBackup().then(function (d) { return (d.m || []).filter(function (m) { return FUT_ON.indexOf(m.lg) >= 0; }); });
    }).then(function (all) {
      var seenId = {};
      all = all.filter(function (m) { if (seenId[m.id]) return false; seenId[m.id] = 1; return true; });
      all.sort(function (x, y) { return x.at - y.at; });
      fut.m = all; fut.at = Date.now(); fut.p = null; return all;
    }, function () { fut.p = null; return fut.m || []; });
    return fut.p;
  }
  var backupP = null, backupAt = 0;
  function futBackup() { // futbol.json: copia que GitHub Actions publica cada hora (partidos, equipos, tabla y fichas recientes)
    if (!backupP || Date.now() - backupAt > 5 * 60000) {
      backupAt = Date.now();
      backupP = fetch(epgUrl().replace(/epg\.json$/, 'futbol.json'), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { fut.teams = d.teams || {}; return d; }, function () { backupP = null; return {}; });
    }
    return backupP;
  }
  function espnJSON(url) { return fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  var tableP = {}, sumCache = {};
  function loadTable(lg) {
    if (tableP[lg] && Date.now() - tableP[lg].at < 10 * 60000) return tableP[lg].p;
    var p = (fut.slow ? Promise.reject() : espnJSON(ESPN_T + lg + '/standings?lang=es&region=co').then(function (d) { var t = KinoraESPN.table(d); if (!t.rows.length) throw 0; return t; }))
      .catch(function () { return futBackup().then(function (d) { return (d.tables || {})[lg] || null; }); });
    tableP[lg] = { at: Date.now(), p: p };
    return p;
  }
  function loadSum(m, force) {
    var c = sumCache[m.id];
    if (c && !force && (m.st !== 'in' || Date.now() - c.at < 50000)) return c.p;
    var p = (fut.slow ? Promise.reject() : espnJSON(ESPN + m.lg + '/summary?event=' + encodeURIComponent(m.id) + '&lang=es&region=co').then(function (d) { return KinoraESPN.summary(d); }))
      .catch(function () { return futBackup().then(function (d) { return (d.sum || {})[m.id] || null; }); });
    sumCache[m.id] = { at: Date.now(), p: p };
    return p;
  }
  var leadP = {}, schedP = {};
  function loadLeaders(lg) {
    if (leadP[lg] && Date.now() - leadP[lg].at < 30 * 60000) return leadP[lg].p;
    var p = (fut.slow ? Promise.reject() : espnJSON(ESPN + lg + '/statistics?lang=es&region=co').then(function (d) { var l = KinoraESPN.leaders(d); if (!l.length) throw 0; return l; }))
      .catch(function () { return futBackup().then(function (d) { return (d.leaders || {})[lg] || []; }); });
    leadP[lg] = { at: Date.now(), p: p }; return p;
  }
  function loadSched(tid, lg) {
    var k = lg + tid;
    if (schedP[k] && Date.now() - schedP[k].at < 10 * 60000) return schedP[k].p;
    var p = (fut.slow ? Promise.reject() : espnJSON(ESPN + lg + '/teams/' + encodeURIComponent(tid) + '/schedule?lang=es&region=co').then(function (d) { return KinoraESPN.schedule(d); }))
      .catch(function () { return futBackup().then(function (d) { return ((d.scheds || {})[lg] || {})[tid] || []; }); })
      .then(function (l) { return l.slice().sort(function (a, b) { return a.at - b.at; }); });
    schedP[k] = { at: Date.now(), p: p }; return p;
  }
  // Jornada de cada partido: partidos jugados de cada equipo según la tabla + su orden en el calendario
  function roundsOf(t) {
    var pj = {}, out = {}; ((t && t.rows) || []).forEach(function (x) { pj[x.id] = x.pj; });
    var byTeam = {};
    (fut.m || []).forEach(function (m) { if (/POSTPONED|CANCEL/.test(m.name)) return; [m.h.id, m.a.id].forEach(function (id) { (byTeam[id] = byTeam[id] || []).push(m); }); });
    var est = {};
    Object.keys(byTeam).forEach(function (id) {
      if (pj[id] == null) return;
      var l = byTeam[id], played = l.filter(function (m) { return m.st === 'post'; }).length;
      l.forEach(function (m, k) { (est[m.id] = est[m.id] || []).push(pj[id] - played + k + 1); });
    });
    Object.keys(est).forEach(function (id) { out[id] = Math.max.apply(null, est[id]); });
    return out;
  }
  function formOf(teamId, lg) { // últimos 5 resultados del equipo en la liga, del más reciente al más antiguo
    return (fut.m || []).filter(function (m) { return m.lg === lg && m.st === 'post' && (m.h.id === teamId || m.a.id === teamId); }).slice(-5).reverse().map(function (m) {
      var me = m.h.id === teamId ? m.h : m.a, ot = m.h.id === teamId ? m.a : m.h;
      return { r: +me.g > +ot.g ? 'G' : +me.g < +ot.g ? 'P' : 'E', s: me.g + '-' + ot.g, o: ot.n };
    });
  }
  function formDots(l) { return '<span class="fdots">' + l.map(function (x) { return '<i class="f' + x.r + '" title="' + esc(x.s + ' vs ' + x.o) + '">' + x.r + '</i>'; }).join('') + '</span>'; }
  function refreshLive() { // mientras la agenda está abierta: marcadores cada minuto si hay partidos en juego o por empezar
    clearTimeout(fut.timer);
    if (current() !== 'futbol' || !fut.m) return;
    var soon = fut.m.filter(function (m) { return m.st === 'in' || (m.st === 'pre' && m.at - Date.now() < 15 * 60000 && Date.now() - m.at < 3 * 3600000); });
    if (!soon.length) return;
    fut.timer = setTimeout(function () {
      if (fut.slow) { loadFut(true).then(function () { if (current() === 'futbol' && $layer.hidden) { var y = window.scrollY; route(); setTimeout(function () { window.scrollTo(0, y); }, 60); } }); return; }
      var lgs = {}; soon.forEach(function (m) { lgs[m.lg] = 1; });
      Promise.all(Object.keys(lgs).map(function (id) { return espnMonth(lgById(id), ym(new Date())); })).then(function (r) {
        var upd = {}; [].concat.apply([], r.filter(Boolean)).forEach(function (m) { upd[m.id] = m; });
        fut.m = fut.m.map(function (m) { return upd[m.id] || m; });
        if (current() === 'futbol' && $layer.hidden) { var y = window.scrollY; route(); setTimeout(function () { window.scrollTo(0, y); }, 60); } else refreshLive();
      });
    }, fut.slow ? 600000 : 60000);
  }
  function myTeams() { S.teams = S.teams || {}; return S.teams[S.cur] || (S.teams[S.cur] = []); }
  function isMine(id) { return myTeams().some(function (t) { return t.id === id; }); }
  function mineIn(m) { return isMine(m.h.id) || isMine(m.a.id); }
  function toggleTeam(t) {
    var l = myTeams(), i = -1;
    l.forEach(function (x, k) { if (x.id === t.id) i = k; });
    if (i >= 0) l.splice(i, 1); else l.push({ id: t.id, n: t.n, logo: t.logo });
    save(); return i < 0;
  }
  function dayLabel(t) {
    var d = new Date(t), today = dstr(new Date()), s = dstr(d);
    if (s === today) return 'Hoy';
    if (s === dstr(new Date(Date.now() + 864e5))) return 'Mañana';
    if (s === dstr(new Date(Date.now() - 864e5))) return 'Ayer';
    var w = d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  function hm(t) { return new Date(t).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }).replace(/\s?a\.?\s?m\.?/i, ' a. m.').replace(/\s?p\.?\s?m\.?/i, ' p. m.'); }
  function crest(t, sz) {
    return '<span class="crest"' + (sz ? ' style="width:' + sz + 'px;height:' + sz + 'px"' : '') + '>' + (t.logo ? '<img src="' + esc(t.logo) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '<i>' + esc(initials(t.n)) + '</i></span>';
  }
  function statusOf(m) {
    if (m.st === 'in') return '<span class="mlive">' + (/HT|descanso|medio/i.test(m.det + m.name) ? 'Descanso' : esc(m.clock || 'En vivo')) + '</span>';
    if (m.st === 'post') return '<span class="mfin">' + (/PEN/.test(m.name) ? 'Final · penales' : /POSTPONED|CANCEL/.test(m.name) ? 'Aplazado' : 'Final') + '</span>';
    if (/POSTPONED|CANCEL/.test(m.name)) return '<span class="mfin">Aplazado</span>';
    return '<span class="mtime">' + esc(hm(m.at)) + '</span>';
  }
  function tvOf(m) { var lg = lgById(m.lg); return (lg ? lg.tv : []).map(function (k) { return TVW[k]; }); }
  function tvLine(m) {
    return tvOf(m).map(function (w) { return w.n + (w.app && owns(w.app) ? ' · lo tienes' : ''); }).join(' · ');
  }
  function matchRow(m) {
    var lg = lgById(m.lg), sc = m.st !== 'pre';
    var side = function (t) { return '<span class="mteam' + (sc && m.st === 'post' && t.win ? ' w' : '') + (isMine(t.id) ? ' mine' : '') + '">' + crest(t) + '<b>' + esc(t.n) + '</b>' + (sc ? '<em>' + esc(t.g) + '</em>' : '') + '</span>'; };
    return '<button class="match' + (m.st === 'in' ? ' on' : '') + '" data-act="match" data-id="' + esc(m.id) + '">' +
      '<span class="mstat">' + statusOf(m) + '</span><span class="mteams">' + side(m.h) + side(m.a) + '</span>' +
      '<span class="mmeta"><small>' + esc(lg && FUT_ON.length > 1 ? lg.n : m.venue || '') + '</small><small class="tv">' + esc(m.st === 'post' ? '' : tvLine(m)) + '</small></span></button>';
  }
  function mcard(m) { // tarjeta corta para el inicio
    var sc = m.st !== 'pre';
    return '<button class="mcard' + (m.st === 'in' ? ' on' : '') + '" data-act="match" data-id="' + esc(m.id) + '"><span class="mc-top">' + statusOf(m) + '<small>' + esc(m.st === 'pre' ? dayLabel(m.at) : (lgById(m.lg) || {}).n) + '</small></span>' +
      [m.h, m.a].map(function (t) { return '<span class="mteam' + (isMine(t.id) ? ' mine' : '') + '">' + crest(t, 22) + '<b>' + esc(t.n) + '</b>' + (sc ? '<em>' + esc(t.g) + '</em>' : '') + '</span>'; }).join('') +
      '<small class="tv">' + esc(m.st === 'post' ? (lgById(m.lg) || {}).n : tvOf(m).map(function (w) { return w.n; }).join(' · ')) + '</small></button>';
  }
  function futPick(all) { // lo que importa: en vivo, mis equipos, Colombia y lo grande de Europa, de hoy a 3 días
    var now = Date.now(), soon = all.filter(function (m) { return m.st === 'in' || (m.st === 'pre' && m.at - now < 3 * 864e5 && m.at > now - 3 * 3600000) || (m.st === 'post' && now - m.at < 12 * 3600000); });
    var w = function (m) { return (m.st === 'in' ? 0 : 10) + (mineIn(m) ? 0 : 5) + (/^(col|fifa|conmebol)/.test(m.lg) ? 0 : 2) + (m.st === 'post' ? 8 : 0); };
    return soon.sort(function (x, y) { return w(x) - w(y) || x.at - y.at; }).slice(0, 12);
  }
  function futRow() {
    if (!fut.m) return '';
    var l = futPick(fut.m);
    if (!l.length) return '';
    return '<section class="row"><div class="rh"><h2>' + (l.some(function (m) { return m.st === 'in'; }) ? '<span class="ldot"></span>' : '') + 'Fútbol</h2><a href="#futbol">Agenda</a></div><div class="tiles mcards">' + l.map(mcard).join('') + '</div></section>';
  }
  function futToday() { // aviso al abrir, una vez al día: partidos de hoy de mis equipos
    if (!fut.m || !myTeams().length) return;
    var today = dstr(new Date()), key = S.cur + today;
    var l = fut.m.filter(function (m) { return m.st === 'pre' && dstr(new Date(m.at)) === today && mineIn(m); });
    if (!l.length || S.lastFut === key) return;
    S.lastFut = key; persist();
    var m = l[0], t = isMine(m.h.id) ? m.h : m.a;
    setTimeout(function () { toast('Hoy juega ' + t.n + ' · ' + hm(m.at) + (tvOf(m)[0] ? ' por ' + tvOf(m)[0].n : '')); }, 2600);
  }
  function disneyBtn(label) { var a = appById('disney'); return '<a class="btn main" href="' + esc(DPLUS['eng.1'] || a.u) + '" target="_blank" rel="noopener">' + ic('play') + esc(label || 'Abrir Disney+') + '</a>'; }
  var GOALMODE = { mis: 'Avisos de gol: mis equipos', todos: 'Avisos de gol: toda la liga', no: 'Avisos de gol: apagados' };
  function hexA(c, a) { // color de ESPN (sin #) a rgba; gris si no hay
    var m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return 'rgba(120,110,130,' + a + ')';
    var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function artOf(id) { return ((fut.art || {})[id]) || {}; }
  function starImg(t, cls) { var st = artOf(t.id).star; return st && st.img ? '<img class="' + cls + '" loading="lazy" alt="" src="' + esc(st.img + (/\/cutout\//.test(st.img) ? '/medium' : '')) + '" onerror="this.remove()">' : ''; }
  function teamColor(t) { var c = (t.c || '').toLowerCase(); return /^(000000|ffffff|111111)$/.test(c) && t.c2 ? t.c2 : t.c; } // evita fondos negros o blancos
  function whenLine(m) {
    if (m.st === 'in') return '<span class="mlive">' + (/HT|descanso|medio/i.test(m.det + m.name) ? 'Descanso' : esc(m.clock || 'En vivo')) + '</span>';
    if (m.st === 'post') return '<span>' + (/POSTPONED|CANCEL/.test(m.name) ? 'Aplazado' : 'Final') + ' · ' + esc(new Date(m.at).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })) + '</span>';
    return '<span>' + esc(dayLabel(m.at)) + ' · ' + esc(hm(m.at)) + '</span>';
  }
  function mcard2(m, big) {
    var ch = teamColor(m.h), ca = teamColor(m.a), sc = m.st !== 'pre';
    var half = function (t, side) { return '<span class="dc-half ' + side + '" style="--tc:' + hexA(side === 'h' ? ch : ca, 1) + '">' + (starImg(t, 'dc-star') || '<span class="dc-big">' + crest(t, 96) + '</span>') + '<span class="dc-cr">' + crest(t, 30) + '</span></span>'; };
    var badge = m.st === 'in' ? '<span class="dc-badge live">En vivo · ' + esc(m.h.g + '-' + m.a.g) + '</span>' : m.st === 'post' ? '<span class="dc-badge fin">Final · ' + esc(m.h.g + '-' + m.a.g) + '</span>' : '<span class="dc-badge">Próximo</span>';
    var day = cap(new Date(m.at).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }));
    var when = m.st === 'pre' ? day + ' · ' + hm(m.at) : m.st === 'in' ? 'Minuto ' + (m.clock || '') : day;
    return '<button class="dc' + (big ? ' big' : '') + '" data-act="match" data-id="' + esc(m.id) + '" data-ambc="#' + esc(ch || ca || '2e1836') + '"><span class="dc-art">' + half(m.h, 'h') + half(m.a, 'a') +
      '<img class="dc-lg" alt="" src="' + PL_LOGO + '" loading="lazy" onerror="this.remove()">' + badge + ((S.dlinks || {})[m.id] ? '<span class="dc-dp">' + ic('play') + 'Disney+</span>' : '') + '</span>' +
      '<span class="dc-meta"><small>' + esc(when) + '</small><b>' + esc(m.h.full || m.h.n) + ' vs. ' + esc(m.a.full || m.a.n) + '</b><small>Premier League' + (sc && m.st === 'post' ? '' : ' · Disney+') + '</small></span></button>';
  }
  function featured(all, t) { // el partido destacado: en vivo, de tus equipos o el más importante que viene
    var rank = {}; ((t && t.rows) || []).forEach(function (x) { rank[x.id] = x.r; });
    var w = function (m) { return (rank[m.h.id] || 20) + (rank[m.a.id] || 20) - (mineIn(m) ? 30 : 0); };
    var live = all.filter(function (m) { return m.st === 'in'; }).sort(function (a, b) { return w(a) - w(b); });
    if (live.length) return live[0];
    var soon = all.filter(function (m) { return m.st === 'pre' && m.at - Date.now() < 7 * 864e5; });
    var firstDay = soon.length ? dstr(new Date(soon[0].at)) : '';
    var pool = soon.filter(function (m) { return mineIn(m); }); if (!pool.length) pool = soon.filter(function (m) { return dstr(new Date(m.at)) === firstDay; });
    return pool.sort(function (a, b) { return w(a) - w(b) || a.at - b.at; })[0] || all.filter(function (m) { return m.st === 'post'; }).slice(-1)[0];
  }
  function heroMatch(m, t) {
    var ch = teamColor(m.h), ca = teamColor(m.a), l = dlinkOf(m), rank = {};
    ((t && t.rows) || []).forEach(function (x) { rank[x.id] = x; });
    var side = function (tm) { var r = rank[tm.id]; return '<button class="fh-team" data-act="teampage" data-id="' + esc(tm.id) + '">' + crest(tm, 84) + '<b>' + esc(tm.n) + '</b><small>' + (r ? r.r + '.º · ' + r.pts + ' pts' : '') + '</small></button>'; };
    var mid = m.st === 'pre' ? '<b class="fh-time">' + esc(hm(m.at)) + '</b><small>' + esc(dayLabel(m.at)) + '</small><small class="fh-count">' + esc(untilText(m.at)) + '</small>'
      : '<b class="fh-score">' + esc(m.h.g) + ' – ' + esc(m.a.g) + '</b>' + whenLine(m);
    return '<section class="fhero dhero2" style="--c1:' + hexA(ch, .9) + ';--c2:' + hexA(ca, .9) + '">' +
      '<div class="fh-art" aria-hidden="true">' + starImg(m.h, 'fh-star h') + starImg(m.a, 'fh-star a') + '</div>' +
      '<div class="fh-in"><img class="fh-pl" alt="Premier League" src="' + PL_LOGO + '" onerror="this.remove()"><p class="fh-k">' + (m.st === 'in' ? '<span class="ldot"></span>En vivo' : m.st === 'post' ? 'Último partido' : 'Partido destacado') + '</p>' +
      '<div class="fh-row">' + side(m.h) + '<div class="fh-mid">' + mid + '</div>' + side(m.a) + '</div>' +
      '<div class="fh-acts"><a class="btn main" href="' + esc(l.u) + '" target="_blank" rel="noopener">' + ic('play') + (l.exact ? 'Ver el partido en Disney+' : 'Ver en Disney+') + '</a><button class="btn ghost" data-act="match" data-id="' + esc(m.id) + '">Ficha del partido</button></div></div></section>';
  }
  function cardRow(title, list, more, extra) {
    if (!list.length) return '';
    return '<section class="row"><div class="rh"><h2>' + title + '</h2>' + (extra || '') + (more ? '<a href="#futbol" data-act="ftab" data-t="' + more + '">Ver todo</a>' : '') + '</div><div class="track mtrack dtrack">' + list.map(function (m) { return mcard2(m); }).join('') + '</div></section>';
  }
  var GOALMODE = { mis: 'Avisos de gol: mis equipos', todos: 'Avisos de gol: toda la liga', no: 'Avisos de gol: apagados' };
  VIEWS.futbol = function () {
    var lg = futLeagues()[0], tab = fut.tab || 'inicio';
    return Promise.all([loadFut(), loadTable(lg.id), tab === 'goleadores' || tab === 'inicio' ? loadLeaders(lg.id).catch(function () { return []; }) : null, futBackup().then(function (d) { fut.art = (d.art || {}).t || fut.art || {}; })]).then(function (r) {
      var all = r[0], t = r[1], now = Date.now(), mine = myTeams(), g = fut.g === 'mis' && mine.length ? 'mis' : '';
      var tabs = '<div class="seg ftabs" role="tablist">' + [['inicio', 'Inicio'], ['partidos', 'Partidos'], ['tabla', 'Tabla'], ['goleadores', 'Goleadores']].map(function (x) { return '<button role="tab" data-act="ftab" data-t="' + x[0] + '"' + (tab === x[0] ? ' class="on" aria-selected="true"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
      var tools = '<div class="ftools pad"><button class="chip" data-act="teams">' + ic('star') + (mine.length ? 'Mis equipos (' + mine.length + ')' : 'Mis equipos') + '</button><button class="chip" data-act="goalmode">' + ic(S.goalAlerts === 'no' ? 'belloff' : 'bell') + esc(GOALMODE[S.goalAlerts || 'mis']) + '</button></div>';
      var rounds = roundsOf(t), nums = [];
      all.forEach(function (m) { var n = rounds[m.id]; if (n && nums.indexOf(n) < 0) nums.push(n); }); nums.sort(function (a, b) { return a - b; });
      var curR = nums.filter(function (n) { return all.some(function (m) { return rounds[m.id] === n && m.st !== 'post'; }); })[0] || nums[nums.length - 1];
      if (tab === 'inicio') {
        var f = featured(all, t), html = (f ? heroMatch(f, t) : '<div class="pad fhead"><h1>' + esc(lg.n) + '</h1></div>');
        setTimeout(function () { setAmb(hexRGB('#' + (f ? teamColor(f.h) || teamColor(f.a) : '38003c')) || AMB0); }, 0);
        var live = all.filter(function (m) { return m.st === 'in' || (m.st === 'pre' && m.at - now < 3 * 864e5); }).slice(0, 14);
        html += '<div class="dlift">' + cardRow('En vivo y próximos', live, 'partidos') + '</div>' + tabs;
        var mineNext = all.filter(function (m) { return mineIn(m) && m.st === 'pre' && m !== f; }).slice(0, 8);
        if (mine.length) html += cardRow('Tus equipos', mineNext);
        var nextR = nums[nums.indexOf(curR) + 1], jr = nextR ? all.filter(function (m) { return rounds[m.id] === nextR; }) : [];
        if (nextR) html += cardRow('Jornada ' + nextR, jr, 'partidos');
        html += cardRow('Resultados', all.filter(function (m) { return m.st === 'post' && now - m.at < 12 * 864e5; }).reverse().slice(0, 12), 'partidos');
        html += '<div class="fpanels pad">' + miniTable(t) + miniLeaders(r[2]) + '</div>';
        html += teamsRow(t, all);
        return html + tools + '<p class="note pad futnote">Horarios en tu hora local. Datos: ESPN' + (fut.slow ? ', actualizados cada hora' : '') + '.</p>';
      }
      var head = '<div class="pad fhead"><div><h1>' + esc(lg.n) + '</h1><p class="note">Todos los partidos se ven en Disney+ Premium (ESPN)</p></div></div>' + tabs;
      if (tab === 'tabla') return head + tableHTML(t, lg);
      if (tab === 'goleadores') return head + leadersHTML(r[2]);
      var html2 = head + tools, list = all.filter(function (m) { return !g || mineIn(m); });
      if (mine.length) html2 += '<div class="chips"><button class="chip' + (!g ? ' on' : '') + '" data-act="fg" data-g="">Todos</button><button class="chip' + (g ? ' on' : '') + '" data-act="fg" data-g="mis">' + ic('star') + 'Mis equipos</button></div>';
      var liveL = list.filter(function (m) { return m.st === 'in'; });
      if (liveL.length) html2 += '<section class="mday"><h3><span class="ldot"></span>En vivo ahora</h3><div class="mgrid">' + liveL.map(function (m) { return mcard2(m); }).join('') + '</div></section>';
      if (!nums.length) return html2 + dayBlocks(list.filter(function (m) { return m.st === 'pre' && m.at - now < 21 * 864e5; }).slice(0, 60));
      var R = fut.round && nums.indexOf(fut.round) >= 0 ? fut.round : curR, i = nums.indexOf(R);
      html2 += '<div class="rnav pad"><button class="btn round" data-act="fround" data-r="' + (nums[i - 1] || '') + '"' + (i > 0 ? '' : ' disabled') + ' aria-label="Jornada anterior">' + ic('prev') + '</button>' +
        '<div><b>Jornada ' + R + '</b><small>' + (R === curR ? 'Jornada actual' : R < curR ? 'Ya jugada' : 'Próxima') + '</small></div>' +
        '<button class="btn round" data-act="fround" data-r="' + (nums[i + 1] || '') + '"' + (i < nums.length - 1 ? '' : ' disabled') + ' aria-label="Jornada siguiente">' + ic('next') + '</button></div>';
      var inR = list.filter(function (m) { return rounds[m.id] === R && m.st !== 'in'; });
      html2 += inR.length ? dayBlocks(inR) : '<div class="empty">' + ic('ball') + '<h3>' + (g ? 'Tus equipos no juegan en esta jornada' : 'Sin partidos en esta jornada') + '</h3></div>';
      return html2 + '<p class="note pad futnote" style="margin-top:22px">Horarios en tu hora local. La jornada se calcula con los partidos jugados de cada equipo. Datos: ESPN' + (fut.slow ? ', actualizados cada hora' : '') + '.</p>';
    }).then(function (h) { setTimeout(refreshLive, 0); return h; });
  };
  function dayBlocks(list) {
    var html = '', day = '', block = '';
    list.forEach(function (m) {
      var d = dayLabel(m.at);
      if (d !== day) { if (block) html += block + '</div></section>'; day = d; block = '<section class="mday"><h3>' + esc(d) + '</h3><div class="mgrid">'; }
      block += mcard2(m);
    });
    return html + (block ? block + '</div></section>' : '');
  }
  function miniTable(t) {
    if (!t || !t.rows || !t.rows.length) return '';
    return '<div class="fpanel"><div class="rh" style="padding:0"><h2>Tabla</h2><a href="#futbol" data-act="ftab" data-t="tabla">Ver completa</a></div>' + t.rows.slice(0, 8).map(function (x) {
      return '<button class="mt-row' + (isMine(x.id) ? ' mine' : '') + '" data-act="teampage" data-id="' + esc(x.id) + '" style="--zc:' + esc(x.zc || 'transparent') + '"><span class="mt-r">' + x.r + '</span>' + crest({ n: x.n, logo: x.logo }, 26) + '<b>' + esc(x.n) + '</b><span class="mt-pj">' + x.pj + ' PJ</span><span class="mt-p">' + x.pts + '</span></button>';
    }).join('') + '</div>';
  }
  function logoOf(tid) { var l = ''; (fut.m || []).some(function (m) { return [m.h, m.a].some(function (x) { if (x.id === tid) { l = x.logo; return true; } }); }); return l; }
  function headshot(p) { return logoOf(p.tid); } // ESPN no publica fotos de jugadores de fútbol: se usa el escudo de su equipo
  function miniLeaders(L) {
    var gl = (L || []).filter(function (x) { return x.k === 'goles'; })[0];
    if (!gl || !gl.rows.length) return '';
    return '<div class="fpanel"><div class="rh" style="padding:0"><h2>Goleadores</h2><a href="#futbol" data-act="ftab" data-t="goleadores">Ver todos</a></div>' + gl.rows.slice(0, 5).map(function (p, i) {
      return '<button class="ml-row" data-act="teampage" data-id="' + esc(p.tid) + '"><span class="mt-r">' + (i + 1) + '</span><span class="ml-ph">' + (headshot(p) ? '<img loading="lazy" alt="" src="' + esc(headshot(p)) + '" onerror="this.remove()">' : '') + '<i>' + esc(initials(p.n)) + '</i></span><span class="ml-n"><b>' + esc(p.n) + '</b><small>' + esc(p.tn) + '</small></span><span class="mt-p">' + p.v + '</span></button>';
    }).join('') + '</div>';
  }
  function teamsRow(t, all) {
    if (!t || !t.rows || !t.rows.length) return '';
    var col = {}; (all || []).forEach(function (m) { [m.h, m.a].forEach(function (x) { if (x.c && !col[x.id]) col[x.id] = teamColor(x); }); });
    var rows = t.rows.slice().sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); });
    return '<section class="row"><div class="rh"><h2>Equipos</h2></div><div class="tiles teamt">' + rows.map(function (x) {
      return '<button class="teamtile" data-act="teampage" data-id="' + esc(x.id) + '" style="--tc:' + hexA(col[x.id], .9) + '">' + crest({ n: x.n, logo: x.logo }, 56) + '<b>' + esc(x.n) + '</b></button>';
    }).join('') + '</div></section>';
  }
  function leadersHTML(L) {
    if (!L || !L.length) return '<div class="empty">' + ic('ball') + '<h3>No se pudieron cargar los goleadores</h3><p>Revisa tu conexión e inténtalo de nuevo.</p></div>';
    return '<div class="leaders pad">' + L.map(function (x) {
      return '<div><h3>' + (x.k === 'goles' ? 'Goles' : 'Asistencias') + '</h3><ol>' + x.rows.map(function (r, i) {
        return '<li' + (isMine(r.tid) ? ' class="mine"' : '') + '><span class="lr">' + (i + 1) + '</span><span class="ml-ph">' + (headshot(r) ? '<img loading="lazy" alt="" src="' + esc(headshot(r)) + '" onerror="this.remove()">' : '') + '<i>' + esc(initials(r.n)) + '</i></span><button class="lp" data-act="teampage" data-id="' + esc(r.tid) + '"><b>' + esc(r.n) + '</b><small>' + esc(r.tn) + '</small></button><span class="lv">' + r.v + '<small>' + r.pj + ' PJ</small></span></li>';
      }).join('') + '</ol></div>';
    }).join('') + '</div><p class="note pad">Datos: ESPN.</p>';
  }
  function tableHTML(t, lg) {
    if (!t || !t.rows || !t.rows.length) return '<div class="empty">' + ic('ball') + '<h3>No se pudo cargar la tabla</h3><p>Revisa tu conexión e inténtalo de nuevo.</p></div>';
    var zones = [];
    var rows = t.rows.map(function (x) {
      if (x.z && !zones.some(function (z) { return z[0] === x.z; })) zones.push([x.z, x.zc]);
      return '<div class="trow' + (isMine(x.id) ? ' mine' : '') + '" style="--zc:' + esc(x.zc || 'transparent') + '"><span class="tr">' + x.r + '</span><button class="tt" data-act="teampage" data-id="' + esc(x.id) + '">' + crest({ n: x.n, logo: x.logo }, 24) + '<b>' + esc(x.n) + '</b></button>' +
        '<span>' + x.pj + '</span><span class="wide">' + x.g + '</span><span class="wide">' + x.e + '</span><span class="wide">' + x.p + '</span><span class="wide">' + x.gf + ':' + x.gc + '</span><span>' + (x.dg > 0 ? '+' : '') + x.dg + '</span><span class="tp">' + x.pts + '</span>' + formDots(formOf(x.id, lg.id)) + '</div>';
    }).join('');
    return '<div class="ltable pad"><div class="trow th"><span class="tr">#</span><span class="tt">Equipo</span><span>PJ</span><span class="wide">G</span><span class="wide">E</span><span class="wide">P</span><span class="wide">Goles</span><span>DG</span><span class="tp">Pts</span><span class="fdots">Últimos 5</span></div>' + rows + '</div>' +
      '<div class="pad zleg">' + zones.map(function (z) { return '<span><i style="background:' + esc(z[1]) + '"></i>' + esc(z[0]) + '</span>'; }).join('') + '</div>' +
      '<p class="note pad">' + esc(t.season ? 'Temporada ' + t.season : '') + ' · PJ jugados · DG diferencia de goles · Datos: ESPN.</p>';
  }
  function matchById(id) { return (fut.m || []).filter(function (m) { return m.id === id; })[0]; }
  var msheet = { id: null, tab: '', timer: 0 };
  function openMatch(id, keepTab) {
    var m = matchById(id); if (!m) return;
    clearTimeout(msheet.timer);
    if (!keepTab || msheet.id !== id) msheet.tab = '';
    msheet.id = id;
    var lg = lgById(m.lg), sc = m.st !== 'pre';
    var teamBtn = function (t) { return '<div class="tsel' + (isMine(t.id) ? ' on' : '') + '"><button class="tpage" data-act="teampage" data-id="' + esc(t.id) + '">' + crest(t, 56) + '<b>' + esc(t.full || t.n) + '</b></button>' + starBtn(t) + '</div>'; };
    var head = '<div class="msheet" style="--c1:' + hexA(teamColor(m.h), .6) + ';--c2:' + hexA(teamColor(m.a), .6) + '"><p class="mlg">' + esc(lg ? lg.n : '') + (m.note ? ' · ' + esc(m.note) : '') + '</p>' +
      '<div class="mvs">' + teamBtn(m.h) + '<div class="mscore">' + (sc ? '<b>' + esc(m.h.g) + ' – ' + esc(m.a.g) + '</b>' + statusOf(m) : '<b>' + esc(hm(m.at)) + '</b>') + '<small>' + esc(dayLabel(m.at)) + '</small></div>' + teamBtn(m.a) + '</div>' +
      '<div id="mbody"><p class="note center" style="margin-top:24px">Cargando el partido…</p></div></div>';
    if ($layer.hidden || !$layer.querySelector('.msheet')) openLayer(head); else { var y = $layer.scrollTop; openLayer(head); $layer.scrollTop = y; }
    Promise.all([loadSum(m, keepTab), loadTable(m.lg)]).then(function (r) {
      if (msheet.id !== id || $layer.hidden) return;
      var box = document.getElementById('mbody'); if (box) box.innerHTML = matchBody(m, r[0], r[1]);
      if (m.st === 'in') msheet.timer = setTimeout(function () { // en vivo: marcador y jugadas cada minuto
        if (msheet.id !== id || $layer.hidden) return;
        Promise.all([espnMonth(lg, ym(new Date(m.at))), null]).then(function (x) { (x[0] || []).forEach(function (u) { if (u.id === id) { var i = fut.m.indexOf(m); if (i >= 0) fut.m[i] = u; } }); openMatch(id, true); });
      }, 60000);
    });
  }
  /* ---------- Página de un equipo ---------- */
  function untilText(at) {
    var d = at - Date.now(); if (d <= 0) return 'Ya empezó';
    var h = Math.floor(d / 36e5), mi = Math.floor(d % 36e5 / 6e4);
    return 'Faltan ' + (h >= 48 ? Math.floor(h / 24) + ' días' : h >= 24 ? '1 día y ' + (h - 24) + ' h' : h ? h + ' h ' + mi + ' min' : mi + ' min');
  }
  function resOf(m, id) { var me = m.h.id === id ? m.h : m.a, ot = m.h.id === id ? m.a : m.h; return { r: +me.g > +ot.g ? 'G' : +me.g < +ot.g ? 'P' : 'E', me: me, ot: ot, home: m.h.id === id }; }
  function streakText(res) {
    if (!res.length) return '';
    var k = res[0].r, n = 0; while (n < res.length && res[n].r === k) n++;
    var unb = 0; while (unb < res.length && res[unb].r !== 'P') unb++;
    if (k === 'G' && n > 1) return n + ' victorias seguidas';
    if (unb >= 3) return 'Invicto en sus últimos ' + unb + ' partidos';
    if (k === 'P' && n > 1) return n + ' derrotas seguidas';
    if (k === 'E' && n > 1) return n + ' empates seguidos';
    return { G: 'Viene de ganar', E: 'Viene de empatar', P: 'Viene de perder' }[k];
  }
  function openTeamPage(id) {
    var lg = futLeagues()[0];
    openLayer('<div class="tpagebox"><p class="note center" style="margin-top:90px">Cargando el equipo…</p></div>');
    Promise.all([loadTable(lg.id), loadSched(id, lg.id), loadLeaders(lg.id), loadFut(), futBackup().then(function (d) { fut.art = (d.art || {}).t || fut.art || {}; })]).then(function (r) {
      if ($layer.hidden || !$layer.querySelector('.tpagebox')) return;
      var t = r[0], sch = r[1] || [], L = r[2] || [];
      var row = t && t.rows ? t.rows.filter(function (x) { return x.id === id; })[0] : null;
      var mine = function (m) { return m.h.id === id || m.a.id === id; };
      var any = (fut.m || []).filter(mine)[0] || sch.filter(mine)[0];
      var team = row ? { id: id, n: row.n, logo: row.logo } : any ? (any.h.id === id ? any.h : any.a) : { id: id, n: 'Equipo' };
      var past = (sch.length ? sch : fut.m || []).filter(function (m) { return mine(m) && m.st === 'post' && !/POSTPONED|CANCEL/.test(m.name || ''); }).slice(-10).reverse();
      var next = (fut.m || []).filter(function (m) { return mine(m) && m.st !== 'post'; }).slice(0, 6);
      var res = past.map(function (m) { return resOf(m, id); }), nx = next[0];
      var scorers = [];
      L.forEach(function (x) { x.rows.forEach(function (p) { if (p.tid === id) scorers.push({ k: x.k, n: p.n, v: p.v }); }); });
      var tcol = ''; (fut.m || []).forEach(function (m) { [m.h, m.a].forEach(function (x) { if (x.id === id && x.c && !tcol) tcol = teamColor(x); }); });
      var fan = (artOf(id).fan || [])[0];
      var html = '<div class="tpagebox"><div class="thead pad" style="--tc:' + hexA(tcol, .75) + (fan ? ';background-image:linear-gradient(90deg,' + hexA(tcol, .92) + ' 0%,rgba(16,12,20,.78) 55%,rgba(16,12,20,.3) 100%),url(\'' + esc(fan) + '\')' : '') + '">' + starImg(team, 'th-star') + crest(team, 84) + '<div><h1>' + esc(team.n) + '</h1><p class="note">' + (row ? row.r + '.º en la tabla · ' + row.pts + ' pts · ' + row.pj + ' PJ · ' + row.g + 'G ' + row.e + 'E ' + row.p + 'P' : esc(lg.n)) + '</p>' + starBtn(team) + '</div></div>';
      if (nx) {
        var ot = nx.h.id === id ? nx.a : nx.h;
        html += '<h3 class="pad mt">Próximo partido</h3><div class="pad"><button class="nextm" data-act="match" data-id="' + esc(nx.id) + '"><span class="nm-vs">' + crest(nx.h, 40) + '<b>' + esc(nx.h.n) + ' vs ' + esc(nx.a.n) + '</b>' + crest(nx.a, 40) + '</span>' +
          '<span class="nm-when">' + (nx.st === 'in' ? '<span class="mlive">En vivo · ' + esc(nx.clock || '') + '</span>' : esc(dayLabel(nx.at) + ' · ' + hm(nx.at)) + ' · <b>' + esc(untilText(nx.at)) + '</b>') + '</span>' +
          '<span class="note">' + (nx.h.id === id ? 'En casa' : 'De visita') + (nx.venue ? ' · ' + esc(nx.venue) : '') + ' · Disney+ Premium (ESPN)</span></button></div>';
      }
      if (res.length) html += '<h3 class="pad mt">Racha</h3><div class="pad streak"><b>' + esc(streakText(res)) + '</b>' + formDots(res.slice(0, 5).map(function (x) { return { r: x.r, s: x.me.g + '-' + x.ot.g, o: x.ot.n }; })) + '</div>';
      if (scorers.length) html += '<h3 class="pad mt">Goleadores y asistidores</h3><ul class="tscor pad">' + scorers.map(function (p) { return '<li><b>' + esc(p.n) + '</b><span>' + p.v + ' ' + (p.k === 'goles' ? (p.v === 1 ? 'gol' : 'goles') : (p.v === 1 ? 'asistencia' : 'asistencias')) + '</span></li>'; }).join('') + '</ul>';
      if (next.length > 1) html += '<section class="mday"><h3>Próximos partidos</h3>' + next.slice(1).map(matchRow).join('') + '</section>';
      if (past.length) html += '<section class="mday past"><h3>Últimos resultados</h3>' + past.map(function (m) {
        var x = resOf(m, id), known = matchById(m.id);
        return '<' + (known ? 'button data-act="match" data-id="' + esc(m.id) + '"' : 'div') + ' class="resl"><span class="rd">' + esc(new Date(m.at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })) + '</span><span class="ro">' + (x.home ? 'vs ' : 'en ') + crest(x.ot, 22) + esc(x.ot.n) + '</span><span class="rs">' + esc(x.me.g + '-' + x.ot.g) + '</span>' + formDots([{ r: x.r, s: '', o: '' }]) + '</' + (known ? 'button' : 'div') + '>';
      }).join('') + '</section>';
      html += '<p class="note pad">Datos: ESPN.</p></div>';
      openLayer(html);
    });
  }
  /* ---------- Avisos de gol (con Kinora abierta) ---------- */
  var goalSnap = {};
  function goalWatch() {
    setTimeout(goalWatch, 60000);
    var mode = S.goalAlerts || 'mis';
    if (mode === 'no' || !fut.m || fut.slow || document.hidden) return;
    var rel = fut.m.filter(function (m) { return (m.st === 'in' || (m.st === 'pre' && m.at - Date.now() < 10 * 60000 && Date.now() - m.at < 3 * 36e5)) && (mode === 'todos' || mineIn(m)); });
    if (!rel.length) return;
    var ids = {}, lgs = {}; rel.forEach(function (m) { ids[m.id] = 1; lgs[m.lg] = 1; });
    Promise.all(Object.keys(lgs).map(function (k) { return espnMonth(lgById(k), ym(new Date())); })).then(function (r) {
      [].concat.apply([], r.filter(Boolean)).forEach(function (u) {
        if (!ids[u.id]) return;
        var old = goalSnap[u.id];
        if (old) [['h', u.h], ['a', u.a]].forEach(function (x) {
          if ((+x[1].g || 0) > (+old[x[0]] || 0)) toast('⚽ ¡Gol de ' + x[1].n + '! ' + u.h.n + ' ' + u.h.g + '-' + u.a.g + ' ' + u.a.n + (u.clock ? ' (' + u.clock + ')' : ''));
        });
        goalSnap[u.id] = { h: u.h.g, a: u.a.g };
        var i = -1; fut.m.forEach(function (m, k) { if (m.id === u.id) i = k; }); if (i >= 0) fut.m[i] = u;
      });
    });
  }
  function starBtn(t) { return '<button class="tstar' + (isMine(t.id) ? ' on' : '') + '" data-act="team" data-id="' + esc(t.id) + '" data-n="' + esc(t.n) + '" data-logo="' + esc(t.logo || '') + '">' + ic('star') + (isMine(t.id) ? 'Tu equipo' : 'Seguir') + '</button>'; }
  // Enlace al partido en Disney+: el que pegó la familia, o la búsqueda de Disney+ con los dos equipos
  var DPLUS = { 'eng.1': 'https://www.disneyplus.com/browse/entity-a3ce980a-5767-4adb-a82b-7cea2ab09139' }; // página de la liga en Disney+ (partidos en vivo y próximos)
  var PL_LOGO = 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/23.png';
  function dlinkOf(m) { var u = (S.dlinks || {})[m.id]; return u ? { u: u, exact: true } : { u: DPLUS[m.lg] || 'https://www.disneyplus.com/', exact: false }; }
  function dplusBlock(m) {
    var l = dlinkOf(m), tv = /KinoraTV\//.test(navigator.userAgent);
    return '<h3 class="pad mt">Dónde verlo</h3><div class="pad wlist"><div class="acts"><a class="btn main" href="' + esc(l.u) + '" target="_blank" rel="noopener">' + ic('play') + (l.exact ? 'Ver el partido en Disney+' : 'Ver en Disney+') + '</a>' +
      (l.exact ? '' : tv ? '' : '<button class="btn" data-act="dlpaste" data-id="' + esc(m.id) + '">' + ic('plus') + 'Pegar enlace del partido</button>') + '</div>' +
      (l.exact ? '<p class="note">Este botón abre el partido directamente en Disney+. <button class="linkbtn" data-act="dlinkdel" data-id="' + esc(m.id) + '">Quitar enlace</button></p>'
        : '<p class="note">' + (tv ? 'Para abrir el partido directamente, pega su enlace desde Kinora en tu celular' + (S.sync ? '; llega solo a este TV.' : ' y conecta la nube para que llegue a este TV.')
          : 'El botón abre la Premier League en Disney+, donde este partido aparece en «En vivo y próximos». Para que abra directo la transmisión: en Disney+ abre el partido, toca <b>Compartir → Copiar enlace</b> y luego <b>Pegar enlace del partido</b>.' + (S.sync ? ' Le llega a toda la familia.' : '')) + '</p>' +
          '<form class="field" id="dlform" data-id="' + esc(m.id) + '" hidden><input id="dlin" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://www.disneyplus.com/browse/entity-…"><button class="btn acc">Guardar</button></form>') +
      '<p class="note">Todos los partidos de la Premier League se ven en Disney+ Premium (ESPN). El canal exacto no viene en los datos públicos.</p></div>';
  }
  function saveDlink(mid, du) {
    du = String(du || '').trim();
    if (!/^https:\/\/(www\.|apps\.)?disneyplus\.com\/\S+/i.test(du)) return false;
    S.dlinks[mid] = du; save(); toast('Listo: el botón abre este partido en Disney+'); openMatch(mid, true); return true;
  }
  var STAT_ROWS = [['possessionPct', 'Posesión', '%'], ['totalShots', 'Remates'], ['shotsOnTarget', 'Remates al arco'], ['wonCorners', 'Tiros de esquina'], ['foulsCommitted', 'Faltas'], ['yellowCards', 'Tarjetas amarillas'], ['redCards', 'Tarjetas rojas'], ['offsides', 'Fueras de juego'], ['saves', 'Atajadas'], ['accuratePasses', 'Pases completados'], ['passPct', 'Precisión de pase', 'pct']];
  function matchBody(m, d, t) {
    var tabs = m.st === 'pre' ? [['previa', 'Previa']] : [['resumen', 'Resumen'], ['alineaciones', 'Alineaciones'], ['estadisticas', 'Estadísticas'], ['minuto', 'Minuto a minuto']];
    if (d && d.lu && d.lu.some(function (l) { return l.pl.length; }) && m.st === 'pre') tabs.push(['alineaciones', 'Alineaciones']);
    var tab = msheet.tab && tabs.some(function (x) { return x[0] === msheet.tab; }) ? msheet.tab : tabs[0][0];
    var html = tabs.length > 1 ? '<div class="chips mtabs">' + tabs.map(function (x) { return '<button class="chip' + (x[0] === tab ? ' on' : '') + '" data-act="mtab" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' : '';
    var side = function (id) { return id === m.h.id ? 'h' : 'a'; };
    if (!d && tab !== 'previa') html += '<p class="note pad" style="margin-top:16px">ESPN todavía no tiene el detalle de este partido.</p>';
    else if (tab === 'resumen') {
      var ev = d.ev || [];
      html += ev.length ? '<div class="tline pad">' + ev.map(function (e) {
        if (/^(halftime|end-regular-time)/.test(e.t)) return '<div class="tsep">' + esc(e.t === 'halftime' ? 'Descanso' : 'Final del tiempo reglamentario') + '</div>';
        var icon = e.g ? '⚽' : /red/.test(e.t) ? '🟥' : /yellow/.test(e.t) ? '🟨' : /substitution/.test(e.t) ? '⇄' : '•';
        var who = /substitution/.test(e.t) ? '<b data-i="' + icon + '">' + esc(e.p[0] || '') + '</b><small>Sale ' + esc(e.p[1] || '') + '</small>' : '<b data-i="' + icon + '">' + esc(e.p[0] || e.tx) + '</b><small>' + esc(e.g ? (e.p[1] ? 'Asistencia de ' + e.p[1] : e.tx) : e.tx) + '</small>';
        return '<div class="tev ' + side(e.tm) + (e.g ? ' goal' : '') + '"><span class="tmin">' + esc(e.m) + '</span><span class="tic" aria-hidden="true">' + icon + '</span><span class="twho">' + who + '</span></div>';
      }).join('') + '</div>' : '<p class="note pad" style="margin-top:16px">Todavía no hay goles ni tarjetas.</p>';
      if (d.vd && d.vd.u && m.st === 'post') html += '<div class="pad mt"><a class="vlink" href="' + esc(d.vd.u) + '" target="_blank" rel="noopener">' + (d.vd.img ? '<img alt="" loading="lazy" src="' + esc(d.vd.img) + '">' : '') + '<span><small>Resumen en video · ESPN</small><b>' + esc(d.vd.h) + '</b></span></a></div>';
    } else if (tab === 'alineaciones') {
      html += '<div class="lineups pad">' + [m.h, m.a].map(function (tm) {
        var l = (d.lu || []).filter(function (x) { return x.id === tm.id; })[0];
        if (!l || !l.pl.length) return '<div><h4>' + esc(tm.n) + '</h4><p class="note">Sin alineación todavía.</p></div>';
        var xi = l.pl.filter(function (p) { return p.s; }).sort(function (a, b) { return a.fp - b.fp; }), bench = l.pl.filter(function (p) { return !p.s; });
        var li = function (p) { return '<li><span class="jn">' + esc(p.j) + '</span>' + esc(p.n) + '<small>' + esc(p.pos) + (p.o ? ' · salió' : '') + (p.i ? ' · entró' : '') + '</small></li>'; };
        return '<div><h4>' + esc(tm.n) + (l.f ? ' <small>' + esc(l.f) + '</small>' : '') + '</h4><ul>' + xi.map(li).join('') + '</ul>' + (bench.length ? '<h5>Suplentes</h5><ul class="bench">' + bench.map(li).join('') + '</ul>' : '') + '</div>';
      }).join('') + '</div>';
    } else if (tab === 'estadisticas') {
      var sh = ((d.st || []).filter(function (x) { return x.id === m.h.id; })[0] || {}).s || {}, sa = ((d.st || []).filter(function (x) { return x.id === m.a.id; })[0] || {}).s || {};
      var rowsS = STAT_ROWS.filter(function (r) { return sh[r[0]] != null && sa[r[0]] != null; }).map(function (r) {
        var a = parseFloat(sh[r[0]]) || 0, b = parseFloat(sa[r[0]]) || 0, fmt = function (v) { return r[2] === 'pct' ? Math.round(v * 100) + '%' : r[2] === '%' ? Math.round(v) + '%' : String(v); };
        var pa = a + b ? a / (a + b) * 100 : 50;
        return '<div class="srow"><div class="sv"><b class="' + (a > b ? 'hi' : '') + '">' + fmt(a) + '</b><span>' + esc(r[1]) + '</span><b class="' + (b > a ? 'hi' : '') + '">' + fmt(b) + '</b></div><div class="sbar"><i style="width:' + pa.toFixed(1) + '%"></i></div></div>';
      }).join('');
      html += rowsS ? '<div class="stats pad"><div class="sv sh"><b>' + esc(m.h.n) + '</b><span></span><b>' + esc(m.a.n) + '</b></div>' + rowsS + '</div>' : '<p class="note pad" style="margin-top:16px">Las estadísticas aparecen cuando empieza el partido.</p>';
    } else if (tab === 'minuto') {
      html += (d.cm || []).length ? '<ul class="mam pad">' + d.cm.map(function (c) { return '<li><span class="tmin">' + esc(c.m) + '</span><span>' + esc(c.x) + '</span></li>'; }).join('') + '</ul>' : '<p class="note pad" style="margin-top:16px">Sin relato todavía.</p>';
    } else { // previa
      html += '<h3 class="pad mt">Cómo llegan</h3><div class="pad prev">' + [m.h, m.a].map(function (tm) {
        var f = d && (d.fo || []).filter(function (x) { return x.id === tm.id; })[0], l = f ? f.r : formOf(tm.id, m.lg);
        var pos = t && t.rows ? t.rows.filter(function (x) { return x.id === tm.id; })[0] : null;
        return '<div class="prow">' + crest(tm, 28) + '<span class="pn"><b>' + esc(tm.n) + '</b><small>' + (pos ? pos.r + '.º en la tabla · ' + pos.pts + ' pts' : '') + '</small></span>' + formDots(l) + '</div>';
      }).join('') + '</div>';
      if (d && d.ve) html += '<p class="note pad">Estadio: ' + esc(d.ve) + '</p>';
    }
    if (m.st !== 'post') html += dplusBlock(m) + '<div class="pad">' + sendBtn('data-match="' + esc(m.id) + '"') + (window.KinoraAndroid ? '<button class="btn" data-act="livenotif" data-id="' + esc(m.id) + '" data-l="' + esc(m.h.n + ' vs ' + m.a.n) + '">⚽ Marcador en las notificaciones</button>' : '') + '</div>';
    if (m.st === 'pre') html += '<div class="pad mt"><button class="btn" data-act="mics" data-id="' + esc(m.id) + '">' + ic('cal') + 'Agregar a mi calendario</button></div>';
    return html;
  }
  function icsDownload(name, cal, ev) {
    var ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Kinora//ES\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:' + icsEscape(cal) + '\r\n' + ev.join('\r\n') + '\r\nEND:VCALENDAR\r\n';
    var url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function matchEvent(m) {
    var w = tvOf(m).map(function (x) { return x.n; }).join(' / '), lg = lgById(m.lg);
    return 'BEGIN:VEVENT\r\nUID:kinora-futbol-' + m.id + '@kinora\r\nDTSTAMP:' + icsDate(new Date()) + '\r\nDTSTART:' + icsDate(new Date(m.at)) + '\r\nDURATION:PT2H\r\nSUMMARY:' + icsEscape('⚽ ' + m.h.n + ' vs ' + m.a.n) +
      (m.venue ? '\r\nLOCATION:' + icsEscape(m.venue) : '') + '\r\nDESCRIPTION:' + icsEscape((lg ? lg.n + '. ' : '') + (w ? 'Dónde verlo: ' + w + ' (confírmalo).' : '')) +
      '\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:' + icsEscape(m.h.n + ' vs ' + m.a.n + ' empieza en 15 minutos') + '\r\nTRIGGER:-PT15M\r\nEND:VALARM\r\nEND:VEVENT';
  }
  function openTeams(tab) {
    tab = tab || FUT_ON[0];
    var mine = myTeams();
    var head = '<div class="pad"><h2 style="margin:18px 0 4px">Tus equipos</h2><p class="note" style="margin:0">Aparecen primero en el inicio y en la agenda, y te avisamos el día que juegan.</p></div>' +
      (mine.length ? '<div class="pad mt"><button class="btn sm" data-act="teamsics">' + ic('cal') + 'Sus partidos en mi calendario</button></div>' : '') +
      '<div class="chips">' + TEAM_LEAGUES.filter(function (t) { return FUT_ON.indexOf(t[0]) >= 0; }).map(function (t) { return '<button class="chip' + (tab === t[0] ? ' on' : '') + '" data-act="teamtab" data-t="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>';
    var grid = function (ts) { return '<div class="tgrid pad">' + ts.map(function (t) { return '<button class="tsel sm' + (isMine(t.id) ? ' on' : '') + '" data-act="team" data-id="' + esc(t.id) + '" data-n="' + esc(t.n) + '" data-logo="' + esc(t.logo) + '">' + crest(t, 40) + '<b>' + esc(t.n) + '</b></button>'; }).join('') + '</div>'; };
    if (tab === 'sel') { openLayer(head + grid([SELECCION]), 'sheet'); return; }
    openLayer(head + '<div class="pad note">Cargando equipos…</div>', 'sheet');
    var p = teamsCache[tab] || (teamsCache[tab] = fetch(ESPN + tab + '/teams?lang=es&region=co').then(function (r) { return r.json(); }).then(function (d) {
      return ((((d.sports || [])[0] || {}).leagues || [])[0] || {}).teams.map(function (x) { var t = x.team; return { id: String(t.id), n: t.shortDisplayName || t.displayName, logo: ((t.logos || [])[0] || {}).href || '' }; })
        .sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); });
    }).catch(function () { delete teamsCache[tab]; return loadFut().then(function () { return ((fut.teams || {})[tab] || []).slice().sort(function (a, b) { return a.n.localeCompare(b.n, 'es'); }); }); }));
    p.then(function (ts) {
      if ($layer.hidden || !$layer.querySelector('[data-act="teamtab"][data-t="' + tab + '"].on')) return;
      var y = $layer.scrollTop;
      openLayer(head + (ts.length ? grid(ts) : '<p class="pad note">No se pudieron cargar los equipos. Revisa tu conexión.</p>'), 'sheet');
      $layer.scrollTop = y;
    });
  }
  function teamsCalendar() {
    loadFut().then(function (all) {
      var l = all.filter(function (m) { return m.st === 'pre' && m.at > Date.now() && mineIn(m); });
      if (!l.length) { toast('Tus equipos no tienen partidos programados por ahora'); return; }
      icsDownload('kinora-mis-equipos.ics', 'Kinora · Mis equipos', l.map(matchEvent));
      toast(l.length + ' partidos listos: ábrelo y toca «Agregar todo»');
    });
  }

  /* ================= Detalle ================= */
  function openLayer(html, cls) {
    stopPreview();
    var was = !$layer.hidden;
    $layer.innerHTML = '<button class="x" data-act="close" aria-label="Cerrar">' + ic('x') + '</button><div class="' + (cls || 'sheet') + '" role="dialog" aria-modal="true">' + html + '</div>';
    $layer.hidden = false; $layer.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    if (!was) { pushed = false; try { history.pushState({ layer: 1 }, ''); pushed = true; } catch (e) {} }
  }
  var pushed = false, needRoute = false;
  function back() { if (pushed) { pushed = false; history.back(); } else closeLayer(); }
  function closeLayer() {
    voteEnd(); roomEnd();
    if ($layer.__amb) { document.documentElement.style.setProperty('--amb', $layer.__amb); $layer.__amb = ''; }
    $layer.hidden = true; $layer.innerHTML = ''; document.body.style.overflow = '';
    var f = document.querySelector('.kf'); if (f) f.focus({ preventScroll: true });
    if (needRoute) { needRoute = false; var y = window.scrollY; route(); setTimeout(function () { window.scrollTo(0, y); }, 80); }
    else if (current() === 'inicio') { var sl = document.getElementById('slides'); if (sl && sl.children.length) setTimeout(function () { playPreview(sl.children[Math.round(sl.scrollLeft / sl.clientWidth)]); }, 600); }
  }
  window.addEventListener('popstate', function () { pushed = false; if (!$layer.hidden) closeLayer(); });
  window.KinoraBack = function () {
    if (!$layer.hidden && S.onb) { back(); return true; }
    if (!S.onb && onbStep === 2) { document.querySelector('[data-act=onbdone]').click(); return true; } // Atrás en «¿Qué apps tienes?» también termina la bienvenida
    var h = current();
    if (h !== 'inicio') { location.hash = 'inicio'; return true; }
    return false;
  };

  function inList(it) { var l = myList(); for (var i = 0; i < l.length; i++) if (String(l[i].id) === String(it.id) && l[i].t === it.t && (l[i].s || 'tmdb') === it.s) return i; return -1; }
  function toggleList(it) {
    var l = myList(), i = inList(it);
    if (i >= 0) l.splice(i, 1); else l.unshift(slim(it));
    save(); toast(i >= 0 ? 'Quitado de Mi lista' : 'Guardado en Mi lista');
    return i < 0;
  }
  function remember(it) {
    var r = myRecent();
    for (var i = r.length - 1; i >= 0; i--) if (String(r[i].id) === String(it.id) && r[i].t === it.t) r.splice(i, 1);
    r.unshift(slim(it)); if (r.length > 20) r.length = 20; save();
  }

  var cur = null;
  function openDetail(s, id, t) {
    openLayer('<div class="sk" style="aspect-ratio:16/8;border-radius:0"></div><div class="dbody" style="margin-top:20px"><div class="sk" style="height:44px;width:60%"></div><div class="sk" style="height:18px;width:40%;margin-top:14px"></div></div>');
    var job = s === 'kin' ? (String(id).indexOf('ix-') === 0 ? ixLoad(filmById(id)).then(function () { return detailFilm(id); }) : Promise.resolve(detailFilm(id))) : s === 'tvm' ? detailTvm(id) : detailTmdb(id, t);
    var prevAmb = document.documentElement.style.getPropertyValue('--amb');
    $layer.__amb = prevAmb;
    job.then(function (html) {
      if ($layer.hidden) return;
      var dlg = $layer.querySelector('[role=dialog]'); dlg.innerHTML = html; dlg.classList.add('ambsheet');
      var hb = dlg.querySelector('.dhero'), m = hb && /url\(['"]?([^'")]+)/.exec(hb.style.backgroundImage);
      if (m) ambColor(m[1]).then(function (c) { if (c && !$layer.hidden) { dlg.style.setProperty('--amb', c.join(',')); setAmb(c); } });
      var more = document.getElementById('ixmore');
      if (more) { var fx = filmById(id), gk = ''; IAG.forEach(function (g) { if (g[0] && fx.g.indexOf(g[1]) >= 0 && !gk) gk = g[0]; });
        iaSearch({ g: gk, rows: 30 }).then(function (l) { if (document.body.contains(more)) more.innerHTML = row('Más clásicos' + (gk ? ' de ' + fx.g[0].toLowerCase() : ''), l.filter(function (x) { return x.id !== id; }).slice(0, 20).map(filmItem)); }).catch(function () {}); }
      loadEps(dlg);
      setTimeout(function () { var b = $layer.querySelector('.cta .btn'); if (b && !('ontouchstart' in window)) b.focus(); }, 30);
    }).catch(function (e) { if (!$layer.hidden) $layer.querySelector('[role=dialog]').innerHTML = '<div style="padding-top:70px">' + errBox(e) + '</div>'; });
  }
  function ctaHTML(it, best) {
    var a = best && appFor(best.name);
    var main = a ? '<a class="btn main" href="' + esc(openUrl(a, it.title)) + '" target="_blank" rel="noopener" data-wt="' + esc(it.title) + '"' + (it.dur ? ' data-dur="' + it.dur + '"' : '') + '>' + ic('play') + 'Ver en ' + esc(a.n) + '</a>'
      : best && best.link ? '<a class="btn main" href="' + esc(best.link) + '" target="_blank" rel="noopener">' + ic('play') + 'Ver en ' + esc(best.name) + '</a>'
      : '<a class="btn main" href="' + esc(jw(it.title)) + '" target="_blank" rel="noopener">' + ic('search') + 'Buscar dónde ver</a>';
    var has = inList(it) >= 0, fol = it.t === 'tv' ? followIdx(it) >= 0 : null;
    return '<div class="cta">' + main + (fol != null ? '<button class="btn follow' + (fol ? ' on' : '') + '" data-act="follow" aria-pressed="' + fol + '" aria-label="' + (fol ? 'Siguiendo' : 'Seguir') + '">' + ic('bell') + '<span>' + (fol ? 'Siguiendo' : 'Seguir') + '</span></button>' : '') + (it.trailer ? '<button class="btn" data-act="trailer" data-k="' + esc(it.trailer) + '">' + ic('film') + '<span>Tráiler</span></button>' : '') +
      sendBtn('data-s="' + it.s + '" data-id="' + esc(it.id) + '" data-t="' + it.t + '"') + (a ? '<button class="btn wtg" aria-label="Ver juntos" data-act="roomnew" data-wt="' + esc(it.title) + '" data-wa="' + esc(a.n) + '" data-wh="' + esc(openUrl(a, it.title)) + '">' + ic('vote') + '<span>Ver juntos</span></button>' : '') +
      '<button class="btn round" data-act="toggle" aria-label="' + (has ? 'Quitar de Mi lista' : 'Guardar en Mi lista') + '">' + ic(has ? 'check' : 'plus') + '</button>' +
      (navigator.share ? '<button class="btn round" data-act="share" aria-label="Compartir">' + ic('share') + '</button>' : '') + '</div>';
  }
  function headHTML(it, back, meta, extra) {
    return '<div class="dhero" style="background-image:url(\'' + esc(back || it.poster) + '\')"></div><div class="dbody"><div class="dtop">' + (it.poster ? '<img class="pst" alt="" src="' + esc(it.poster) + '">' : '') +
      '<div><h1>' + esc(it.title) + '</h1><div class="meta">' + meta.join('<span aria-hidden="true">·</span>') + '</div>' + (extra || '') + '</div></div>';
  }
  function detailFilm(id) {
    var f = filmById(id); if (!f) throw new Error('http404');
    var it = filmItem(f); it.g = f.g; cur = it; remember(it);
    var pg = progOf(id), res = pg && pg.t > 20 && pg.t / pg.d < 0.95;
    var meta = ['<span class="orig">' + (f.col === 'kin' ? 'KINORA' : f.col === 'bs' ? 'BLENDER STUDIO' : 'CLÁSICO') + '</span>', f.year, f.dur ? (f.col === 'bs' ? '≈ ' : '') + fmtMin(f.dur) : '', esc(f.age)].filter(Boolean).concat(f.g.slice(0, 2).map(esc));
    var bl = f.col === 'kin' ? ['Película completa', f.subs.length ? 'Subtítulos en español' : 'Sin diálogos', 'Sin anuncios']
      : f.col === 'bs' ? ['HD', 'Se ve aquí', 'Video oficial']
      : ['Película completa', 'Dominio público', f.g.indexOf('Cine mudo') >= 0 ? 'Cine mudo · intertítulos' : f.col === 'ix' ? 'Audio original' : 'Audio en inglés'];
    var badges = '<div class="badges">' + bl.map(function (b) { return '<span>' + b + '</span>'; }).join('') + '</div>' +
      (res ? '<div class="resume"><small>Te quedaste en ' + fmtClock(pg.t) + ' · quedan ' + fmtMin(pg.d - pg.t) + '</small><div><i style="width:' + Math.round(pg.t / pg.d * 100) + '%"></i></div></div>' : '');
    var has = inList(it) >= 0;
    var cta = '<div class="cta"><button class="btn main" data-act="playfilm" data-id="' + f.id + '">' + ic('play') + (res ? 'Continuar' : 'Reproducir') + '</button>' +
      (res ? '<button class="btn" data-act="playfilm" data-id="' + f.id + '" data-from="0">Desde el inicio</button>' : '') +
      '<button class="btn round" data-act="toggle" aria-label="' + (has ? 'Quitar de Mi lista' : 'Guardar en Mi lista') + '">' + ic(has ? 'check' : 'plus') + '</button></div>';
    return headHTML(it, it.back, meta, badges) + cta +
      '<div class="dcols"><div><h3>Sinopsis' + (f.col === 'ix' ? ' <small class="lang">en inglés</small>' : '') + '</h3><p class="ov">' + (f.tag ? '<b>' + esc(f.tag) + '</b> ' : '') + esc(f.ov || 'Sin sinopsis.') + '</p></div>' +
      '<div><h3>Ficha</h3>' + ficha(f) + '</div></div></div>' +
      (f.col === 'ix' ? '<div id="ixmore"></div>' : '') +
      (f.col === 'ix' ? '' : row(f.col === 'kin' ? 'Más películas en Kinora' : f.col === 'bs' ? 'Más cortos de Blender Studio' : 'Más clásicos', filmsOf(f.col).filter(function (x) { return x.id !== f.id; }).map(filmItem), f.col === 'bs' ? { card: { wide: true } } : null));
  }
  function ficha(f) {
    if (f.col === 'ia' || f.col === 'ix') return '<p class="ov" style="font-size:15px">' + (f.orig !== f.title ? 'Título original: ' + esc(f.orig) + '<br>' : '') + (f.dir ? 'Dirección: ' + esc(f.dir) + '<br>' : '') + 'Año: ' + esc(f.year || '—') + '</p>' +
      '<p class="note" style="margin-top:12px">Película de dominio público. Se reproduce desde el Internet Archive (archive.org), la biblioteca digital sin fines de lucro. Calidad de la época: imagen en definición estándar.</p>';
    if (f.col === 'bs') return '<p class="ov" style="font-size:15px">Dirección: ' + esc(f.dir) + '<br>Producción: Blender Studio</p>' +
      '<p class="note" style="margin-top:12px">© Blender Studio · blender.org, licencia Creative Commons Atribución (CC BY). Se reproduce dentro de Kinora con el video oficial del canal de Blender en YouTube; YouTube puede mostrar anuncios.</p>';
    return '<p class="ov" style="font-size:15px">Dirección: ' + esc(f.dir) + '<br>Producción: Blender Foundation<br>Audio: inglés' + (f.subs.length ? ' · Subtítulos: español, inglés' : '') + '</p>' +
      '<p class="note" style="margin-top:12px">© Blender Foundation · blender.org. Distribuida con licencia Creative Commons Atribución (CC BY). Se reproduce desde el Internet Archive (archive.org).</p>';
  }
  function fmtClock(s) { s = Math.floor(s); var m = Math.floor(s / 60); return m + ':' + ('0' + (s % 60)).slice(-2); }

  /* ---------- Reproducir película propia ---------- */
  var party = null;
  function stopParty() { if (party) { party.stop(); party = null; } }
  function partyOpts(f, join) { // botón «Ver juntos» del reproductor
    return {
      party: function (api) {
        var C = window.KinoraCloud, cfg = cloudCfg();
        if (!C || !cfg) { api.note('Para ver juntos, conecta la nube de Kinora en Perfil (gratis)'); return; }
        if (!party) { var code = C.rnd(8); party = C.together(api, { cfg: cfg, code: code, film: f.id, name: prof().name, host: true }); party.code = code; }
        var link = location.origin + location.pathname + '#juntos=' + C.pack({ u: cfg.u, k: cfg.k, c: party.code, f: f.id, t: Math.floor(api.v.currentTime), w: prof().name });
        shareLink(link, '¿Vemos «' + f.title + '» juntos en Kinora?', api.note);
      },
      onBeforeClose: stopParty,
      onOpen: join && cloudCfg() ? function (api) { party = window.KinoraCloud.together(api, { cfg: cloudCfg(), code: join.code, film: f.id, name: prof().name, host: false }); party.code = join.code; api.note('Entraste a la sala de ' + (join.who || 'tu familia')); } : null
    };
  }
  function ext(a, b) { for (var k in b) a[k] = b[k]; return a; }
  function shareLink(link, text, note) {
    if (navigator.share) { navigator.share({ title: 'Kinora', text: text, url: link }).catch(function () {}); return; }
    copyText(link).then(function () { (note || toast)('Enlace copiado: envíalo por WhatsApp o mensaje'); }, function () { prompt('Copia este enlace:', link); });
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, ko) {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); var r = false; try { r = document.execCommand('copy'); } catch (e) {} ta.remove(); r ? ok() : ko();
    });
  }
  function playFilm(id, from, join) {
    var f = filmById(id); if (!f || !window.KinoraPlayer) { toast('El reproductor no está disponible'); return; }
    stopParty();
    var pg = progOf(id);
    var start = from != null ? from : (pg && pg.t > 20 && pg.t / pg.d < 0.95 ? Math.max(0, pg.t - 3) : 0);
    var sib = filmsOf(f.col), nf = sib[(sib.indexOf(f) + 1) % sib.length] || FILMS[0];
    var nfi = filmItem(nf), done = function () { if ($layer.hidden && current() === 'inicio') route(); else if (!$layer.hidden && cur && cur.s === 'kin') openDetailRefresh(cur.id); };
    var onTime = function (t, d) { if (!d || !isFinite(d)) return; myProg()[f.id] = { t: t, d: d, at: Date.now() }; save(); };
    if (f.col === 'bs') { playYT(f, start, onTime, done); return; }
    if (f.col === 'ix') {
      if (!f.file) { ixLoad(f).then(function () { playFilm(id, from, join); }, function () { toast('Esta película no se puede reproducir aquí'); }); return; }
      var ixTime = function (t, d) { keepIx(f); onTime(t, d); };
      window.KinoraPlayer.open({ id: f.id, title: f.title, sub: [f.year, f.g[0]].filter(Boolean).join(' · '), dur: f.dur, src: iaUrl(f), back: filmItem(f).back, subs: [], intro: null, credits: (f.dur || 0) - 90 },
        ext({ start: start, onTime: ixTime, onClose: done }, partyOpts(f, join)));
      return;
    }
    if (f.col === 'ia') {
      window.KinoraPlayer.open({ id: f.id, title: f.title, sub: f.year + ' · ' + f.age + ' · ' + f.g[0], dur: f.dur, src: iaUrl(f), back: filmItem(f).back, subs: [], intro: null, credits: f.dur - 90 },
        ext({ start: start, next: { title: nf.title, back: nfi.back }, onTime: onTime, onNext: function () { playFilm(nf.id, 0); }, onClose: done }, partyOpts(f, join)));
      return;
    }
    var base = 'media/' + f.id + '/';
    window.KinoraPlayer.open({
      id: f.id, title: f.title, sub: f.year + ' · ' + f.age + ' · ' + f.g[0], dur: f.dur, src: iaUrl(f),
      poster: base + 'poster.jpg', back: base + 'back.jpg', intro: f.intro, credits: f.credits,
      subs: f.subs.map(function (x) { return { lang: x[0], label: x[1], src: base + 'sub-' + x[0] + '.txt' }; }),
      thumbs: f.thumbs ? { src: base + 'thumbs.jpg', w: 160, h: f.thumbs, cols: 10, every: 10, count: Math.ceil(f.dur / 10) } : null
    }, {
      start: start, party: partyOpts(f, join).party, onBeforeClose: stopParty, onOpen: partyOpts(f, join).onOpen,
      next: { title: nf.title, back: nfi.back },
      onTime: onTime,
      onNext: function () { playFilm(nf.id, 0); },
      onClose: done
    });
  }

  /* ---------- Reproductor para los videos oficiales de YouTube (Blender Studio y tráileres) ---------- */
  var ytApi = null;
  function ytReady() {
    if (!ytApi) ytApi = new Promise(function (ok, ko) {
      if (window.YT && window.YT.Player) return ok(window.YT);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); ok(window.YT); };
      var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.onerror = function () { ytApi = null; ko(); };
      document.head.appendChild(sc);
      setTimeout(function () { if (!(window.YT && window.YT.Player)) { ytApi = null; ko(); } }, 8000);
    });
    return ytApi;
  }
  function playYT(f, start, onTime, onClose) {
    var root = document.createElement('div'), timer = 0, pl = null, closed = false;
    root.className = 'kp ui kyt'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Reproduciendo ' + f.title);
    root.innerHTML = '<div class="kp-top"><button class="kp-b" data-k="close" aria-label="Volver">' + ic('prev') + '</button><div class="kp-ttl"><b>' + esc(f.title) + '</b><small>' + esc(f.year + ' · ' + COLNAME[f.col]) + '</small></div></div>' +
      '<div class="kyt-v"><div id="kyt"></div></div><div class="kp-spin" aria-hidden="true"></div>';
    document.body.appendChild(root); document.body.classList.add('kp-open'); window.KinoraPlayerOpen = true;
    function tick() { try { var t = pl.getCurrentTime(), d = pl.getDuration(); if (t > 0) onTime(t, d); } catch (e) {} }
    function close() {
      if (closed) return; closed = true; clearInterval(timer); if (pl) { tick(); try { pl.destroy(); } catch (e) {} }
      document.removeEventListener('keydown', key, true); root.remove(); document.body.classList.remove('kp-open'); window.KinoraPlayerOpen = false; onClose();
    }
    function key(e) { if (e.key === 'Escape' || e.keyCode === 8 || e.keyCode === 461 || e.keyCode === 10009 || e.key === 'GoBack') { e.preventDefault(); e.stopPropagation(); close(); } }
    document.addEventListener('keydown', key, true);
    root.querySelector('[data-k=close]').onclick = close;
    var vars = { autoplay: 1, start: Math.floor(start || 0), rel: 0, playsinline: 1, modestbranding: 1, hl: 'es', cc_lang_pref: 'es', fs: 1 };
    ytReady().then(function (YT) {
      if (closed) return;
      pl = new YT.Player('kyt', { videoId: f.yt, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', playerVars: vars, events: {
        onReady: function (e) { root.classList.add('ok'); try { e.target.playVideo(); } catch (x) {} timer = setInterval(tick, 5000); },
        onStateChange: function (e) { if (e.data === 0) { tick(); toast('Terminó «' + f.title + '»'); } }
      } });
    }, function () {
      if (closed) return; root.classList.add('ok');
      root.querySelector('#kyt').outerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(f.yt) + '?autoplay=1&rel=0&playsinline=1&start=' + vars.start + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="' + esc(f.title) + '"></iframe>';
    });
  }
  function openDetailRefresh(id) { var d = $layer.querySelector('[role=dialog]'); if (d) { d.innerHTML = detailFilm(id); } }

  function detailTvm(id) {
    return Promise.all([tvm('/shows/' + id + '?embed[]=cast&embed[]=seasons&embed[]=nextepisode'), backdrop({ s: 'tvm', id: id })]).then(function (r) {
      var d = r[0], it = fromTvm(d), emb = d._embedded || {};
      if (d.image) it.poster = d.image.medium;
      it.g = d.genres || [];
      cur = it; remember(it);
      var a = appFor(it.plat), meta = [];
      if (it.r) meta.push('<span class="star">★ ' + it.r.toFixed(1) + '</span>');
      if (it.y) meta.push(it.y + (d.ended ? '–' + year(d.ended) : ''));
      if (emb.seasons) meta.push(emb.seasons.length + (emb.seasons.length === 1 ? ' temporada' : ' temporadas'));
      (d.genres || []).slice(0, 2).forEach(function (g) { meta.push(esc(g)); });
      if (emb.nextepisode && emb.nextepisode.airdate < ymd(0)) emb.nextepisode = null;
      var nx = emb.nextepisode ? '<div class="next">' + ic('signal').replace('<svg', '<svg width="18" height="18"') + 'Nuevo episodio ' + esc(fmtDay(emb.nextepisode.airdate)) + ' · T' + emb.nextepisode.season + ' E' + emb.nextepisode.number + '</div>' : '';
      var best = it.plat ? { name: it.plat, link: d.officialSite } : null;
      var cast = (emb.cast || []).slice(0, 14).map(function (c) { return { name: c.person.name, role: c.character && c.character.name, img: c.person.image && c.person.image.medium }; });
      var seasons = (emb.seasons || []).filter(function (x) { return x.number; });
      return headHTML(it, r[1], meta, nx) + ctaHTML(it, best) +
        '<div class="dcols"><div><h3>Sinopsis</h3>' + (it.ov ? '<p class="ov" lang="en">' + esc(it.ov) + '</p><span class="lang">Sinopsis en inglés' + (S.key ? '' : ' · <a href="#perfil" data-act="close">Actívala en español</a>') + '</span>' : '<p class="note">Sin sinopsis.</p>') +
        castHTML(cast) + (seasons.length ? '<h3 style="margin-top:24px">Temporadas</h3><div class="seasons">' + seasons.map(function (x) { return '<span>T' + x.number + (x.episodeOrder ? ' <small>· ' + x.episodeOrder + ' ep</small>' : '') + '</span>'; }).join('') + '</div>' : '') + '</div>' +
        '<div><h3>Dónde ver</h3><div class="prov">' + (a ? '<div class="pgroup"><small>' + (owns(a.id) ? 'En tus apps' : 'Disponible en') + '</small><div class="plist">' + provBtn(a.n, null, a, owns(a.id), it.title) + '</div></div>'
          : it.plat ? '<div class="pgroup"><small>Canal original</small><div class="plist"><span class="pbtn"><i style="background:#444">' + esc(initials(it.plat)) + '</i>' + esc(it.plat) + '</span></div></div>' : '') +
        '<p class="note">La disponibilidad cambia por país. <a href="' + esc(jw(it.title)) + '" target="_blank" rel="noopener">Ver todas las opciones en JustWatch</a></p></div></div></div></div>' +
        '<div id="epsrow" data-tvm="' + esc(id) + '"></div>';
    });
  }
  function detailTmdb(id, t) {
    return Promise.all([
      tmdb('/' + t + '/' + id, { append_to_response: 'videos,credits,recommendations', include_video_language: 'es,en,null' }),
      tmdb('/' + t + '/' + id + '/watch/providers', { language: '' }),
      loadProviders()
    ]).then(function (r) {
      var d = r[0], wp = (r[1].results || {})[S.region] || {};
      var it = fromTmdb(d, t); it.g = (d.genres || []).map(function (x) { return x.name; }); it.dur = d.runtime || ((d.episode_run_time || [])[0]) || 0; cur = it; remember(it);
      var vids = ((d.videos && d.videos.results) || []).filter(function (v) { return v.site === 'YouTube' && /Trailer|Teaser/.test(v.type); });
      vids.sort(function (a, b) { return (b.iso_639_1 === 'es') - (a.iso_639_1 === 'es'); });
      if (vids[0]) it.trailer = vids[0].key;
      var meta = [];
      if (d.vote_average) meta.push('<span class="star">★ ' + d.vote_average.toFixed(1) + '</span>');
      if (it.y) meta.push(it.y);
      if (t === 'movie' && d.runtime) meta.push(Math.floor(d.runtime / 60) + ' h ' + (d.runtime % 60) + ' min');
      if (t === 'tv' && d.number_of_seasons) meta.push(d.number_of_seasons + (d.number_of_seasons === 1 ? ' temporada' : ' temporadas'));
      (d.genres || []).slice(0, 2).forEach(function (g) { meta.push(esc(g.name)); });
      var best = pickBest(wp);
      var cast = ((d.credits && d.credits.cast) || []).slice(0, 14).map(function (c) { return { name: c.name, role: c.character, img: c.profile_path && IMG + 'w185' + c.profile_path }; });
      return headHTML(it, it.back, meta) + ctaHTML(it, best ? { name: best.provider_name, link: wp.link } : null) +
        '<div class="dcols"><div><h3>Sinopsis</h3><p class="ov">' + (esc(d.overview) || '<span class="note">Sin sinopsis en español.</span>') + '</p>' + castHTML(cast) + '</div>' +
        '<div><h3>Dónde ver en ' + esc(regionName()) + '</h3>' + provHTML(wp, it.title) + '</div></div></div>' +
        (t === 'tv' && d.last_episode_to_air ? '<div id="epsrow" data-tmdb="' + esc(id) + '" data-sn="' + d.last_episode_to_air.season_number + '"></div>' : '') +
        row('Si te gustó, mira también', ((d.recommendations && d.recommendations.results) || []).map(function (x) { return fromTmdb(x, t); }));
    });
  }
  /* Capítulos de la temporada actual, con imagen (TVmaze o TMDB); cada uno abre la app donde está */
  function loadEps(dlg) {
    var box = dlg.querySelector('#epsrow'); if (!box || !cur) return;
    var it = cur, a = appFor(it.plat) || null, today = ymd(0), job;
    if (box.getAttribute('data-tvm')) job = tvm('/shows/' + box.getAttribute('data-tvm') + '/episodes').then(function (l) {
      var aired = l.filter(function (e) { return e.airdate && e.airdate <= today; }), sn = aired.length ? aired[aired.length - 1].season : (l[0] || {}).season;
      return { sn: sn, eps: l.filter(function (e) { return e.season === sn; }).map(function (e) { return { n: e.number, name: e.name, img: e.image && (e.image.medium || e.image.original), date: e.airdate, min: e.runtime }; }) };
    });
    else job = tmdb('/tv/' + box.getAttribute('data-tmdb') + '/season/' + box.getAttribute('data-sn')).then(function (d) {
      return { sn: d.season_number, eps: (d.episodes || []).map(function (e) { return { n: e.episode_number, name: e.name, img: e.still_path && IMG + 'w300' + e.still_path, date: e.air_date, min: e.runtime }; }) };
    });
    job.then(function (r) {
      if (!document.body.contains(box) || !r.eps.length) return;
      var href = a ? openUrl(a, it.title) : jw(it.title), last = '';
      r.eps.forEach(function (e) { if (e.date && e.date <= today) last = e.n; });
      box.innerHTML = '<section class="row"><div class="rh"><h2>Temporada ' + esc(r.sn) + '</h2></div><div class="track eps">' + r.eps.map(function (e) {
        var out = e.date && e.date > today, fresh = !out && e.date && (Date.now() - new Date(e.date + 'T12:00:00').getTime()) < 8 * 864e5;
        return '<a class="ep" href="' + esc(href) + '" target="_blank" rel="noopener"' + (e.img ? ' style="background-image:url(\'' + esc(e.img) + '\')"' : '') + '>' +
          '<span><b>E' + e.n + (e.name ? ' · ' + esc(e.name) : '') + '</b><small>' + (out ? 'Sale ' + esc(fmtDay(e.date)) : fresh ? 'Nuevo · ' + (e.min ? e.min + ' min' : '') : e.min ? e.min + ' min' : '') + (e.n === r.eps[r.eps.length - 1].n && !out ? ' · final de temporada' : '') + '</small></span>' + (e.n === last && fresh ? '<i class="epnew">NUEVO</i>' : '') + '</a>';
      }).join('') + '</div></section>';
    }).catch(function () {});
  }
  function castHTML(cast) {
    if (!cast.length) return '';
    return '<h3 style="margin-top:24px">Reparto</h3><div class="cast">' + cast.map(function (p) {
      return '<div>' + (p.img ? '<img loading="lazy" alt="" src="' + esc(p.img) + '">' : '<i>' + esc(initials(p.name)) + '</i>') + esc(p.name) + (p.role ? '<span>' + esc(p.role) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function provBtn(name, logo, a, mine, title) {
    var href = a ? openUrl(a, title) : jw(title);
    return '<a class="pbtn' + (mine ? ' mine' : '') + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + (logo ? '<img alt="" src="' + esc(logo) + '">' : '<i style="background:' + (a ? a.c : '#444') + '">' + esc(a ? a.k : initials(name)) + '</i>') +
      '<span>' + esc(name) + (mine ? '<em>La tienes</em>' : '') + '</span></a>';
  }
  function provHTML(wp, title) {
    var groups = [['flatrate', 'Incluido en suscripción'], ['free', 'Gratis'], ['ads', 'Gratis con anuncios'], ['rent', 'Alquiler'], ['buy', 'Compra']];
    var mineFlat = (wp.flatrate || []).some(function (p) { var a = appFor(p.provider_name); return a && owns(a.id); });
    var free = (wp.free || []).concat(wp.ads || []), out = '';
    if (!mineFlat && free.length) { // primero lo gratis: antes de pagar o alquilar
      groups = [groups[1], groups[2], groups[0], groups[3], groups[4]];
      out += '<div class="freeban">' + ic('check') + '<span><b>Gratis en ' + esc(free[0].provider_name.trim()) + '</b>No necesitas pagar ni alquilar para verla.</span></div>';
    }
    groups.forEach(function (g) {
      var ps = (wp[g[0]] || []).slice();
      if (!ps.length) return;
      ps.sort(function (x, y) { var ax = appFor(x.provider_name), ay = appFor(y.provider_name); return (ay && owns(ay.id)) - (ax && owns(ax.id)); });
      out += '<div class="pgroup"><small>' + g[1] + '</small><div class="plist">' + ps.map(function (p) {
        var a = appFor(p.provider_name);
        return provBtn(p.provider_name, IMG + 'w92' + p.logo_path, a, !!(a && owns(a.id) && g[0] !== 'rent' && g[0] !== 'buy'), title);
      }).join('') + '</div></div>';
    });
    if (!out) out = '<p class="note">No encontramos dónde está disponible en ' + esc(regionName()) + '.</p>';
    return '<div class="prov">' + out + '<p class="note"><a href="' + esc(wp.link || jw(title)) + '" target="_blank" rel="noopener">Ver todas las opciones</a> · Datos de JustWatch</p></div>';
  }
  function regionName() { for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i][0] === S.region) return REGIONS[i][1]; return S.region; }

  /* ================= Perfil y ajustes ================= */
  function appsGrid(filter) {
    return '<div class="apps">' + APPS.filter(filter || function () { return true; }).map(function (a) {
      return '<button type="button" class="app' + (owns(a.id) ? ' on' : '') + '" data-act="app" data-id="' + a.id + '" aria-pressed="' + owns(a.id) + '" style="background:' + a.c + '">' + (a.free ? '<small>Gratis</small>' : '') + esc(a.n) + '</button>';
    }).join('') + '</div>';
  }
  VIEWS.perfil = function () {
    if (isKid()) return '<div class="head"><h1>¿Quién está viendo?</h1></div><div class="form"><div class="box"><div class="profiles">' + // perfil infantil: solo cambiar de perfil (con PIN)
      S.profiles.map(function (x) { return '<button class="prof' + (x.id === S.cur ? ' on' : '') + '" data-act="prof" data-id="' + esc(x.id) + '"><span class="avatar" style="background:' + esc(x.color) + '">' + esc(initials(x.name)) + '</span>' + esc(x.name) + '</button>'; }).join('') + '</div></div></div>';
    return '<div class="head"><h1>Perfil</h1><p>' + (S.sync ? 'Sincronizado con los dispositivos de tu familia.' : 'Todo se guarda en este dispositivo.') + '</p></div><div class="form">' +
      '<div class="box"><h2>¿Quién está viendo?</h2><p>Cada persona tiene su propia lista.</p><div class="profiles">' +
      S.profiles.map(function (x) { return '<button class="prof' + (x.id === S.cur ? ' on' : '') + '" data-act="prof" data-id="' + esc(x.id) + '"><span class="avatar" style="background:' + esc(x.color) + '">' + esc(initials(x.name)) + '</span>' + esc(x.name) + '</button>'; }).join('') +
      '<button class="prof add" data-act="addprof"><span class="avatar">＋</span>Agregar</button></div>' +
      '<form id="profform" hidden style="margin-top:14px"><div class="field"><input id="profname" placeholder="Nombre" maxlength="20" autocomplete="off"><button class="btn acc">Crear perfil</button></div>' +
      '<label class="kidchk"><input type="checkbox" id="profkid" data-act="kidtoggle"> Perfil infantil <small>solo contenido para niños, sin En vivo ni Fútbol</small></label>' +
      '<div id="kidopts" hidden class="kidopts"><label>PIN para salir del perfil <input id="profpin" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="4 números" autocomplete="off"></label>' +
      '<label>Tiempo por día <select id="proflim"><option value="0">Sin límite</option><option value="30">30 min</option><option value="60" selected>1 hora</option><option value="90">1 h 30 min</option><option value="120">2 horas</option></select></label></div></form>' +
      kidAdmin() +
      (S.profiles.length > 1 && !isKid() ? '<p style="margin:12px 0 0"><button class="btn sm ghost" data-act="delprof">Borrar el perfil «' + esc(prof().name) + '»</button></p>' : '') + '</div>' +

      '<div class="box"><h2>Mis apps</h2><p>Toca las que tienes. Las destacamos, abrimos los títulos ahí y aparecen en tu inicio.</p>' + appsGrid() + '</div>' + androidBox() + pushBox() + usageBox() +

      ('<div class="box"><h2>Películas y «dónde ver» en español</h2>' + (S.key ? '<span class="status ok">' + ic('check').replace('<svg', '<svg width="16" height="16"') + ' Activado</span>' : '<span class="status">No activado</span>') +
      '<p>Kinora usa TMDB, la base de datos de cine más grande, gratuita para uso personal.</p>' +
      (S.key ? '' : '<details class="setup"><summary>Cómo conseguir la clave (2 minutos)</summary><ol class="steps"><li>Crea una cuenta gratis en <a href="https://www.themoviedb.org/signup" target="_blank" rel="noopener" style="color:var(--acc2)">themoviedb.org</a>.</li><li>Entra a <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener" style="color:var(--acc2)">Ajustes → API</a> y pide una clave de tipo «Personal».</li><li>Copia el «Token de acceso de lectura» y pégalo aquí.</li></ol></details>') +
      '<form class="field" id="keyform"><input id="keyin" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pega aquí tu clave de TMDB" value="' + esc(S.key) + '"><button class="btn acc">' + (S.key ? 'Actualizar' : 'Activar') + '</button></form></div>') +

      syncBox() +
      '<div class="box"><h2>Al abrir Kinora</h2><p>Elige quién va a ver y disfruta la intro con movimiento y sonido.</p><div class="chips" style="padding:0;margin-top:12px">' +
        '<button class="chip' + (S.intro !== false ? ' on' : '') + '" data-act="intro" aria-pressed="' + (S.intro !== false) + '">Intro al abrir</button>' +
        '<button class="chip' + (S.introSnd !== false ? ' on' : '') + '" data-act="introsnd" aria-pressed="' + (S.introSnd !== false) + '">Sonido de la intro</button>' +
        '<button class="chip" data-act="introtest">Ver la intro</button>' +
        (S.key ? '<button class="chip' + (S.heroVid !== false ? ' on' : '') + '" data-act="herovid" aria-pressed="' + (S.heroVid !== false) + '">Tráilers en la portada</button>' : '') +
        (tvLike() ? '<button class="chip' + (S.protector !== false ? ' on' : '') + '" data-act="protoggle" aria-pressed="' + (S.protector !== false) + '">Protector de pantalla</button><button class="chip" data-act="protest">Ver el protector</button>' : '') + '</div>' +
        '<p class="note" style="margin-top:10px">En iPhone, el sonido no se escucha si el teléfono está en silencio.</p></div>' +

      '<div class="box"><h2>País</h2><p>Define en qué apps aparece cada título.</p><div class="field"><select id="region" aria-label="País">' +
      REGIONS.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === S.region ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></div></div>' +

      '<div class="box"><h2>Compartir con mi familia</h2><p>Copia tu configuración (apps, clave y canales) y pégala en el celular o TV de otra persona. Las listas no se copian.</p>' +
      '<div class="acts"><button class="btn acc" data-act="export">Copiar configuración</button></div>' +
      '<form class="field" id="importform" style="margin-top:14px"><input id="importin" placeholder="Pega aquí una configuración" autocomplete="off"><button class="btn">Importar</button></form></div>' +

      '<div class="box"><h2>Listas de canales</h2><p>Agrega listas M3U solo de fuentes oficiales. Sus canales aparecen en «En vivo».</p>' +
      S.m3u.map(function (u, i) { return '<div class="field" style="margin-bottom:8px"><input readonly value="' + esc(u) + '" aria-label="Lista ' + (i + 1) + '"><button class="btn ghost" data-act="delm3u" data-i="' + i + '">Quitar</button></div>'; }).join('') +
      '<form class="field" id="m3uform"><input id="m3uin" type="url" placeholder="https://…/lista.m3u" autocomplete="off"><button class="btn">Agregar</button></form></div>' +

      '<p class="note">Series: TVmaze. Películas: TMDB (Kinora usa su API pero no está avalado por TMDB). Disponibilidad: JustWatch. Kinora no aloja ni reproduce contenido de pago: abre la app oficial.</p></div>';
  };
  VIEWS.perfil.skel = false;
  function syncBox() {
    if (!window.KinoraCloud) return '';
    var c = S.sync;
    if (c) return '<div class="box"><h2>Tus dispositivos</h2>' +
      (c.err ? '<span class="status err">No se pudo sincronizar' + (c.err === 'nosql' ? ': falta el paso 3 (código SQL)' : c.err === 'badkey' ? ': revisa la clave' : '') + '</span>'
        : '<span class="status ok">' + ic('check').replace('<svg', '<svg width="16" height="16"') + ' Sincronizado' + (c.ok ? ' ' + ago(c.ok) : '') + '</span>') +
      '<p>Perfiles, Mi lista, «Seguir viendo», tus apps y la clave de TMDB se comparten entre todos los dispositivos conectados.</p>' +
      '<div class="acts"><button class="btn acc" data-act="pairsend">' + ic('tv') + 'Conectar un TV</button><button class="btn" data-act="syncinvite">Invitar a otra casa</button><button class="btn" data-act="syncnow">Sincronizar ahora</button><button class="btn ghost" data-act="syncoff">Desconectar</button></div>' +
      '<p class="note" style="margin-top:10px">Envía el enlace de «Agregar otro dispositivo» solo a tu familia: con él se ven y editan sus perfiles y listas.</p></div>';
    if (/KinoraTV\//.test(navigator.userAgent)) return '<div class="box"><h2>Sincroniza tus dispositivos</h2><span class="status">No conectado</span>' + pairHTML(true) + '</div>';
    return '<div class="box"><h2>Sincroniza tus dispositivos</h2><span class="status">No conectado</span><p>¿Ya usas Kinora en otro dispositivo conectado?</p>' + pairHTML(false) +
      '<p>Empieza una película en el celular y termínala en el TV, con los mismos perfiles y listas en toda la familia. También activa «Ver juntos» y la votación en familia.</p>' +
      '<details class="setup"><summary>Conectar (10 minutos, gratis)</summary><p>Usa una base de datos gratuita de Supabase que solo es tuya.</p><ol class="steps"><li>Crea una cuenta gratis en <a href="https://supabase.com/dashboard/sign-up" target="_blank" rel="noopener" style="color:var(--acc2)">supabase.com</a> (puedes entrar con GitHub) y luego «New project». Elige la región São Paulo.</li>' +
      '<li>Abre <b>SQL Editor</b>, pega el código de abajo y toca <b>Run</b>.</li>' +
      '<li>En <b>Project Settings → API</b> (o «Connect»), copia la <b>Project URL</b> y la clave <b>anon</b> o <b>publishable</b>, y pégalas aquí.</li></ol>' +
      '<details><summary>Código SQL para el paso 2</summary><textarea class="syncsql" id="syncsql" readonly spellcheck="false">' + esc(window.KinoraCloud.SQL) + '</textarea><button class="btn sm" data-act="copysql" style="margin-top:8px">Copiar código</button></details>' +
      '<form id="syncform" style="margin-top:14px"><div class="field"><input id="syncu" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://xxxx.supabase.co"></div>' +
      '<div class="field"><input id="synck" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Clave anon o publishable"><button class="btn acc">Conectar</button></div></form>' +
      '<p class="note" style="margin-top:10px">¿Alguien de tu familia ya lo conectó? Pídele el enlace de «Agregar otro dispositivo» y ábrelo aquí.</p></details></div>';
  }

  /* ================= Bienvenida ================= */
  var onbStep = 1, BUILD = 41; // súbelo junto con la versión de sw.js
  function onboarding() {
    if (S.onbStep === 2) onbStep = 2; // ya dio su nombre en una visita anterior
    drawNav();
    var pips = '<div class="pips"><i class="on"></i><i' + (onbStep > 1 ? ' class="on"' : '') + '></i></div>';
    var body = onbStep === 1
      ? pips + '<h1>Todo lo que ves, <em>en un solo lugar.</em></h1><p>Series, películas y TV en vivo de todas tus apps. Te decimos qué hay nuevo y dónde verlo.</p>' +
        '<form id="onb1"><label class="sr" for="onbname">Tu nombre</label><div class="field"><input id="onbname" placeholder="¿Cómo te llamas?" maxlength="20" autocomplete="given-name" value="' + esc(S.profiles[0].name === 'Yo' ? '' : S.profiles[0].name) + '"></div><button class="btn acc">Continuar</button></form>'
      : /KinoraTV\//.test(navigator.userAgent) // en el TV el botón va arriba: se llega con el control aunque la lista sea larga
        ? pips + '<h1>¿Qué apps tienes?</h1><p>Marca las tuyas con el botón central y luego sube a «Empezar a ver». Puedes cambiarlas cuando quieras en Perfil.</p><button class="btn acc onbtop" data-act="onbdone">Empezar a ver</button>' + appsGrid()
        : pips + '<h1>¿Qué apps tienes?</h1><p>Toca las tuyas. Así sabremos dónde abrir cada título. Puedes cambiarlo cuando quieras.</p>' + appsGrid() + '<button class="btn acc" data-act="onbdone">Empezar a ver</button>';
    if (/KinoraTV\//.test(navigator.userAgent) && !S.sync && window.KinoraCloud) body = '<div class="onbpair"><b>¿Ya usas Kinora en tu celular?</b> Sáltate todo esto:' + pairHTML(true) + '</div>' + body;
    body += '<p class="note" style="margin-top:18px;text-align:center">Kinora · versión ' + BUILD + '</p>';
    openLayer('<div>' + (window.KinoraIntro ? window.KinoraIntro.logo('ki-onb') : '<img src="icons/icon.svg" width="44" height="44" alt="Kinora">') + body + '</div>', 'onb');
    var x = $layer.querySelector('.x'); if (x) x.remove();
    var n = document.getElementById('onbname'), tv = /KinoraTV\//.test(navigator.userAgent);
    if (n && !tv && !('ontouchstart' in window)) n.focus();
    if (tv && window.KinoraFocusFirst) setTimeout(function () { var first = $layer.querySelector(n ? '#onb1 button' : '.onbtop'); if (first) { first.classList.add('kf'); first.focus({ preventScroll: true }); } }, 50);
  }

  /* ---------- Kinora Mini (PC): ventana flotante que sigue contigo mientras ves en otra app ---------- */
  var mini = { win: null, timer: 0, tick: 0 }, homeFollows = [];
  function miniPip() { return !!window.documentPictureInPicture; }
  function miniOk() { return !/KinoraTV\//.test(navigator.userAgent) && window.innerWidth >= 900 && !('ontouchstart' in window); } // PC: flotante con Chrome o Edge; ventanita normal en los demás
  var MINI_CSS = 'body{margin:0;background:#120d16;color:#f7f1f8;font:14px/1.45 Inter,system-ui,sans-serif}' +
    '.hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#ffffff0c;font-weight:800}.hd img{width:18px}.hd span{margin-left:auto;font-weight:500;font-size:12px;color:#aaa}' +
    '.sc{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:linear-gradient(120deg,var(--c1,#2a2030),#1a1220 50%,var(--c2,#2a2030))}.sc img{width:42px;height:42px;object-fit:contain}.sc b{font-size:30px;font-weight:800}.sc small{display:block;text-align:center;font-weight:800;font-size:12px;color:#ff5a5f}' +
    '.bl{padding:10px 16px;border-bottom:1px solid #ffffff14}.bl small{display:block;color:#aaa;font-size:12px}.bl b{display:block;font-size:15px}.ev{color:#ddd;font-size:13px}' +
    '.bt{display:flex;gap:8px;padding:12px 16px}.bt button{flex:1;border:0;border-radius:99px;padding:9px;font:700 13px Inter,sans-serif;background:#ffffff1a;color:#fff;cursor:pointer}.bt button:first-child{background:#fff;color:#111}' +
    '.em{padding:18px 16px;color:#bbb}';
  function watchStart(a, link) {
    var dlg = link.closest('[role=dialog]'), t = link.getAttribute('data-wt') || (dlg && dlg.querySelector('h1') ? dlg.querySelector('h1').textContent : '') || '';
    S.watching = { app: a.n, t: t, at: Date.now(), dur: +link.getAttribute('data-dur') || 0, href: link.href }; persist();
    if (miniOk() && miniPip() && S.miniAuto !== false && !mini.win) openMini().catch(function () {}); // se abre sola solo donde puede flotar encima
    else if (mini.win) drawMini();
  }
  function openMini() {
    if (mini.win) { drawMini(); return Promise.resolve(); }
    var req = miniPip() ? documentPictureInPicture.requestWindow({ width: 340, height: 440 })
      : new Promise(function (ok, no) { var w = window.open('', 'kinoramini', 'width=340,height=460,menubar=no,toolbar=no,location=no'); if (w) ok(w); else no(new Error('popup')); });
    return req.then(function (w) {
      mini.win = w;
      if (miniPip()) { var st = w.document.createElement('style'); st.textContent = MINI_CSS; w.document.head.appendChild(st); w.document.title = 'Kinora Mini'; w.document.body.innerHTML = '<div id="m"></div>'; }
      else { w.document.open(); w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Kinora Mini</title><style>' + MINI_CSS + '</style></head><body><div id="m"></div></body></html>'); w.document.close(); } // una ventana vacía no carga imágenes hasta tener documento propio
      w.document.addEventListener('click', function (e) {
        var b = e.target.closest('[data-m]'); if (!b) return;
        var k = b.getAttribute('data-m');
        if (k === 'back') { window.focus(); } else if (k === 'close') w.close();
        else if (k === 'match') { window.focus(); openMatch(b.getAttribute('data-id')); }
      });
      w.addEventListener('pagehide', function () { mini.win = null; clearInterval(mini.timer); });
      if (!miniPip()) w.addEventListener('beforeunload', function () { mini.win = null; clearInterval(mini.timer); });
      drawMini(); mini.timer = setInterval(drawMini, 30000);
    });
  }
  function drawMini() {
    if (!mini.win) return;
    var box = mini.win.document.getElementById('m'); if (!box) return;
    if (++mini.tick % 2 === 0 && (fut.m || []).some(function (m) { return m.st === 'in'; })) loadFut(true); // marcador al día
    var live = (fut.m || []).filter(function (m) { return m.st === 'in'; }).sort(function (a, b) { return mineIn(b) - mineIn(a); })[0];
    var w = S.watching && Date.now() - S.watching.at < 6 * 36e5 ? S.watching : null;
    var nxt = agendaItems(homeFollows).filter(function (x) { return x.at > Date.now() && (!w || x.t !== w.t); })[0];
    var h = '<div class="hd"><img src="' + new URL('icons/mark.svg', location.href).href + '" alt="">Kinora Mini<span>' + (miniPip() ? 'siempre encima' : 'Kinora') + '</span></div>';
    if (live) {
      var sum = sumCache[live.id], ev = '';
      h += '<div class="sc" style="--c1:' + hexA(teamColor(live.h), .7) + ';--c2:' + hexA(teamColor(live.a), .7) + '" data-m="match" data-id="' + esc(live.id) + '"><img src="' + esc(live.h.logo) + '" alt=""><div><b>' + esc(live.h.g + ' – ' + live.a.g) + '</b><small>EN VIVO · ' + esc(live.clock || '') + '</small></div><img src="' + esc(live.a.logo) + '" alt=""></div>';
      if (sum) sum.p.then(function (d) { var g = d && (d.ev || []).filter(function (e) { return e.g; }).slice(-1)[0]; var el = mini.win && mini.win.document.getElementById('mev'); if (g && el) el.textContent = '⚽ ' + (g.p[0] || '') + ' ' + g.m + (g.p[1] ? ' · asistencia de ' + g.p[1] : ''); });
      else loadSum(live);
      h += '<div class="bl ev" id="mev">' + esc(live.h.n + ' vs ' + live.a.n) + '</div>';
    }
    if (w) {
      var endTxt = w.dur ? ' · termina ≈ ' + hm(w.at + w.dur * 6e4) : '';
      h += '<div class="bl"><small>Estás viendo</small><b>' + esc(w.t || 'Algo en ' + w.app) + '</b><small>' + esc(w.app) + ' · desde las ' + esc(hm(w.at)) + esc(endTxt) + '</small></div>';
    }
    if (nxt) h += '<div class="bl"><small>Luego</small><b>' + esc(nxt.t) + '</b><small>' + esc((dstr(new Date(nxt.at)) === dstr(new Date()) ? 'Hoy ' : cap(fmtDay(dstr(new Date(nxt.at)))) + ' ') + hm(nxt.at)) + (nxt.app ? ' · ' + esc(nxt.app) : '') + '</small></div>';
    if (!live && !w && !nxt) h += '<p class="em">Cuando abras algo desde Kinora o haya un partido de tus equipos, aparece aquí.</p>';
    h += '<div class="bt"><button data-m="back">Volver a Kinora</button><button data-m="close">Cerrar</button></div>';
    box.innerHTML = h;
  }
  /* ---------- Protector de pantalla vivo: reloj, clima, arte en movimiento, marcadores y agenda ---------- */
  var prot = { el: null, slides: [], i: 0, t1: 0, t2: 0, t3: 0, since: 0, wx: null, wxAt: 0 };
  var WX = { 0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️', 51: '🌦️', 53: '🌦️', 55: '🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️', 80: '🌦️', 81: '🌧️', 82: '⛈️', 95: '⛈️', 96: '⛈️', 99: '⛈️' };
  function tvLike() { return /KinoraTV\/|SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast/i.test(navigator.userAgent); }
  function weather() { // Open-Meteo, gratis y sin clave; Bogotá mientras no haya otra ciudad
    if (prot.wx && Date.now() - prot.wxAt < 30 * 6e4) return Promise.resolve(prot.wx);
    return fetch('https://api.open-meteo.com/v1/forecast?latitude=4.711&longitude=-74.072&current=temperature_2m,weather_code&timezone=America%2FBogota')
      .then(function (r) { return r.json(); }).then(function (d) { prot.wxAt = Date.now(); return (prot.wx = { t: Math.round(d.current.temperature_2m), i: WX[d.current.weather_code] || '🌡️' }); }).catch(function () { return prot.wx; });
  }
  function protSlides() { // arte de tus series, de lo que sale hoy y de Kinora
    var out = [], seen = {};
    function add(img, title, why) { if (img && !seen[img] && out.length < 12) { seen[img] = 1; out.push({ img: img, t: title, why: why }); } }
    var jobs = (homeFollows || []).slice(0, 4).map(function (o) { return backdrop(o.it).then(function (b) { add(b, o.it.title, o.label || 'Una de tus series'); }, function () {}); });
    jobs.push((S.key ? tmdb('/trending/all/day').then(function (d) { (d.results || []).filter(function (x) { return x.backdrop_path && x.media_type !== 'person'; }).slice(0, 6).forEach(function (x) { add(IMG + 'w1280' + x.backdrop_path, x.title || x.name, 'Tendencia hoy'); }); })
      : freshShows().then(function (l) { return Promise.all(l.slice(0, 5).map(function (x) { return backdrop(x).then(function (b) { add(b, x.title, 'Capítulo nuevo esta semana'); }); })); })).catch(function () {}));
    return Promise.all(jobs).then(function () { filmsOf('kin').forEach(function (f) { var it = filmItem(f); add(it.back, it.title, 'Película completa en Kinora'); }); return out; });
  }
  function protDraw() {
    if (!prot.el) return;
    var now = new Date(), live = (fut.m || []).filter(function (m) { return m.st === 'in'; }).sort(function (a, b) { return mineIn(b) - mineIn(a); }).slice(0, 2);
    var nxt = agendaItems(homeFollows).filter(function (x) { return x.at > Date.now(); }).slice(0, 2);
    prot.el.querySelector('.pt-clock').innerHTML = esc(now.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }).replace(/\s?a\.?\s?m\.?/i, '').replace(/\s?p\.?\s?m\.?/i, '')) +
      '<small>' + esc(cap(now.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }))) + (prot.wx ? ' · ' + prot.wx.i + ' ' + prot.wx.t + '° Bogotá' : '') + '</small>';
    prot.el.querySelector('.pt-side').innerHTML = live.map(function (m) {
      return '<div class="pt-score"><img src="' + esc(m.h.logo) + '" alt=""><b>' + esc(m.h.g + ' – ' + m.a.g) + '</b><img src="' + esc(m.a.logo) + '" alt=""><em>' + esc(m.clock || 'En vivo') + '</em></div>';
    }).join('') + (nxt.length ? '<div class="pt-agenda">' + nxt.map(function (x) { return '<span><b>' + esc(hm(x.at)) + '</b> ' + esc(x.t) + '</span>'; }).join('') + '</div>' : '');
  }
  function protShow(i) {
    if (!prot.el || !prot.slides.length) return;
    var sl = prot.slides[i % prot.slides.length], layer = document.createElement('div');
    layer.className = 'pt-img'; layer.style.backgroundImage = "url('" + sl.img.replace(/'/g, '%27') + "')";
    var box = prot.el.querySelector('.pt-imgs'); box.appendChild(layer);
    requestAnimationFrame(function () { layer.classList.add('on'); });
    setTimeout(function () { while (box.children.length > 1) box.removeChild(box.firstChild); }, 2600);
    prot.el.querySelector('.pt-what').innerHTML = '<b>' + esc(sl.t || '') + '</b><small>' + esc(sl.why || '') + '</small>';
    ambColor(sl.img).then(function (c) { if (c && prot.el) prot.el.style.setProperty('--amb', c.join(',')); });
  }
  function protectorOn(dream) {
    if (prot.el) return;
    stopPreview();
    var el = prot.el = document.createElement('div'); el.className = 'protector'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="pt-imgs"></div><div class="pt-veil"></div><img class="pt-logo" src="icons/mark.svg" alt=""><div class="pt-clock"></div><div class="pt-what"></div><div class="pt-side"></div>' + (dream ? '' : '<p class="pt-hint">Presiona cualquier botón para volver</p>');
    document.body.appendChild(el); document.body.classList.add('protector-on'); prot.since = Date.now();
    weather().then(protDraw); protDraw();
    protSlides().then(function (l) { prot.slides = l; prot.i = 0; protShow(0); });
    prot.t1 = setInterval(function () { prot.i++; protShow(prot.i); }, 20000);
    prot.t2 = setInterval(function () {
      protDraw();
      if ((fut.m || []).some(function (m) { return m.st === 'in'; })) loadFut(true).then(protDraw);
      if (!dream && Date.now() - prot.since > 2 * 36e5) protectorOff(); // después de 2 h deja que el TV se apague solo
    }, 30000);
  }
  function protectorOff() {
    if (!prot.el) return;
    clearInterval(prot.t1); clearInterval(prot.t2);
    prot.el.remove(); prot.el = null; document.body.classList.remove('protector-on');
  }
  window.KinoraProtector = function (on) { if (on) protectorOn(true); else protectorOff(); };
  // En el TV: tras 5 minutos sin tocar el control y sin video, aparece el protector
  (function () {
    var last = Date.now();
    function wake(e) {
      last = Date.now();
      if (prot.el && location.hash !== '#protector') { if (e && e.type === 'keydown') { e.preventDefault(); e.stopPropagation(); } protectorOff(); }
    }
    ['keydown', 'pointerdown', 'touchstart', 'wheel'].forEach(function (ev) { document.addEventListener(ev, wake, true); });
    setInterval(function () {
      if (!tvLike() || prot.el || S.protector === false || !S.onb) return;
      var playing = [].some.call(document.querySelectorAll('video'), function (v) { return !v.paused && !v.ended; }) || document.querySelector('.ytlive') || window.KinoraPlayerOpen || document.querySelector('.hvid');
      if (playing) { last = Date.now(); return; }
      if (Date.now() - last > 5 * 6e4) protectorOn(false);
    }, 15000);
  })();
  /* ---------- ¿Seguimos?: al volver de la app donde estabas viendo ---------- */
  var wbShown = 0;
  function welcomeBack(mins, soft) {
    var w = S.watching;
    if (!w || Date.now() - w.at > 6 * 36e5 || !S.onb || prot.el) return;
    if (Date.now() - wbShown < 8000) return; // ya lo mostró el otro aviso (app del TV o la página)
    wbShown = Date.now();
    var live = (fut.m || []).filter(function (m) { return m.st === 'in' && mineIn(m); })[0];
    var nxt = agendaItems(homeFollows).filter(function (x) { return x.at > Date.now() && x.t !== w.t; })[0];
    var acts = '<a class="btn main" href="' + esc(w.href || '#') + '" target="_blank" rel="noopener">' + ic('play') + 'Volver a ' + esc(w.app) + '</a>' +
      '<button class="btn" data-act="tonight">' + ic('spark') + 'Ver otra cosa</button>' +
      (live ? '<button class="btn" data-act="match" data-id="' + esc(live.id) + '">⚽ ' + esc(live.h.n + ' ' + live.h.g + '-' + live.a.g + ' ' + live.a.n) + '</button>' : '');
    var body = '<p class="wb-k">¿Seguimos?</p><h2>' + esc(w.t || 'Lo que veías en ' + w.app) + '</h2><p class="note">' + esc(w.app) + ' · ' + (mins < 1 ? 'hace un momento' : 'hace ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min')) + '</p>' +
      (nxt ? '<p class="wb-next">Luego: <b>' + esc(nxt.t) + '</b> · ' + esc(hm(nxt.at)) + (nxt.app ? ' · ' + esc(nxt.app) : '') + '</p>' : '') + '<div class="acts">' + acts + '</div>';
    if (soft) { // celular o PC: una tarjeta abajo que se cierra sola
      var old = document.querySelector('.wbcard'); if (old) old.remove();
      var c = document.createElement('div'); c.className = 'wbcard'; c.innerHTML = '<button class="x" data-act="wbclose" aria-label="Cerrar">' + ic('x') + '</button>' + body;
      document.body.appendChild(c); setTimeout(function () { if (c.parentNode) c.remove(); }, 20000);
    } else { openLayer('<div class="welcome">' + body + '</div>', 'sheet wbsheet'); setTimeout(function () { var b = $layer.querySelector('.welcome .btn'); if (b) { b.classList.add('kf'); b.focus({ preventScroll: true }); } }, 60); }
  }
  window.KinoraWelcomeBack = function (mins) { welcomeBack(mins < 1 ? 0 : Math.round(mins), false); };
  (function () { // en el celular y el PC: al volver a Kinora después de abrir algo en otra app
    var hiddenAt = 0;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (S.watching && Date.now() - S.watching.at < 15000) hiddenAt = Date.now(); return; }
      var away = hiddenAt ? Date.now() - hiddenAt : 0, tv = /KinoraTV\//.test(navigator.userAgent);
      // TV: también sirve sin la app 1.3 (la página nota que volviste); celular y PC: tarjeta tras 3 min fuera
      if (away > (tv ? 15000 : 3 * 6e4)) { var m = away / 6e4; setTimeout(function () { welcomeBack(m < 1 ? 0 : Math.round(m), !tv); }, tv ? 1200 : 0); }
      hiddenAt = 0;
    });
  })();
  /* ---------- Conectar un dispositivo con un código (como «activar tu TV» de las grandes plataformas) ----------
     El dispositivo nuevo muestra un código de 8 letras; el celular ya conectado lo escribe y le pasa la nube
     por una conexión directa (WebRTC, PeerJS). El código caduca a los 10 minutos. */
  var PAIR_AB = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', pair = { code: '', peer: null, at: 0, t: 0 }, peerP;
  function loadPeer() { return peerP || (peerP = new Promise(function (ok, no) { if (window.Peer) return ok(); var sc = document.createElement('script'); sc.src = 'vendor/peerjs.min.js'; sc.onload = function () { ok(); }; sc.onerror = function () { peerP = null; no(new Error('peer')); }; document.head.appendChild(sc); })); }
  function peerOpts() { return window.KINORA_PEER || { debug: 0 }; }
  function pairId(code) { var h = 0x811c9dc5, h2 = 0x1b873593, i; for (i = 0; i < code.length; i++) { h = Math.imul(h ^ code.charCodeAt(i), 16777619) >>> 0; h2 = Math.imul(h2 ^ code.charCodeAt(i), 2246822519) >>> 0; } return 'kinora-pair-' + h.toString(36) + h2.toString(36) + code.length; }
  function pairFmt(c) { return c.slice(0, 4) + ' ' + c.slice(4); }
  function pairClean(v) { return String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').slice(0, 8); }
  function pairStop() { clearTimeout(pair.t); if (pair.peer) { try { pair.peer.destroy(); } catch (e) {} } pair.peer = null; pair.code = ''; }
  function pairPaint() { [].forEach.call(document.querySelectorAll('.paircode'), function (el) { el.textContent = pair.code ? pairFmt(pair.code) : '· · · ·'; }); }
  function pairListen() { // en el dispositivo sin nube: genera el código y espera al celular
    if (S.sync) return pairStop();
    if (pair.peer && Date.now() - pair.at < 9.5 * 6e4) return pairPaint();
    pairStop();
    var c = ''; for (var i = 0; i < 8; i++) c += PAIR_AB[Math.floor(Math.random() * PAIR_AB.length)];
    pair.code = c; pair.at = Date.now(); pairPaint();
    loadPeer().then(function () {
      if (pair.code !== c) return;
      var pr = pair.peer = new Peer(pairId(c), peerOpts());
      pr.on('connection', function (cn) {
        cn.on('data', function (d) {
          if (!d || d.code !== c || !d.u || !d.k || !d.f || !window.KinoraCloud || !KinoraCloud.validUrl(d.u)) { try { cn.send({ ok: false }); } catch (e) {} return; }
          try { cn.send({ ok: true, n: voteName() + ' · ' + devLabel() }); } catch (e) {}
          setTimeout(function () { pairStop(); }, 1500);
          S.sync = { u: d.u, k: d.k, f: d.f }; S.ts = {}; S.gone = {}; S.joinFresh = true; lastParts = parts(); S.onb = 1; persist();
          if (!$layer.hidden) closeLayer();
          toast('Conectando con ' + (d.n || 'tu familia') + '…');
          syncNow().then(function () { toast(S.sync && !S.sync.err ? '¡Listo! Ya tienes tus perfiles y tus apps' : 'No se pudo conectar. Revisa tu internet.'); homeJoin(); route(); });
        });
      });
      pr.on('error', function (e) { if (pair.peer === pr && e && /unavailable-id/.test(e.type || '')) { pair.at = 0; pairListen(); } });
      pr.on('disconnected', function () { if (pair.peer === pr) try { pr.reconnect(); } catch (e) {} });
    }, function () {});
    pair.t = setTimeout(function () { pair.at = 0; if (document.querySelector('.paircode')) pairListen(); else pairStop(); }, 10 * 6e4);
  }
  function pairHTML(tv) {
    setTimeout(pairListen, 0);
    return '<div class="pairbox"><p class="pk">' + (tv ? 'Conecta este TV' : 'Conecta este dispositivo') + '</p>' +
      '<p>En tu celular o PC con Kinora, ve a <b>Perfil → Conectar un TV</b> y escribe:</p><div class="paircode" aria-live="polite">' + (pair.code ? pairFmt(pair.code) : '· · · ·') + '</div>' +
      '<p class="note">Recibe tus perfiles, tus apps y la clave de TMDB. El código cambia cada 10 minutos.</p></div>';
  }
  function pairSendUI() { // en el celular ya conectado
    openLayer('<div class="welcome pairsend"><p class="wb-k">Conectar un TV</p><h2>Escribe el código que ves en el TV</h2>' +
      '<p class="note">En el TV, abre Kinora: el código aparece en la bienvenida o en Perfil.</p>' +
      '<form id="pairform" class="field"><input id="pairin" inputmode="text" autocapitalize="characters" autocomplete="one-time-code" spellcheck="false" maxlength="9" placeholder="XXXX XXXX" aria-label="Código del TV"><button class="btn acc">Conectar</button></form><p class="pmsg note" aria-live="polite"></p></div>', 'sheet wbsheet');
    var inp = document.getElementById('pairin');
    inp.addEventListener('input', function () { var v = pairClean(inp.value); inp.value = v.length > 4 ? pairFmt(v) : v; if (v.length === 8) pairSend(v); });
    setTimeout(function () { inp.focus(); }, 80);
  }
  function pairSend(code) {
    var msg = $layer.querySelector('.pmsg'), cfg = S.sync; if (!cfg) return;
    function say(t, ok) { if (msg) { msg.textContent = t; msg.className = 'pmsg note' + (ok ? ' ok' : ok === false ? ' err' : ''); } }
    say('Buscando el TV…');
    loadPeer().then(function () {
      var pr = new Peer(peerOpts()), done = false;
      var stop = setTimeout(function () { if (!done) { done = true; say('No encontramos un TV con ese código. Revisa que el TV tenga Kinora abierta y el código no haya cambiado.', false); try { pr.destroy(); } catch (e) {} } }, 15000);
      pr.on('open', function () {
        var cn = pr.connect(pairId(code), { reliable: true });
        cn.on('open', function () { cn.send({ code: code, u: cfg.u, k: cfg.k, f: cfg.f, n: voteName() }); });
        cn.on('data', function (d) {
          if (done) return; done = true; clearTimeout(stop);
          if (d && d.ok) { say('¡Listo! ' + (d.n ? d.n.replace(/ · .*/, '') === voteName() ? 'Tu TV' : d.n : 'El TV') + ' ya está conectado.', true); setTimeout(function () { if (!$layer.hidden && $layer.querySelector('.pairsend')) closeLayer(); }, 2200); }
          else say('Ese código no coincide. Escríbelo otra vez.', false);
          setTimeout(function () { try { pr.destroy(); } catch (e) {} }, 1000);
        });
      });
      pr.on('error', function (e) { if (done) return; if (e && e.type === 'peer-unavailable') { done = true; clearTimeout(stop); say('No encontramos un TV con ese código. Revisa que el TV tenga Kinora abierta y el código no haya cambiado.', false); try { pr.destroy(); } catch (x) {} } });
    }, function () { say('No se pudo cargar. Revisa tu internet.', false); });
  }
  /* ---------- El celular como control: «Enviar al TV» por el canal de la familia (nube) ---------- */
  var home = { ch: null, key: '', tvs: [] };
  function devLabel() { return tvLike() ? 'TV' : window.KinoraAndroid || ('ontouchstart' in window && innerWidth < 900) ? 'Celular' : 'PC'; }
  function homeJoin() {
    var c = S.sync; if (!c || !window.KinoraCloud) { if (home.ch) { home.ch.close(); home.ch = null; } return; }
    var key = c.u + '|' + c.f; if (home.ch && home.key === key) return;
    if (home.ch) home.ch.close();
    home.key = key; home.tvs = [];
    home.ch = KinoraCloud.channel(c, 'kinora-home-' + c.f, S.dev, { name: voteName() + ' · ' + devLabel(), tv: tvLike() ? 1 : 0 }, {
      msg: function (m) {
        if (!tvLike()) return;
        var who = m.from ? ' desde ' + m.from : '';
        if (m.k === 'open') { if (prot.el) protectorOff(); openDetail(m.s, m.id, m.t); toast('Abierto' + who); }
        else if (m.k === 'match') { if (prot.el) protectorOff(); location.hash = 'futbol'; setTimeout(function () { loadFut().then(function () { openMatch(m.id); }); }, 400); toast('Partido abierto' + who); }
        else if (m.k === 'live') { if (prot.el) protectorOff(); S.pending = +m.i; if (current() === 'en-vivo') play(+m.i); else location.hash = 'en-vivo'; toast('Canal abierto' + who); }
      },
      members: function (list) { home.tvs = list.filter(function (x) { return x.tv; }); paintSend(); }
    });
  }
  function paintSend() {
    var on = !tvLike() && home.tvs.length > 0;
    [].forEach.call(document.querySelectorAll('.sendtv'), function (b) { b.hidden = !on; });
  }
  function sendBtn(attrs) { return '<button class="btn sendtv" aria-label="Enviar al TV"' + (!tvLike() && home.tvs.length ? '' : ' hidden') + ' data-act="sendtv" ' + attrs + '>' + ic('tv') + '<span>Enviar al TV</span></button>'; }
  function sendToTV(m) {
    if (!home.ch) return;
    m.from = voteName(); home.ch.send(m);
    toast('Enviado al TV');
  }
  /* ---------- Ver juntos en cualquier app: sala, «listo», cuenta regresiva común y emojis ---------- */
  var room = null;
  function roomName() { return voteName(); }
  function roomLink(o) { return location.origin + location.pathname + '#sala=' + KinoraCloud.pack({ u: o.u, k: o.k, c: o.c, t: o.t, a: o.a, h: o.h, w: voteName() }); }
  function roomStart(w) {
    var cfg = cloudCfg(); if (!cfg) { toast('Ver juntos necesita la nube conectada (Perfil → Sincroniza tus dispositivos)'); return; }
    var o = { u: cfg.u, k: cfg.k, c: KinoraCloud.rnd(10), t: w.t, a: w.a, h: w.href, host: true };
    roomOpen(o); shareLink(roomLink(o), 'Veamos juntos «' + w.t + '» en ' + w.a);
  }
  function roomOpen(o) {
    roomEnd();
    room = { o: o, me: S.dev + KinoraCloud.rnd(4), ready: {}, people: [], host: !!o.host, go: 0 };
    var r = room;
    r.ch = KinoraCloud.channel({ u: o.u, k: o.k }, 'kinora-sala-' + o.c, r.me, { name: roomName() }, {
      joined: function () { r.ch.send({ k: 'hello', from: r.me }); },
      msg: function (m) {
        if (room !== r || m.from === r.me) return;
        if (m.k === 'ready') { r.ready[m.from] = { n: m.n, on: m.on }; roomDraw(); }
        else if (m.k === 'hello') { if (r.ready[r.me]) r.ch.send({ k: 'ready', from: r.me, n: roomName(), on: r.ready[r.me].on }); }
        else if (m.k === 'go') roomCount(m.at);
        else if (m.k === 'emo') roomEmo(m.e, m.n);
        else if (m.k === 'pause') { toast(m.n + ' pausó · esperen'); r.go = 0; }
      },
      people: function (l) { if (room === r) { r.people = l; roomDraw(); } },
      error: function () { toast('No se pudo conectar la sala'); }
    });
    openLayer('<div class="room" id="room"></div>', 'sheet roomsheet');
    roomDraw();
  }
  function roomDraw() {
    var r = room, box = document.getElementById('room'); if (!r || !box) return;
    var o = r.o, me = r.ready[r.me], others = Object.keys(r.ready).filter(function (k) { return k !== r.me; }).map(function (k) { return r.ready[k]; });
    var named = {}; others.forEach(function (x) { named[x.n] = 1; });
    var waiting = r.people.slice(); waiting.splice(waiting.indexOf(roomName()), waiting.indexOf(roomName()) >= 0 ? 1 : 0);
    var list = [{ n: roomName() + ' (tú)', on: me && me.on }].concat(others, waiting.filter(function (n) { return !named[n]; }).map(function (n) { return { n: n, on: false }; }));
    box.innerHTML = '<p class="wb-k">Ver juntos</p><h2>' + esc(o.t) + '</h2><p class="note">' + esc(o.a) + ' · ' + Math.max(1, r.people.length) + (r.people.length > 1 ? ' personas en la sala' : ' persona en la sala') + '</p>' +
      '<ol class="rsteps"><li>Abre <b>' + esc(o.a) + '</b> en tu TV o celular y deja «' + esc(o.t) + '» en pausa al inicio.</li><li>Toca <b>Estoy listo</b>.</li><li>Cuando todos estén listos, ' + (r.host ? 'toca <b>Empezar</b>' : 'quien creó la sala toca Empezar') + ' y denle play en el 0.</li></ol>' +
      '<ul class="rppl">' + list.map(function (x) { return '<li class="' + (x.on ? 'on' : '') + '">' + esc(x.n) + '<span>' + (x.on ? '✓ listo' : 'preparándose…') + '</span></li>'; }).join('') + '</ul>' +
      '<div class="acts">' + (o.h ? '<a class="btn" href="' + esc(o.h) + '" target="_blank" rel="noopener">' + ic('play') + 'Abrir ' + esc(o.a) + '</a>' : '') +
      '<button class="btn ' + (me && me.on ? '' : 'acc') + '" data-act="roomready">' + (me && me.on ? 'Ya no estoy listo' : 'Estoy listo') + '</button>' +
      (r.host ? '<button class="btn main" data-act="roomgo">' + ic('play') + 'Empezar (3, 2, 1)</button>' : '') +
      '<button class="btn" data-act="roompause">Pausa para todos</button>' + (r.host ? '<button class="btn" data-act="roomshare">' + ic('share') + 'Invitar</button>' : '') + '</div>' +
      '<div class="remo">' + ['😂', '😱', '😍', '👏', '🔥', '😭'].map(function (e) { return '<button data-act="roomemo" data-e="' + e + '">' + e + '</button>'; }).join('') + '</div><div class="rcount" id="rcount" hidden></div>';
    if (r.go && r.go > Date.now() - 3000) roomCount(r.go);
  }
  function roomCount(at) {
    var r = room; if (!r) return; r.go = at;
    (function tick() {
      var el = document.getElementById('rcount');
      if (!el || room !== r || r.go !== at) { if (el) el.hidden = true; return; }
      var left = Math.ceil((at - Date.now()) / 1000);
      el.hidden = false;
      el.innerHTML = left > 0 ? '<b>' + left + '</b><span>Prepárense…</span>' : '<b>▶</b><span>¡Denle play ahora!</span>';
      if (left > -3) setTimeout(tick, 200); else el.hidden = true;
    })();
  }
  function roomEmo(e, n) {
    var box = document.getElementById('room'); if (!box) return;
    var f = document.createElement('span'); f.className = 'femo'; f.textContent = e; f.style.left = (15 + Math.random() * 70) + '%';
    box.appendChild(f); setTimeout(function () { f.remove(); }, 2600);
    if (n) toast(n + ' ' + e);
  }
  function roomEnd() { if (room) { try { room.ch.close(); } catch (e) {} room = null; } }
  /* ---------- ¿Vale lo que pagas?: cuántas veces abres cada app desde Kinora ---------- */
  function ymNow() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function countOpen(href) {
    var host = ''; try { host = new URL(href, location.href).hostname.replace(/^www\./, ''); } catch (e) { return; }
    var a = null; APPS.forEach(function (x) { var h = ''; try { h = new URL(x.u).hostname.replace(/^www\./, ''); } catch (e) {} if (h && (host === h || host.slice(-h.length - 1) === '.' + h)) a = x; });
    if (!a && /disneyplus\.com$/.test(host)) a = appById('disney');
    if (!a) return;
    S.usage = S.usage || {}; var m = S.usage[ymNow()] = S.usage[ymNow()] || {}, dm = m[S.dev] = m[S.dev] || {}, pm = dm[S.cur] = dm[S.cur] || {};
    pm[a.id] = (pm[a.id] || 0) + 1; save();
    return a;
  }
  document.addEventListener('click', function (e) { var l = e.target.closest && e.target.closest('a[href^="http"]'); if (l && !l.closest('.prov .note')) { var a = countOpen(l.href); if (a) watchStart(a, l); } }, true);
  /* ---------- Avisos al celular con la app cerrada (Web Push + función kinora-push en la nube) ---------- */
  var push = { st: '', pub: '' };
  function pushUrl() { return S.sync ? S.sync.u.replace(/\/+$/, '') + '/functions/v1/kinora-push' : ''; }
  function pushCall(b) { return fetch(pushUrl(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { if (r.status === 404) throw new Error('nofn'); return r.json(); }); }
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function pushState() { // '', 'tv', 'nosupport', 'install', 'nocloud', 'checking', 'nofn', 'ready', 'on', 'denied'
    if (tvLike()) return 'tv';
    if (window.KinoraAndroid) return 'android';
    if (isIOS() && !standalone()) return 'install';
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !window.Notification) return 'nosupport';
    if (!S.sync) return 'nocloud';
    if (Notification.permission === 'denied') return 'denied';
    return push.st || 'checking';
  }
  function pushCheck() {
    if (push.busy || !S.sync) return; push.busy = 1;
    pushCall({ vapid: true }).then(function (d) {
      push.pub = d.pub;
      return navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (sub) { push.st = sub && S.pushOn ? 'on' : 'ready'; });
    }).catch(function () { push.st = 'nofn'; }).then(function () { push.busy = 0; if (current() === 'perfil') { var b = document.getElementById('pushbox'); if (b) b.outerHTML = pushBox(); } });
  }
  function b64u(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function pushPrefs() { var p = S.pushPrefs || {}; return { goals: p.goals || 'mine', kick: p.kick !== false, eps: p.eps !== false }; }
  function pushOn() {
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { toast('Sin permiso no podemos avisarte. Puedes darlo en Ajustes → Notificaciones → Kinora.'); route(); return; }
      return navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription().then(function (old) { return old || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(push.pub) }); }); })
        .then(function (sub) { return pushCall({ fam: S.sync.f, prof: S.cur, sub: sub.toJSON(), prefs: pushPrefs(), test: true }); })
        .then(function () { S.pushOn = true; save(); push.st = 'on'; toast('Avisos activados: te llegó uno de prueba'); route(); });
    }).catch(function () { toast('No se pudieron activar los avisos. Intenta de nuevo.'); });
  }
  function pushSave() { // guarda las preferencias en la nube
    navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (sub) { if (sub) return pushCall({ fam: S.sync.f, prof: S.cur, sub: sub.toJSON(), prefs: pushPrefs() }); }).catch(function () {});
  }
  function pushOff() {
    navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return; var ep = sub.endpoint; return sub.unsubscribe().then(function () { return pushCall({ fam: S.sync.f, unsub: ep }); });
    }).catch(function () {}).then(function () { S.pushOn = false; save(); push.st = 'ready'; route(); });
  }
  function pushBox() {
    var st = pushState(), head = '<div class="box" id="pushbox"><h2>Avisos en este ' + (devLabel() === 'PC' ? 'PC' : 'celular') + '</h2>';
    if (st === 'tv') return '';
    if (st === 'android') {
      var ap = pushPrefs(), ach = function (k, label) { return '<button class="chip' + (ap[k] ? ' on' : '') + '" data-act="pushpref" data-k="' + k + '" aria-pressed="' + ap[k] + '">' + label + '</button>'; };
      return head + (KinoraAndroid.notifOn() ? '<span class="status ok">' + ic('check').replace('<svg', '<svg width="16" height="16"') + ' Activados</span>' : '<span class="status">Sin permiso</span><p><button class="btn acc" data-act="notifset">Permitir avisos</button></p>') +
        '<p>15 minutos antes de cada partido de tus equipos (y el marcador queda fijo en las notificaciones hasta el final, con aviso de cada gol), y cuando sale un capítulo de tus series.</p><div class="chips">' + ach('kick', 'Partidos de mis equipos') + ach('eps', 'Capítulos nuevos') + '</div>' +
        '<p class="note">Agrega el widget «Kinora hoy» manteniendo presionada la pantalla de inicio → Widgets.</p></div>';
    }
    if (st === 'checking') { setTimeout(pushCheck, 0); return head + '<p class="note">Revisando…</p></div>'; }
    if (st === 'install') return head + '<p>«¡Gol de tu equipo!», «Empieza en 10 minutos», «Capítulo nuevo de tu serie», aunque Kinora esté cerrada.</p><p>En el iPhone los avisos funcionan con Kinora en la pantalla de inicio: en Safari toca <b>Compartir</b> → <b>Agregar a inicio</b>, ábrela desde ese ícono y vuelve aquí.</p></div>';
    if (st === 'nosupport') return head + '<p class="note">Este navegador no recibe avisos. En iPhone necesitas iOS 16.4 o más nuevo.</p></div>';
    if (st === 'nocloud') return head + '<p>Primero conecta la nube (arriba, en «Sincroniza tus dispositivos»): los avisos salen de ahí.</p></div>';
    if (st === 'denied') return head + '<p>Bloqueaste los avisos de Kinora. Actívalos en <b>Ajustes → Notificaciones → Kinora</b> y vuelve aquí.</p></div>';
    if (st === 'nofn' && !push.txt) push.txt = Promise.all(['supabase/kinora-push.ts', 'supabase/push.sql'].map(function (u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.text(); }); })).then(function (l) { push.code = l[0]; push.sql = l[1]; });
    if (st === 'nofn') return head + '<span class="status">Falta un paso en la nube</span><p>Los avisos los manda un pequeño programa en tu nube de Supabase. Se instala una sola vez (unos 5 minutos, mejor desde el PC):</p>' +
      '<ol class="steps"><li>En Supabase, entra a <b>Edge Functions</b> → <b>Deploy a new function</b> → <b>Via Editor</b>.</li><li>Ponle de nombre <b>kinora-push</b>, borra lo que trae, pega el programa y toca <b>Deploy</b>. <button class="btn sm" data-act="pushcode">Copiar programa</button></li>' +
      '<li>En esa función, entra a <b>Details</b> (o <b>Settings</b>), apaga <b>Verify JWT</b> (o «Enforce JWT verification») y guarda.</li><li>En <b>SQL Editor</b>, pega este código y toca <b>Run</b>. <button class="btn sm" data-act="pushsql">Copiar código</button></li><li>Vuelve aquí y toca <b>Revisar</b>.</li></ol>' +
      '<button class="btn acc" data-act="pushrecheck">Revisar</button></div>';
    var p = pushPrefs(), chip = function (k, v, label) { var on = p[k] === v; return '<button class="chip' + (on ? ' on' : '') + '" data-act="pushpref" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + on + '">' + label + '</button>'; };
    if (st === 'ready') return head + '<p>«¡Gol de tu equipo!», «Empieza en 10 minutos», «Capítulo nuevo de tu serie», aunque Kinora esté cerrada.</p><button class="btn acc" data-act="pushon">Activar avisos</button></div>';
    return head + '<span class="status ok">' + ic('check').replace('<svg', '<svg width="16" height="16"') + ' Activados para ' + esc(prof().name) + '</span>' +
      '<p class="note">Goles</p><div class="chips">' + chip('goals', 'mine', 'De mis equipos') + chip('goals', 'all', 'Toda la Premier') + chip('goals', 'off', 'No') + '</div>' +
      '<div class="chips">' + chip('kick', true, 'Partido por empezar') + chip('eps', true, 'Capítulos nuevos') + '</div>' +
      '<p class="note">Avisa de los equipos con estrella en Fútbol y de las series con campana.</p><button class="btn ghost" data-act="pushoff">Desactivar en este ' + (devLabel() === 'PC' ? 'PC' : 'celular') + '</button></div>';
  }
  function kidAdmin() { // ajustes de los perfiles infantiles (solo desde un perfil de adulto)
    if (isKid()) return '';
    var kids = S.profiles.filter(function (x) { return x.kids; }); if (!kids.length) return '';
    var used = kidUsed();
    return kids.map(function (k) {
      var u = Math.round((used[k.id] || 0) / 60);
      return '<div class="kidadmin"><b>' + esc(k.name) + '</b> · perfil infantil · hoy ' + u + ' min' + (k.lim ? ' de ' + k.lim : '') + '<div class="chips">' +
        [0, 30, 60, 90, 120].map(function (v) { return '<button class="chip' + ((k.lim || 0) === v ? ' on' : '') + '" data-act="kidlim" data-id="' + esc(k.id) + '" data-v="' + v + '">' + (v ? (v < 60 ? v + ' min' : v % 60 ? Math.floor(v / 60) + ' h ' + v % 60 : v / 60 + ' h') : 'Sin límite') + '</button>'; }).join('') + '</div></div>';
    }).join('');
  }
  function kidUsed() { var d = new Date().toDateString(); if (!S.kidUse || S.kidUse.d !== d) S.kidUse = { d: d }; return S.kidUse; }
  function switchProf(id) {
    var to = S.profiles.filter(function (x) { return x.id === id; })[0]; if (!to || id === S.cur) { route(); return; }
    var from = prof();
    function go() { S.cur = id; save(); kidLock(); toast('Hola, ' + to.name); route(); }
    if (from && from.kids && !to.kids && from.pin) askPin(from, go); else go();
  }
  function askPin(kp, ok, msg) {
    openLayer('<div class="welcome pinbox"><p class="wb-k">' + esc(msg || 'Salir del perfil infantil') + '</p><h2>Escribe el PIN</h2><p class="note">El PIN de 4 números que se eligió al crear el perfil de ' + esc(kp.name) + '.</p>' +
      '<form id="pinform" class="field"><input id="pinin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="PIN"><button class="btn acc">Aceptar</button></form></div>', 'sheet wbsheet');
    var inp = document.getElementById('pinin'); setTimeout(function () { inp.focus(); }, 80);
    function check() { if (inp.value === kp.pin) { closeLayer(); ok(); } else if (inp.value.length >= 4) { inp.value = ''; toast('PIN incorrecto'); } }
    inp.addEventListener('input', function () { if (inp.value.length === 4) check(); });
    document.getElementById('pinform').addEventListener('submit', function (e) { e.preventDefault(); check(); });
  }
  // Tiempo de pantalla: cuenta mientras Kinora está a la vista en un perfil infantil
  function kidLock() {
    var p = prof(), over = p && p.kids && p.lim && (kidUsed()[p.id] || 0) >= p.lim * 60, el = document.getElementById('kidlock');
    if (!over) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'kidlock'; el.className = 'kidlock';
    el.innerHTML = '<div><div class="kl-ic">🌙</div><h2>Se acabó el tiempo de hoy</h2><p>' + esc(p.name) + ', ya viste ' + (p.lim < 60 ? p.lim + ' minutos' : p.lim % 60 ? Math.floor(p.lim / 60) + ' h ' + p.lim % 60 + ' min' : p.lim / 60 + (p.lim === 60 ? ' hora' : ' horas')) + ' hoy. ¡Mañana hay más!</p><button class="btn acc kf" data-act="kidunlock">Soy un adulto</button></div>';
    document.body.appendChild(el); stopPreview(); stopLive && stopLive();
    [].forEach.call(document.querySelectorAll('video'), function (v) { try { v.pause(); } catch (e) {} });
    setTimeout(function () { var b = el.querySelector('.btn'); if (b) b.focus(); }, 50);
  }
  setInterval(function () {
    var p = prof(); if (!p || !p.kids || !p.lim || document.hidden) return;
    var u = kidUsed(); u[p.id] = (u[p.id] || 0) + 15; persist(); kidLock();
  }, 15000);
  /* ---------- App de Android: agenda para avisos y widget ---------- */
  function androidBox() { // en un celular Android con el navegador: ofrece la app (avisos, marcador en vivo y widget)
    if (window.KinoraAndroid || tvLike() || !/Android/i.test(navigator.userAgent)) return '';
    return '<div class="box"><h2>Kinora para Android</h2><p>La app trae avisos de tus partidos y series, el marcador en vivo en las notificaciones y el widget «Kinora hoy».</p>' +
      '<a class="btn acc" href="kinora.apk" download>Descargar la app</a><p class="note">Al abrir el archivo, Android pide permitir instalar apps de Chrome: acéptalo una vez.</p></div>';
  }
  function androidSync() {
    if (!window.KinoraAndroid) return;
    var items = agendaItems(homeFollows || []), pp = pushPrefs(), al = [], wid = [];
    items.forEach(function (x) {
      if (x.k === 'match' && x.mine && pp.kick) al.push({ id: 'm' + x.id, at: x.at - 15 * 6e4, t: '⚽ En 15 min: ' + x.t, b: 'Premier League · Disney+ Premium (ESPN)', hash: '#futbol', match: String(x.id), label: x.t });
      if (x.k === 'ep' && pp.eps) al.push({ id: 'e' + x.t, at: x.at, t: 'Capítulo nuevo: ' + x.t, b: x.app ? 'Ya está en ' + x.app : 'Ya salió', hash: '#mi-lista' });
      wid.push({ t: x.t, b: (x.at <= Date.now() && x.k === 'match' ? 'En vivo' : cap(fmtDay(dstr(new Date(x.at)))) + ' · ' + hm(x.at)) + (x.app ? ' · ' + x.app : '') });
    });
    if (!wid.length) wid.push({ t: 'Nada programado por ahora', b: 'Sigue series y equipos para verlos aquí' });
    try { KinoraAndroid.agenda(JSON.stringify(al)); KinoraAndroid.widget(JSON.stringify(wid.slice(0, 3))); } catch (e) {}
  }
  window.KinoraNativeResume = function () { androidSync(); };
  setInterval(androidSync, 10 * 6e4);
  function usageBox() {
    var m = (S.usage || {})[ymNow()] || {}, tot = {}, day = new Date().getDate(), devs = Object.keys(m).length;
    Object.keys(m).forEach(function (dv) { for (var pid in m[dv]) for (var k in m[dv][pid]) tot[k] = (tot[k] || 0) + m[dv][pid][k]; });
    var mine = APPS.filter(function (a) { return (owns(a.id) && !a.free && !a.music) || tot[a.id]; }), max = 1;
    mine.forEach(function (a) { max = Math.max(max, tot[a.id] || 0); });
    var low = mine.filter(function (a) { return (tot[a.id] || 0) <= 1; });
    var mes = new Date().toLocaleDateString('es-CO', { month: 'long' });
    return '<div class="box"><h2>¿Vale lo que pagas?</h2><p>Cuántas veces se abrió cada app desde Kinora en ' + esc(mes) + (S.sync ? ', sumando ' + (devs > 1 ? 'los ' + devs + ' dispositivos' : 'los dispositivos') + ' de la familia.' : ' en este dispositivo. Con la nube conectada, suma a toda la familia.') + '</p><div class="usage">' + mine.map(function (a) {
      var n = tot[a.id] || 0; return '<div class="ubar"><b>' + esc(a.n) + '</b><i style="width:' + Math.max(2, n / max * 100) + '%;background:' + (n <= 1 ? '#6b6470' : a.c) + '"></i><small>' + n + (n === 1 ? ' vez' : ' veces') + '</small></div>';
    }).join('') + '</div>' + (day >= 10 && low.length ? '<p class="note utip">💡 ' + esc(low.map(function (a) { return a.n; }).join(', ')) + ': casi no ' + (low.length > 1 ? 'las usas' : 'la usas') + ' este mes. Si sigue así, podrías pausar' + (low.length > 1 ? 'las' : 'la') + ' y volver cuando haya algo que quieras ver.</p>' : '<p class="note">Solo cuenta lo que abres desde Kinora, no lo que ves entrando directo a cada app.</p>') + '</div>';
  }
  /* ================= Eventos ================= */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act],[data-id][data-t]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (!act) { e.preventDefault(); openDetail(el.getAttribute('data-s') || 'tmdb', el.getAttribute('data-id'), el.getAttribute('data-t')); return; }
    switch (act) {
      case 'close': if (el.tagName === 'A') { pushed = false; closeLayer(); return; } back(); break;
      case 'reload': cache = {}; fresh = null; route(); break;
      case 'dot': var s = document.getElementById('slides'); if (s) s.scrollTo({ left: +el.getAttribute('data-i') * s.clientWidth, behavior: 'smooth' }); break;
      case 'trailer':
        var h = $layer.querySelector('.dhero');
        if (h) h.outerHTML = '<div style="background:#000"><iframe style="width:100%;aspect-ratio:16/9;border:0;display:block" src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(el.getAttribute('data-k')) + '?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Tráiler"></iframe></div>';
        var db = $layer.querySelector('.dbody'); if (db) db.style.marginTop = '20px';
        $layer.scrollTop = 0; break;
      case 'tonight': openTonight(); break;
      case 'qvset': qv[el.getAttribute('data-k')] = el.getAttribute('data-v'); var qb = document.getElementById('qv'); if (qb) { var keep = document.getElementById('qvres').innerHTML; qb.innerHTML = qvForm(); document.getElementById('qvres').innerHTML = keep; var nb = qb.querySelector('[data-act=qvset][data-k="' + el.getAttribute('data-k') + '"][data-v="' + el.getAttribute('data-v') + '"]'); if (nb) nb.focus({ preventScroll: true }); } break;
      case 'qvgo': qvGo(el); break;
      case 'votestart': voteStart(); break;
      case 'vote': voteCast(+el.getAttribute('data-i')); break;
      case 'voteclose': voteClose(); break;
      case 'voteshare': if (vote) shareLink(location.origin + location.pathname + '#votar=' + window.KinoraCloud.pack({ u: cloudCfg().u, k: cloudCfg().k, c: vote.code, o: vote.opts, w: prof().name }), '¿Qué vemos hoy? Vota en Kinora', toast); break;
      case 'follow': if (cur) toggleFollow(cur, el); break;
      case 'ics': calendarFile(); break;
      case 'fg': fut.g = el.getAttribute('data-g'); route(); break;
      case 'ftab': e.preventDefault(); fut.tab = el.getAttribute('data-t'); route(); break;
      case 'fround': if (el.getAttribute('data-r')) { // en el TV el foco se queda en la misma flecha
        fut.round = +el.getAttribute('data-r'); var lab = el.getAttribute('aria-label'), y0 = window.scrollY; route();
        setTimeout(function () { window.scrollTo(0, y0); var b = document.querySelector('[data-act=fround][aria-label="' + lab + '"]'); if (b && !b.disabled) { b.classList.add('kf'); b.focus({ preventScroll: true }); } }, 400);
      } break;
      case 'teampage': openTeamPage(el.getAttribute('data-id')); break;
      case 'goalmode': S.goalAlerts = { mis: 'todos', todos: 'no', no: 'mis' }[S.goalAlerts || 'mis']; save(); toast(GOALMODE[S.goalAlerts]); route(); break;
      case 'dlpaste': // lee el enlace copiado; si el navegador no deja, muestra el campo para pegarlo
        var pid = el.getAttribute('data-id'), showForm = function () { var f = document.getElementById('dlform'); if (f) { f.hidden = false; document.getElementById('dlin').focus(); } };
        if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (txt) { if (!saveDlink(pid, txt)) { toast('Primero copia el enlace del partido en Disney+'); showForm(); } }, showForm); else showForm();
        break;
      case 'dlinkdel': delete S.dlinks[el.getAttribute('data-id')]; save(); openMatch(el.getAttribute('data-id'), true); break;
      case 'mtab': msheet.tab = el.getAttribute('data-t'); openMatch(msheet.id, true); break;
      case 'match': openMatch(el.getAttribute('data-id')); break;
      case 'teams': openTeams(); break;
      case 'teamtab': openTeams(el.getAttribute('data-t')); break;
      case 'teamsics': teamsCalendar(); break;
      case 'mics': var mm = matchById(el.getAttribute('data-id')); if (mm) { icsDownload('kinora-partido.ics', 'Kinora · Fútbol', [matchEvent(mm)]); toast('Ábrelo para agregarlo: te avisa 15 minutos antes'); } break;
      case 'team':
        var on = toggleTeam({ id: el.getAttribute('data-id'), n: el.getAttribute('data-n'), logo: el.getAttribute('data-logo') });
        el.classList.toggle('on', on); var sm = el.querySelector('small'); if (sm) sm.innerHTML = ic('star') + (on ? 'Tu equipo' : 'Seguir');
        if (el.classList.contains('tstar')) { el.innerHTML = ic('star') + (on ? 'Tu equipo' : 'Seguir'); if (el.parentNode.classList.contains('tsel')) el.parentNode.classList.toggle('on', on); }
        toast(on ? el.getAttribute('data-n') + ' ahora es uno de tus equipos' : 'Dejaste de seguir a ' + el.getAttribute('data-n'));
        if (current() === 'futbol' || current() === 'inicio') needRoute = true;
        break;
      case 'unfollow': var ui = +el.getAttribute('data-i'); myFollow().splice(ui, 1); save(); route(); break;
      case 'toggle': if (cur) { var on = toggleList(cur); el.innerHTML = ic(on ? 'check' : 'plus'); el.setAttribute('aria-label', on ? 'Quitar de Mi lista' : 'Guardar en Mi lista'); } break;
      case 'share': if (cur && navigator.share) navigator.share({ title: cur.title, text: '¿Vemos «' + cur.title + '»?', url: jw(cur.title) }).catch(function () {}); break;
      case 'ext': ex.t = el.getAttribute('data-t'); ex.g = ''; route(); break;
      case 'exig': ex.ig = el.getAttribute('data-g'); route(); break;
      case 'iamore': ex.ipage++; iaPage(true); break;
      case 'exg': ex.g = el.getAttribute('data-g'); route(); break;
      case 'exmine': ex.mine = !ex.mine; ex.free = false; route(); break;
      case 'exfree': ex.free = !ex.free; route(); break;
      case 'explat': ex.plat = el.getAttribute('data-p'); route(); break;
      case 'clearq': var q = document.getElementById('q'); q.value = ''; lastQ = ''; q.focus(); q.dispatchEvent(new Event('input')); break;
      case 'rec': if (window.kinoraSearch) window.kinoraSearch(el.getAttribute('data-q')); break;
      case 'clearrec': e.preventDefault(); S.searches = []; save(); route(); break;
      case 'playfilm': playFilm(el.getAttribute('data-id'), el.hasAttribute('data-from') ? +el.getAttribute('data-from') : null); break;
      case 'golive': S.pending = +el.getAttribute('data-i'); location.hash = 'en-vivo'; break;
      case 'lg': liveG = el.getAttribute('data-g'); var keep = playing; route(); if (keep >= 0) S.pending = keep; break;
      case 'play': play(+el.getAttribute('data-i')); break;
      case 'chstep': chStep(+el.getAttribute('data-d')); break;
      case 'fs':
        var v = document.getElementById('vid') || document.querySelector('.ytlive');
        if (v) { if (v.requestFullscreen) v.requestFullscreen().catch(function () {}); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }
        break;
      case 'app':
        var id = el.getAttribute('data-id'), i = S.apps.indexOf(id);
        if (i >= 0) S.apps.splice(i, 1); else S.apps.push(id);
        save(); el.classList.toggle('on', i < 0); el.setAttribute('aria-pressed', i < 0); break;
      case 'onbdone': S.onb = 1; save(); pushed = false; closeLayer(); try { history.replaceState(null, '', '#inicio'); } catch (er) {} route();
        if (window.KinoraIntro && S.intro !== false) window.KinoraIntro.play(S.introSnd !== false); break;
      case 'intro': S.intro = S.intro === false; save(); route(); break;
      case 'introsnd': S.introSnd = S.introSnd === false; save(); route(); break;
      case 'mini': openMini().then(function () { if (!miniPip()) toast('Con Chrome o Edge, Kinora Mini queda siempre encima de las demás ventanas'); }, function () { toast('El navegador bloqueó la ventana. Permite ventanas emergentes para Kinora.'); }); break;
      case 'wbclose': var wc = document.querySelector('.wbcard'); if (wc) wc.remove(); break;
      case 'protest': protectorOn(false); break;
      case 'protoggle': S.protector = S.protector === false; save(); route(); break;
      case 'pairsend': pairSendUI(); break;
      case 'livenotif': KinoraAndroid.live(el.getAttribute('data-id'), el.getAttribute('data-l')); toast('Listo: el marcador queda en tus notificaciones hasta el final'); break;
      case 'notifset': KinoraAndroid.notifSettings(); break;
      case 'kidunlock': (function () { var kp = prof(); askPin(kp, function () { var other = S.profiles.filter(function (x) { return !x.kids; })[0]; if (other) { S.cur = other.id; save(); } else { kp.lim = 0; save(); } kidLock(); route(); }, 'Tiempo terminado'); })(); break;
      case 'pushon': pushOn(); break;
      case 'pushoff': pushOff(); break;
      case 'pushrecheck': push.st = ''; route(); break;
      case 'pushpref': (function () { var k = el.getAttribute('data-k'), v = el.getAttribute('data-v'), pp = S.pushPrefs = S.pushPrefs || {}; if (k === 'goals') pp.goals = v; else pp[k] = pp[k] === false; save(); if (window.KinoraAndroid) androidSync(); else pushSave(); route(); })(); break;
      case 'pushcode': (push.code ? copyText(push.code) : Promise.reject()).then(function () { toast('Programa copiado: pégalo en el editor de Supabase'); }, function () { toast('No se pudo copiar'); }); break;
      case 'pushsql': (push.sql ? copyText(push.sql.replace('KINORA_FUNCTION_URL', pushUrl())) : Promise.reject()).then(function () { toast('Código copiado: pégalo en SQL Editor y toca Run'); }, function () { toast('No se pudo copiar'); }); break;
      case 'pairhide': S.pairHide = true; save(); pairStop(); route(); break;
      case 'sendtv':
        if (el.getAttribute('data-match')) sendToTV({ k: 'match', id: el.getAttribute('data-match') });
        else if (el.getAttribute('data-i')) sendToTV({ k: 'live', i: +el.getAttribute('data-i') });
        else sendToTV({ k: 'open', s: el.getAttribute('data-s'), id: el.getAttribute('data-id'), t: el.getAttribute('data-t') });
        break;
      case 'roomnew': roomStart({ t: el.getAttribute('data-wt'), a: el.getAttribute('data-wa'), href: el.getAttribute('data-wh') }); break;
      case 'roomready': if (room) { var on2 = !(room.ready[room.me] && room.ready[room.me].on); room.ready[room.me] = { n: roomName(), on: on2 }; room.ch.send({ k: 'ready', from: room.me, n: roomName(), on: on2 }); roomDraw(); } break;
      case 'roomgo': if (room) { var at = Date.now() + 5000; room.ch.send({ k: 'go', from: room.me, at: at }); roomCount(at); } break;
      case 'roompause': if (room) { room.ch.send({ k: 'pause', from: room.me, n: roomName() }); room.go = 0; toast('Avisamos a todos que pausaste'); } break;
      case 'roomemo': if (room) { room.ch.send({ k: 'emo', from: room.me, e: el.getAttribute('data-e'), n: roomName() }); roomEmo(el.getAttribute('data-e')); } break;
      case 'roomshare': if (room) shareLink(roomLink(room.o), 'Veamos juntos «' + room.o.t + '»'); break;
      case 'herovid': S.heroVid = S.heroVid === false; save(); route(); break;
      case 'introtest': if (window.KinoraIntro) window.KinoraIntro.play(S.introSnd !== false); break;
      case 'prof': switchProf(el.getAttribute('data-id')); break;
      case 'kidlim': (function () { var kp = S.profiles.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (kp) { kp.lim = +el.getAttribute('data-v'); S.ts = S.ts || {}; save(); route(); } })(); break;
      case 'kidtoggle': var kc = document.getElementById('kidopts'); if (kc) kc.hidden = !el.checked; break;
      case 'addprof': var f = document.getElementById('profform'); f.hidden = false; document.getElementById('profname').focus(); break;
      case 'delprof':
        S.profiles = S.profiles.filter(function (x) { return x.id !== S.cur; });
        delete S.lists[S.cur]; delete S.recent[S.cur]; S.cur = S.profiles[0].id; save(); route(); break;
      case 'syncinvite': shareLink(inviteLink(), 'Únete a Kinora en este dispositivo'); break;
      case 'syncnow': el.disabled = true; syncNow().then(function () { toast(S.sync && S.sync.err ? 'No se pudo sincronizar' : 'Sincronizado'); route(); }); break;
      case 'syncoff': if (confirm('¿Desconectar este dispositivo? Lo que ya tienes se queda aquí, pero deja de sincronizarse.')) { S.sync = null; persist(); route(); } break;
      case 'copysql': copyText(window.KinoraCloud.SQL).then(function () { toast('Código copiado'); }, function () { var t = document.getElementById('syncsql'); t.focus(); t.select(); }); break;
      case 'delm3u': S.m3u.splice(+el.getAttribute('data-i'), 1); extraCh = null; save(); route(); break;
      case 'export':
        var code = btoa(unescape(encodeURIComponent(JSON.stringify({ k: S.key, r: S.region, a: S.apps, m: S.m3u }))));
        var shown = function () { var inp = document.getElementById('importin'); inp.value = code; inp.select(); toast('Copia el texto seleccionado'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { toast('Configuración copiada'); }, shown); else shown();
        break;
    }
  });
  $layer.addEventListener('click', function (e) { if (e.target === $layer && S.onb) back(); });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'region') { S.region = e.target.value; providers = null; cache = {}; save(); toast('País: ' + regionName()); }
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (f.id === 'onb1') {
      var nm = document.getElementById('onbname').value.trim();
      if (nm) S.profiles[0].name = nm;
      S.onbStep = 2; save(); onbStep = 2; onboarding();
    } else if (f.id === 'pairform') {
      var pv = pairClean(document.getElementById('pairin').value); if (pv.length === 8) pairSend(pv); else toast('El código tiene 8 letras y números');
    } else if (f.id === 'dlform') {
      var du = document.getElementById('dlin').value.trim(), mid = f.getAttribute('data-id');
      if (!/^https:\/\/(www\.|apps\.)?disneyplus\.com\//i.test(du)) { toast('Pega un enlace de Disney+ (empieza con https://www.disneyplus.com/)'); return; }
      saveDlink(mid, du);
    } else if (f.id === 'keyform') {
      var k = document.getElementById('keyin').value.trim().replace(/^Bearer\s+/i, '').replace(/[\s"']+/g, ''); // al copiar del celular a veces se cuelan saltos de línea o comillas
      if (!k) return;
      var old = S.key; S.key = k; cache = {}; providers = null;
      var btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Comprobando…';
      tmdb('/configuration').then(function () { save(); toast('¡Listo! Películas activadas'); location.hash = 'inicio'; })
        .catch(function (err) { S.key = old; btn.disabled = false; btn.textContent = 'Activar'; toast(err.message === 'badkey' ? 'Esa clave no es válida' : 'No se pudo comprobar. Revisa tu conexión'); });
    } else if (f.id === 'syncform') {
      var C = window.KinoraCloud, su = document.getElementById('syncu').value.trim().replace(/\/rest\/v1\/?$/, ''), sk = document.getElementById('synck').value.trim();
      if (!C.validUrl(su)) { toast('La URL debe ser como https://xxxx.supabase.co'); return; }
      if (sk.length < 30) { toast('Pega la clave completa'); return; }
      var btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Conectando…';
      C.test({ u: su, k: sk }).then(function () {
        S.sync = { u: su.replace(/\/+$/, ''), k: sk, f: C.rnd(32), dirty: 1 };
        var now = Date.now(); S.ts = S.ts || {}; for (var pk in parts()) S.ts[pk] = now; // lo de este dispositivo es el punto de partida
        persist(); return syncNow();
      }).then(function () { toast(S.sync && !S.sync.err ? 'Conectado. Ahora agrega tus otros dispositivos.' : 'No se pudo guardar en la nube'); route(); },
        function (e) { btn.disabled = false; btn.textContent = 'Conectar'; toast(e.message === 'nosql' ? 'Falta pegar y correr el código SQL (paso 2)' : e.message === 'badkey' ? 'La clave no es válida' : 'No se pudo conectar. Revisa la URL.'); });
    } else if (f.id === 'profform') {
      var n = document.getElementById('profname').value.trim(); if (!n) return;
      var p = { id: 'p' + Date.now(), name: n, color: COLORS[S.profiles.length % COLORS.length] }, kidc = document.getElementById('profkid');
      if (kidc && kidc.checked) {
        var pin = (document.getElementById('profpin').value || '').replace(/\D/g, '');
        if (pin.length !== 4) { toast('Elige un PIN de 4 números para salir del perfil infantil'); return; }
        p.kids = true; p.pin = pin; p.lim = +document.getElementById('proflim').value || 0; p.color = '#22c55e';
      }
      S.profiles.push(p); S.cur = p.id; save(); route();
    } else if (f.id === 'm3uform') {
      var u = document.getElementById('m3uin').value.trim();
      if (!/^https:\/\//.test(u)) { toast('Usa un enlace que empiece por https://'); return; }
      S.m3u.push(u); extraCh = null; save(); route();
    } else if (f.id === 'importform') {
      try {
        var d = JSON.parse(decodeURIComponent(escape(atob(document.getElementById('importin').value.trim()))));
        S.key = d.k || S.key; S.region = d.r || S.region; S.apps = d.a || S.apps; S.m3u = d.m || [];
        cache = {}; providers = null; extraCh = null; save(); toast('Configuración importada'); location.hash = 'inicio';
      } catch (err) { toast('Ese código no es válido'); }
    }
  });

  function handleLink() { // devuelve true si el enlace era una invitación
    var h = location.hash, C = window.KinoraCloud, d;
    if (!C || !/^#(unir|juntos|votar|sala)=/.test(h)) return false;
    try { d = C.unpack(h.slice(h.indexOf('=') + 1)); } catch (e) { toast('Ese enlace no es válido'); return false; }
    try { history.replaceState(null, '', location.pathname + '#inicio'); } catch (e) {}
    if (!d || !C.validUrl(d.u) || !d.k) { toast('Ese enlace no es válido'); return false; }
    if (h.indexOf('#sala=') === 0) {
      if (!d.c) return false;
      S.onb = 1; persist(); route();
      setTimeout(function () { roomOpen({ u: d.u, k: d.k, c: d.c, t: d.t, a: d.a, h: d.h, host: false }); }, 80);
      return true;
    }
    if (h.indexOf('#votar=') === 0) {
      if (!d.c || !d.o) return false;
      if (!S.sync || S.sync.u !== d.u) { S.cloud = { u: d.u, k: d.k }; }
      S.onb = 1; persist(); route();
      setTimeout(function () {
        vote = { host: false, code: d.c, opts: d.o, votes: {}, me: C.rnd(8), people: [], win: null };
        openLayer('<div class="qv" id="vote"></div>'); voteJoin({ u: d.u, k: d.k }); voteDraw();
      }, 60);
      return true;
    }
    if (h.indexOf('#unir=') === 0) {
      if (!d.f) return false;
      // al unirse, lo de la familia manda sobre lo que había en este dispositivo
      S.sync = { u: d.u, k: d.k, f: d.f }; S.ts = {}; S.gone = {}; S.joinFresh = true; lastParts = parts(); S.onb = 1; persist();
      if (!$layer.hidden) closeLayer();
      toast('Conectando con tu familia…');
      syncNow().then(function () { toast(S.sync && !S.sync.err ? 'Listo: este dispositivo ya está sincronizado' : 'No se pudo conectar. Revisa tu internet.'); route(); });
      return true;
    }
    if (!S.sync || S.sync.u !== d.u) { S.cloud = { u: d.u, k: d.k }; persist(); }
    var f = filmById(d.f);
    if (!f || f.col === 'bs') { toast('Esa película no está disponible'); return false; }
    if (f.col === 'ix' && !f.file) { route(); ixLoad(f).then(function () { playFilm(f.id, d.t || 0, { code: d.c, host: false, who: d.w }); }, function () { toast('Esa película no está disponible'); }); return true; }
    route();
    setTimeout(function () { playFilm(f.id, d.t || 0, { code: d.c, host: false, who: d.w }); }, 50);
    return true;
  }
  window.addEventListener('hashchange', function () { if (handleLink()) return; if (!$layer.hidden && S.onb) closeLayer(); route(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') syncNow(); });
  setInterval(function () { if (document.visibilityState === 'visible') syncNow(); }, 60000);
  setInterval(homeJoin, 20000); // conecta o reconecta el canal de la casa si la nube cambió
  // al abrir: «¿Quién va a ver?» y luego la intro (el toque permite el sonido)
  // Dentro de la app de Kinora para Android TV / Chromecast (ver android/): sin calendario ni compartir
  if (/KinoraTV\//.test(navigator.userAgent)) document.documentElement.classList.add('ktv');
  var hlsP = null;
  function loadHls() { // hls.js (400 KB) solo hace falta en navegadores sin HLS nativo: se carga después de abrir la app
    if (window.Hls) return Promise.resolve();
    return hlsP || (hlsP = new Promise(function (ok) { var sc = document.createElement('script'); sc.src = 'vendor/hls.min.js'; sc.onload = sc.onerror = function () { ok(); }; document.head.appendChild(sc); }));
  }
  window.KinoraLoadHls = loadHls;
  setTimeout(function () { if (!document.createElement('video').canPlayType('application/vnd.apple.mpegurl')) loadHls(); }, 4000);
  function launch() {
    setTimeout(goalWatch, 20000);
    if (location.hash === '#protector') { S.onb = S.onb || 0; loadFut().catch(function () {}); protectorOn(true); return; }
    setTimeout(homeJoin, 1500);
    if (handleLink()) return;
    syncNow();
    if (!S.onb || S.intro === false || !window.KinoraIntro) { route(); return; }
    window.KinoraIntro.who({ profiles: S.profiles, cur: S.cur, sound: S.introSnd !== false,
      onPick: function (id) { switchProf(id); },
      onDone: function () {},
      onManage: function () { if (current() === 'perfil') route(); else location.hash = 'perfil'; } });
  }
  launch();
  try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}
})();
