# DinoPixel Nostr

*Español · [English](README.en.md)*

**[Juega ahora: dino.hivescope.xyz](https://dino.hivescope.xyz/)**

Versión de [DinoPixel](https://github.com/rzazo24/dinopixel-game) para Nostr: entras con tu cuenta (extensión **NIP-07** o
firmante **NIP-46**), el ranking lleva tu nombre y tu foto, y tus récords se publican en Nostr. Sin cuenta se juega igual.

Un juego de correr y saltar al estilo del dinosaurio de Chrome, en pixel art a color, con **13 animales
desbloqueables**, cada uno con su propia habilidad. Se juega en el navegador y se puede instalar como **PWA**
(funciona sin conexión). El juego no tiene dependencias ni paso de compilación: HTML, CSS y JavaScript puros.

| Menú | Partida |
|---|---|
| ![Menú](docs/menu.png) | ![Partida](docs/game.png) |

## Cómo se juega

| Acción | Teclado | Táctil |
|---|---|---|
| Saltar | `Espacio` / `↑` / `W` | Toca la pantalla |
| Salto más corto | Suelta la tecla pronto | Toque corto |
| Caer rápido (en el aire) | `↓` / `S` | Desliza hacia abajo |
| Pausa | `P` / `Esc` | Botón ⏸ |
| Pantalla completa | `F` | Se activa al pulsar JUGAR |
| Efectos de sonido | `M` | Botón del menú |
| Música | `N` | Botón del menú |

Solo hay una acción: **saltar** (mantén para saltar más alto), y en el aire puedes **caer rápido**. Si pulsas saltar un
instante antes de aterrizar, el salto se guarda y sale al tocar el suelo. Pasar **muy cerca** de un obstáculo sin tocarlo da
**+20 puntos** (*¡Cerca!*), y la pantalla tiembla al romperse un escudo o al chocar. Salta los obstáculos del suelo y los pájaros bajos y medios
(estos, un poco más alto); por debajo de los pájaros altos se pasa sin hacer nada. Cada 700 puntos cambia
entre día y noche, y la velocidad aumenta con la puntuación: rápido al principio y cada vez más despacio. Sin combos, la mitad del aumento
llega hacia los cuatro minutos y casi el máximo, hacia los once; con buenos combos, más o menos en la mitad de tiempo. Los puntos de las
fases especiales no aceleran la carrera: al volver, sigues a la velocidad que llevabas.

**Obstáculos que se mueven:** desde 800 puntos, alrededor de 1 de cada 4 obstáculos de suelo se mueve más rápido que
el suelo, así que llega antes: una **planta rodadora** que bota (desierto), una **bola de nieve** (nieve) un
**coche** (ciudad), un **coco** que bota (selva) y una **roca** rodando (volcán). Nunca son más altos que un cactus pequeño, y el juego limita su velocidad para que no alcancen al
obstáculo de delante y formen un combo imposible.

**Ritmo:** desde 600 puntos salen, de vez en cuando, **secuencias** preparadas (escalera de cactus, cactus-pájaro bajo-cactus,
dos pájaros altos y un cactus, tres cactus seguidos) con huecos justos, seguidas de un respiro largo. Cada obstáculo
esquivado sin recibir un golpe suma al **combo** (arriba en el centro): con 10 todo puntúa **x2** y con 25, **x3**; un golpe
lo corta. Desde 500 puntos hay **monedas doradas** (valen 2) en sitios con riesgo: encima de un pájaro bajo o medio, o muy
altas sobre un cactus.

**Misiones y jefes:** cada partida trae **3 misiones** al azar (esquivar pájaros, recoger monedas, un combo, esquivas
por los pelos, monedas doradas, llegar a la segunda zona o superar un jefe) que dan 20–30 monedas; se ven en la pausa y
en la pantalla final. En los últimos 250 puntos de cada zona llega su **jefe**: una oleada de su obstáculo móvil
(*Tormenta de arena*, *Avalancha*, *Hora punta*, *Lluvia de cocos*, *Erupción*, *Noche de fantasmas*). Llegar a la zona
siguiente lo supera y da **+100 puntos**.

**Jefes en persona:** si han pasado al menos 40 segundos de carrera desde el último, en lugar de la oleada sale el propio jefe, a la
derecha, con sus ataques. Antes de cada disparo, una **franja roja** marca por dónde va a pasar: si es baja, salta; si es alta,
quédate en el suelo. Lo que cae del cielo avisa con su sombra.

| Zona | Jefe | Ataques |
| --- | --- | --- |
| Desierto | Rey cactus | espinas bajas y altas, plantas rodadoras |
| Nieve | Yeti | bolas de nieve que crecen al rodar, carámbanos |
| Ciudad | Semáforo loco | coches, autobuses (salto largo) y señales altas; su luz también avisa: rojo, quieto; verde, salta |
| Selva | Gorila | cocos que botan (unos se saltan, otros pasan por encima) y temblores |
| Volcán | Gólem de lava | grietas en el suelo, rocas y llamas |
| Cementerio | Calabaza gigante | fantasmas que casi desaparecen y murciélagos |
| Polo Norte | Cascanueces | regalos que caen, bolas de Navidad y bastones altos |

Tiene 3 ataques (4 desde la segunda vuelta, y más largos desde la tercera), uno por tramo de su barra de vida. En una pausa se le escapa
una **bomba**: si la coges saltando, se la devuelves, pierde su último ataque y suelta 12 monedas en vez de 6. Durante la pelea los
puntos avanzan a su propio ritmo hasta el final de la zona; a cambio, el premio (100, o 200 desde la segunda vuelta) se multiplica
por tu combo. En un duelo, sus ataques son los mismos para los dos.

**Fases especiales:** al superar el jefe de la segunda zona (3000 puntos) se despeja el camino y se abre un **portal**
que te lleva a un minijuego; al acabar sales por él y la carrera sigue donde estaba. Después sale otro tras un jefe, con al menos 2 minutos de carrera entre uno y otro. Hay siete y se **turnan** (el primero, al azar). Duran 40 segundos, completarlos da
**+250 puntos y 50 monedas** (10 más por cada vuelta, hasta 100) y, si te pillan o se acaba el tiempo, la carrera sigue y conservas lo ganado. En un duelo son iguales para los dos.

- **Laberinto**: deslizando el dedo (o con las flechas / WASD) recorres los pasillos comiendo migas (5 puntos) y monedas mientras te persiguen pájaros; una
  estrella los asusta 7 segundos y te deja atraparlos (50 puntos cada uno). Se genera al momento y desde la segunda vuelta hay un pájaro más.
  Los giros se pueden pedir por adelantado, hasta 3 seguidos, y uno pedido justo después de pasar el cruce también vale.
- **Cruce**: 3 tramos de carriles por los que pasa el obstáculo móvil de la zona (coches, bolas de nieve, cocos...). Tocar avanza un paso y deslizar te mueve
  en esa dirección (o flechas / WASD, y espacio para avanzar). Tienes 3 vidas: cada golpe te devuelve a la última franja segura. Cada fila nueva da 10 puntos
  y cada tramo, 50. En cada vuelta el tráfico va más rápido.
- **Fila de pollitos**: deslizando el dedo (o con las flechas / WASD) recoges 20 pollitos (20 puntos cada uno), que te siguen en fila; cuantos más llevas, más
  rápido vas. Si pisas la fila, los pollitos de ahí en adelante se escapan y hay que volver a recogerlos. Puedes pedir hasta tres giros por adelantado, uno
  pedido un pelín tarde aún cuenta y, si pides volver atrás, tu animal da la vuelta solo sin pisar la fila. Desde la segunda vuelta un pájaro rojo cruza el corral
  (un **!** avisa por dónde) y también rompe la fila.
- **Subida**: visto de lado. Tu animal salta solo y tú lo mueves con el dedo a los lados (o con las flechas / A y D) para subir de plataforma en plataforma
  hasta los 70 metros (6 puntos cada uno) mientras sube la lava. Las azules se mueven, las marrones se rompen al pisarlas (y vuelven a salir) y los muelles te
  lanzan más alto. Tienes 3 vidas: la lava te quita una y te lanza hacia arriba. En cada vuelta la lava sube más rápido y las plataformas son más estrechas.
- **Excavación**: un corte del terreno. Deslizando y manteniendo el dedo (o las flechas / WASD) cavas hacia ese lado, y al soltar paras; por un túnel vas más
  rápido que por la tierra. Hay que desenterrar 14 fósiles (25 puntos cada uno). Una roca sin tierra debajo tiembla y cae por el túnel: si te pilla, pierdes una
  de tus 3 vidas. Desde la segunda vuelta un topo cruza cavando (un **!** avisa por dónde) y deja rocas sin apoyo; si le cae una encima, ganas 50 puntos.
- **Lluvia de huevos**: las gallinas de la viga ponen huevos (la que va a poner, tiembla) y tú los coges con la cesta, moviéndote con el dedo a los lados (o con
  las flechas / A y D). Solo cuentan (15 puntos cada uno) al dejarlos en uno de los dos nidos, a los lados; hay que reunir 24. En la cesta caben 8 y los dorados
  valen por 3. Las piedras te quitan una de tus 3 vidas y rompen los huevos que lleves. En cada vuelta todo cae más rápido y hay más piedras.
- **Parejas**: 16 tarjetas con animales, boca abajo. Al empezar las ves todas unos 2 segundos (menos en cada vuelta) y después las levantas de dos en dos,
  tocándolas o con las flechas y espacio. Dos iguales se quedan (50 puntos y una moneda); dos distintas se vuelven a tapar, y si tocas otra no hace falta
  esperar. Son 8 parejas; no hay vidas: solo cuenta el reloj, que se para mientras las ves todas. Desde la segunda vuelta son 9 parejas y, cada dos fallos (cada fallo
  desde la tercera), dos tarjetas se cambian de sitio a la vista.

Para probar uno en concreto: `?stage=maze`, `?stage=cross`, `?stage=chicks`, `?stage=climb`, `?stage=dig`, `?stage=eggs` o `?stage=memo` en la dirección hace que siempre salga ese. Esas partidas no entran en el ranking.

**Monedas y objetos:** las monedas dan 10 puntos y salen en arco sobre algunos cactus (se cogen al saltarlos) o en
fila tras un obstáculo, a ras de suelo o en alto. Desde 400 puntos aparecen, de vez en cuando, un **escudo** (aguanta
un golpe, con cualquier animal; se acumulan) y un **imán** (atrae las monedas cercanas durante 6 s; si coges otro, el tiempo se suma), una **estrella** (+1 al
multiplicador de puntos durante 8 s: x1 pasa a x2, y un combo x3 a x4), un **reloj** (cámara lenta unos segundos: todo va un
35 % más despacio, también tus saltos) y un **cohete** (4 s volando tras una fila de monedas que sube y baja: lo llevas moviendo el dedo
arriba y abajo o con las flechas; nada te hace daño, si bajas te llevas los obstáculos por delante y el aterrizaje está protegido; lo que pasas volando no suma ni rompe el combo). Un contador bajo la
puntuación muestra las monedas de la partida frente a las que han pasado (por ejemplo **12/15**: se te han escapado 3; al acabar se ve también cuántas perdiste), y el **monedero** de la esquina del menú, las monedas que puedes gastar.

**Tienda:** las monedas se gastan en la **Tienda** (botón del menú, o tocando el monedero): desbloquear el siguiente animal sin
acabar su prueba (de 500 monedas, el gato, a 12 000, el mapache), comprar **colores** (Dorado,
Sombra, Hielo, Chicle; 300 cada uno) o **sombreros** (Gorra 150, Chistera 250, Vaquero 300, Papá Noel 400, Corona 600).
**Accesorios con poderes** (uno por animal): **Botas con muelles** (500, saltas un 15 % más alto),
**Bufanda magnética** (400, el imán dura 10 s y atrae desde más lejos), **Collar de la suerte** (600, salen monedas
tras muchos más obstáculos) y **Gafas de aviador** (700, los pájaros salen más lejos y un **!** rojo en el borde avisa
de que vienen). En el ranking (global y por animal), las puntuaciones hechas con un accesorio llevan su icono junto al animal, un
**\*** y van en naranja, con una leyenda debajo; las hechas con alguna mejora comprada, un **+**.
**Mejoras** (pestaña *Mejoras*, valen para todas las partidas y todos los animales, 5 niveles cada una a 100, 250, 500,
1000 y 2000 monedas): **Imán duradero** (+1 s de imán por nivel), **Más potenciadores** (potenciadores más a
menudo: del 10 % al 16 % de los obstáculos) y **Fiebre del oro** (monedas doradas más a menudo: del 30 % al 60 %).
Colores, sombreros y accesorios se compran una vez, sirven para todos los animales y se elige cuál lleva cada uno; se ven en la
partida y en el menú. El monedero
muestra el saldo; lo gastado no resta progreso a los logros de monedas.

**Bloques:** las monedas que recoges se «minan» como en una cadena de bloques. Cada 21 cierran un bloque: el cubo junto al contador se va llenando y, al
cerrarse, avisa (*Bloque #58 minado*). La pestaña **Bloques** de **Logros** es un explorador: tu cadena dibujada como una fila de cubos enlazados, con el
que se está llenando delante y los últimos 40 detrás. Al tocar uno se ve con qué animal, cuándo y a cuántos puntos lo cerraste, qué monedas
lleva, cuántos intentos costó y su hash SHA-256, que incluye el del anterior y empieza por `000`. Al abrirla, el juego comprueba que todo encaja.
El botón **¿Y si hago trampa?** cambia los puntos de un bloque en una copia de prueba y enseña cómo se rompe la cadena desde ahí.
Las monedas que ya tenías cuentan como bloques sin detalles. Es un adorno: no cambia las monedas que ganas ni los precios, cada bloque son unos
milisegundos de cálculo, y son monedas de juego, sin valor fuera de él. Las monedas de premios y las del modo Zen no minan.

**Reto del día:** cada día hay un reto distinto (el mismo todo el día, se renueva a medianoche): llegar a X puntos
con un animal, recoger X monedas, esquivar X pájaros u obstáculos, o aguantar X segundos, siempre en una
partida. Da 50–70 monedas, +10 por cada día seguido de racha (hasta +50). Se ve en el botón **Reto** del menú y en la
pantalla de inicio de partida. Las monedas de premio se pueden gastar, pero no cuentan para los logros de monedas.

**Retos semanales:** cada semana (de lunes a domingo) hay 3 retos que suman todas las partidas de la semana:
recoger 250–400 monedas, esquivar 30–50 pájaros o 300–500 obstáculos, superar 3–5 jefes, jugar 15–25 partidas o
completar 6–10 misiones. Dan 300 o 400 monedas cada uno. Los objetivos crecen con tu récord al empezar la semana: con más de 3000 puntos,
9–15 jefes o 12–20 misiones, y con más de 7500, 15–25 jefes, 24–40 misiones o 750–1200 monedas. Se ven, con su barra de progreso, en el botón **Reto** del menú.
Las partidas en modo Zen no cuentan.

**Fantasma del récord:** una silueta blanca y translúcida de tu animal, con el letrero *RÉCORD*, corre por delante
cuando te acercas a tu mejor puntuación con ese animal. Cuando la adelantas aparece *¡Nuevo récord!*. No sale en la
primera partida ni en modo Zen.

**Duelos por enlace:** al terminar una partida, **Retar a un amigo** manda un enlace con tu puntuación, tu animal, el modo
y tu apodo. Quien lo abre ve el reto en el menú y, con el animal que quiera, corre el **mismo recorrido** (la misma
secuencia de obstáculos), con la silueta de tu animal corriendo donde acabó tu partida. Si te adelanta, gana el duelo (logro
*Duelista*) y puede devolverte el reto. Se puede intentar las veces que haga falta. Los duelos dan monedas y cuentan para
los récords propios, pero no entran en el ranking, porque el recorrido se puede practicar.

**Carrera del día:** cada día, a las 00:00 UTC, hay un recorrido nuevo y un animal nuevo, los mismos para todos; se corre con ese animal aunque no lo
tengas. Tres intentos al día, que se gastan al empezar, y cuenta el mejor. Los accesorios y las mejoras de la tienda no hacen nada, siempre es el modo
normal y la velocidad es la de serie (80 % con ratón, 100 % en pantalla táctil). Ves las siluetas de los cinco mejores, y la de tu mejor intento, por
donde iban en ese segundo de su carrera, y una barra con la posición de todos. Tiene su propia clasificación, con quién ganó ayer. No cuenta para el ranking ni para tus
récords, porque el recorrido se puede aprender; las monedas, los retos y las pruebas de los animales, sí. Las zonas cambian con los puntos, así que a quien va por delante
le llegan antes. Se puede correr sin cuenta (el límite de intentos lo lleva entonces el navegador) y entrar después para que cuente. El enlace `/?race` la abre directamente.

**Estadísticas:** pestaña dentro de **Logros** con partidas, tiempo jugado, mejor puntuación, saltos, esquivas,
monedas recogidas y gastadas, y el récord de cada animal.

**Zonas:** cada 1500 puntos cambias de escenario, con transición de colores y aviso: **Desierto** (cactus),
**Nieve** (muñecos de nieve y pinos) y **Ciudad** (conos y bocas de incendio, con edificios al fondo), **Selva** (arbustos y tocones) y **Volcán**
(rocas y rocas de lava). Después empieza otra **vuelta**.
Los obstáculos fijos de cada zona tienen el mismo tamaño, así que cambia el paisaje, no la dificultad.
Cada zona tiene su propio paisaje de fondo en varias capas que se mueven a distinta velocidad: mesetas y saguaros, montañas nevadas con
cabañas, rascacielos que encienden las ventanas de noche, selva con luciérnagas, volcanes que humean, colinas con cruces y una
capilla (Halloween) o auroras boreales (Navidad). Los fondos van en tonos suaves y sin borde negro, para que los obstáculos destaquen.

**Vueltas:** al pasar la última zona (7500 puntos; 9000 en Halloween y Navidad, que tienen seis zonas) empieza otra vuelta, cada una con su
clima: la 2 trae **viento** (unas rachas con las que flotas más al saltar), la 3 **niebla** (los obstáculos se ven más tarde), la 4
**tormenta** (lluvia, relámpagos suaves y más obstáculos que se mueven), y la 5 y la 6 los combinan; después se repiten. Cada
vuelta da de 50 a 150 monedas. Desde la segunda, los **jefes** duran más (350 puntos), traen pájaros y dan **+200 puntos**. Con
la opción de reducir movimiento del dispositivo no hay relámpagos.

Desde la segunda vuelta las zonas salen **en otro orden** (sorteado con la semilla de la partida, así que en un duelo es el mismo) y con
**otra luz**: atardecer, verde mar, violeta y rosa. Y aparecen obstáculos nuevos, que ocupan el sitio de parte de los fijos:

- **Agujeros** (vuelta 2): no hay suelo, hay que saltarlos. Los del volcán tienen lava.
- **Pájaros rojos** (vuelta 3): vienen altos, pero bajan en picado antes de llegar: se saltan.
- **Rocas que caen** (vuelta 4): su sombra, con dos marcas que parpadean, dice dónde caerán; después se saltan como las demás.

**Eventos sorpresa** (desde la vuelta 2, como mucho uno por zona y con al menos 45 s de carrera entre dos): se anuncian con el camino despejado, duran
de 8 a 10 s, nunca coinciden con un jefe y superarlos da **+100 puntos**.

- **Lluvia de monedas**: sin obstáculos; las doradas (valen 2) se quedan a la altura de un salto.
- **Gravedad baja**: saltas mucho más alto y caes despacio; los obstáculos vienen más separados.
- **Bandada**: solo pájaros, altos, medios y bajos.
- **Apagón**: solo ves lo que tienes cerca.

**Ventajas**: al completar cada vuelta la carrera se detiene y eliges **1 de 3 ventajas**, que duran toda la partida (como mucho una elección por minuto de
carrera). Se elige tocando, con las teclas 1, 2 y 3 o con las flechas e Intro; el primer medio segundo largo no cuenta, para que un toque de salto no elija por ti.
Las que tienes se ven abajo a la derecha y en la pausa. En un duelo, los dos reciben la misma oferta. En zen, si empiezas en una vuelta avanzada eliges una al salir.

| Ventaja | Qué hace |
|---|---|
| Escudos | Uno al elegirla y otro cada 40 s, hasta 3 (no sale en zen) |
| Monedas dobles | Cada moneda vale por dos |
| Imán fijo | Atrae siempre las monedas cercanas |
| Combo rápido | x2 con 6 esquivados y x3 con 15 |
| Más poder | Salen el doble de potenciadores |
| Doble salto | Otro salto en el aire (al gato no le sale: ya lo tiene) |
| Más tiempo | Los potenciadores duran un 50% más |
| Segunda vida | Te salva una vez de perder; luego puede volver a salir (no sale en zen) |
| Temerario | Pasar muy cerca da 40 puntos en vez de 20 |

## Halloween (del 24 de octubre al 2 de noviembre)

Durante esos días el juego se disfraza solo, sin tocar nada:

- **Ambiente:** los pájaros son **murciélagos**, las monedas son **caramelos**, salen **calabazas** entre los cactus,
  la noche llega antes (a los 350 puntos) y es morada, con luna llena naranja. El menú se tiñe de morado y naranja,
  con murciélagos, calabazas y un *¡Feliz Halloween!*.
- **Zona Cementerio:** sexta zona después del volcán, con lápidas y calabazas, un **fantasma** flotante como obstáculo
  que se mueve y su propia canción tétrica.
- **Tienda de temporada:** sombreros **Bruja** (250) y **Calabaza** (350), y colores **Zombi** y **Fantasma** (300).
  Solo se venden esos días, pero lo que compres se queda para siempre.
- **Reto especial el 31:** *Truco o trato*, recoge 31 caramelos en una partida (100 monedas).
- **Logro *Truco o trato*:** recoge 100 caramelos en Halloween.

Para probarlo fuera de fecha: `?season=halloween` en la URL (y `?season=off` para quitarlo).

## Navidad (del 15 de diciembre al 6 de enero; en 2026, desde el 8 de noviembre)

- **Ambiente:** **nieva** en todas las zonas, las monedas son **regalos** y salen **árboles de Navidad** entre los
  obstáculos. El menú se viste de verde y rojo, con nieve cayendo, dos árboles y un *¡Feliz Navidad!*.
- **Zona Polo Norte:** sexta zona después del volcán, con regalos gigantes y árboles de Navidad, un **trineo
  desbocado** como obstáculo móvil, su jefe (*Trineo desbocado* o el *Cascanueces* en persona) y su propia canción navideña.
- **Tienda de temporada:** gorros **Reno** y **Gorro de elfo** (300), y colores **Elfo** y **Jengibre** (300).
  Solo se venden esos días, pero lo que compres se queda para siempre.
- **Reto especial el 25:** recoge 25 regalos en una partida (100 monedas).
- **Logro *Feliz Navidad*:** recoge 100 regalos en Navidad.
- **Nochevieja y Año Nuevo (31 de diciembre y 1 de enero):** es de noche toda la partida, con **fuegos artificiales**
  en el cielo (no salen si el dispositivo pide menos movimiento), las monedas son **uvas** y el menú felicita el año.
  Reto especial del 31: tomar las **12 uvas** en una partida (120 monedas).
- **Reyes (5 y 6 de enero):** la **estrella** guía a los tres Reyes en camello por las colinas. Reto especial del 6: recoger
  30 regalos en una partida (100 monedas).

Para probarlo fuera de fecha: `?season=christmas`, `?season=newyear` o `?season=kings`. Si la app se queda abierta de un
día para otro, al volver al menú se recarga sola cuando cambia la temporada.

## Modos

Botón **Modo** del menú (se recuerda en cada dispositivo):

- **Normal**: el juego de siempre.
- **Difícil**: empieza más rápido (7,5 en vez de 6), llega a una velocidad máxima mayor (15 en vez de 11) y mucho antes, y salen muchos
  más pájaros, desde los 150 puntos. Cuenta para todo, y en el ranking la puntuación lleva la marca **DIF**.
- **Zen**: no puedes perder (un golpe solo parpadea y corta el combo) y, con el botón **Empezar**, puedes salir en
  cualquier zona o vuelta que ya hayas alcanzado. No cuenta para nada: ni récords, ni ranking, ni monedas, ni logros, ni
  misiones. Sirve para practicar.

## Animales y habilidades

Empiezas con el dino; cada uno de los demás se desbloquea con una **prueba**, de una en una y por orden. Cuenta lo que haces entre todas tus partidas
(menos en zen) desde que se abrió el anterior; el menú dice cuál toca y cuánto llevas. Quien ya tenía animales con las reglas de antes (con la mejor
puntuación, hasta el 1 de enero de 2027) los conserva.

Si una prueba se resiste, el **siguiente** animal se puede comprar en la tienda. Y para vivirlo otra vez, **Empezar de cero los animales**, en *Ajustes*,
te deja solo con el dino; conservas monedas, récords, logros y las demás compras.

| Animal | Prueba | En la tienda | Habilidad |
|---|---|---|---|
| Dino | Desde el principio | - | Clásico, sin habilidad |
| Gato | 1000 puntos en una partida | 500 | **Salto doble**: un segundo salto en el aire |
| Perro | Esquiva 200 obstáculos | 1000 | **Escudo**: empieza cada partida con un escudo (se suma a los que recoja); solo ese cuenta para el logro *Escudo de hierro* |
| Conejo | Salta 400 veces | 1500 | **Salto alto** |
| Gallina | Completa 2 fases especiales | 2000 | **Planeo**: mantén pulsado al caer |
| Pingüino | Recoge 1000 monedas | 3000 | **Patinador**: suma un 50 % más de puntos |
| Rana | Supera 60 jefes de zona | 4000 | **Supersalto**: se carga sola mientras corre por el suelo; tras ~¾ s sin saltar, el siguiente salto es mucho más alto (una barra amarilla encima avisa) |
| Zorro | Esquiva 250 pájaros | 5000 | **Esquiva**: el primer pájaro que le toca lo atraviesa; luego se recarga en 8 s (barra naranja = lista) |
| Tortuga | Completa 10 vueltas | 6000 | **Caparazón**: los pájaros no le hacen daño |
| Erizo | Esquiva 1500 obstáculos | 7500 | **Bola**: en el aire, al deslizar hacia abajo (o pulsar abajo) cae hecho una bola y rompe el obstáculo que aplaste: +30 puntos (por el combo), cuenta como esquivado y rebota, así que puede encadenar otro. Al caer rueda un instante. Si no rompe nada, tarda algo más de 1 s en poder repetirla (barra blanca). Los agujeros y los temblores no se rompen |
| Canguro | Completa 5 fases especiales distintas | 9000 | **Rebote**: si saltas justo al tocar el suelo (un instante antes o después), cada salto seguido llega más alto, hasta el tercero (tres cuadritos encima lo indican). A la altura máxima, cada rebote da +20 puntos (por el combo). Soltar antes acorta el salto, como siempre |
| Rino | Supera 200 jefes de zona | 10500 | **Embestida**: derriba el primer obstáculo del suelo que toque, sin perder el combo; luego se recarga en 20 s (barra naranja = lista). No sirve con pájaros, agujeros ni temblores |
| Mapache | Recoge 5000 monedas | 12000 | **Manos largas**: atrae siempre las monedas cercanas y una de cada 5 vale doble (en la carrera; no en las fases especiales) |

Los récords se guardan por animal en el navegador (`localStorage`).

## Logros

44 logros con aviso en pantalla al conseguirlos, que dan 25, 50 o 100 monedas según lo difícil que sea cada uno (también los que ya tenías), y una pantalla **Logros** (botón del menú) con el progreso de cada
uno. Entre ellos: puntuaciones (500 a 7000), partidas jugadas, saltos, obstáculos y pájaros esquivados, monedas (100 y 1000), aguantar 2 minutos, uno por habilidad (doble salto del gato, escudo del perro, planeo de la gallina, deslizar del
pingüino, bola del erizo, rebote del canguro, embestida del rino, monedas dobles del mapache), 1500 con cada animal, desbloquear los 13, entrar en el top 3 del ranking, ser el número 1 de la semana, completar 7 retos diarios, un combo de 50, completar una vuelta a todas las zonas, usar los 5 potenciadores, completar un laberinto, un cruce, una fila de pollitos, una subida, una excavación, una lluvia de huevos y una fase de parejas, superar los 4 eventos sorpresa, elegir 5 ventajas distintas, superar a 5 jefes distintos en persona, compartir, ganar un duelo, recoger 100 caramelos en Halloween y 100 regalos en Navidad. Se guardan en el
navegador (`localStorage`); los que ya cumplas al abrir el juego se marcan solos, sin avisos.

## Ajustes

Velocidad, efectos, música, volumen, vibración, idioma y **Consejos** están juntos en el botón **Ajustes** del menú.
**Consejos** (tutorial): la primera vez que aparece cada cosa (saltar, caer rápido, pájaros, monedas, monedas doradas,
escudo, imán, estrella, reloj, cohete, obstáculos que se mueven, combo, esquivas por los pelos, jefes, misiones) sale un consejo corto en la
partida, una sola vez. Se pueden quitar; al volver a activarlos, el tutorial empieza de nuevo.

- **Pausa**: Seguir, velocidad, volumen, pantalla completa, ranking, logros, ayuda y volver al menú.
- **Velocidad** (60–100 %): ralentiza todo el juego por igual. Por defecto 100 % en móvil y 80 % en PC.
- **Volumen** (botón del menú y de la pausa): 25, 50, 75 o 100 %, para música y efectos a la vez, con un pitido para
  oír el nivel. Se recuerda.
- **Efectos** (`M`): sonidos generados con WebAudio (no hay archivos de audio). Un tic suave cada 500 puntos (con un
  parpadeo del marcador), un arpegio al conseguir un logro y una fanfarria al desbloquear un animal.
- **Música** (`N`): chiptune generado en directo, sin archivos de audio, así que funciona sin conexión. Cada zona tiene su canción,
  con versión de día y de noche: el desierto en tono mayor (menor de noche), la nieve tranquila y con melodía de
  campanita, y la ciudad más rápida, con bajo en corcheas y bombo en cada tiempo; la selva
  alegre, con melodía de marimba, y el volcán grave y oscuro, el más rápido. Las fases especiales tienen su propia melodía, que cada una toca con
  su tono, su instrumento y su ritmo (la subida, la más rápida; las parejas, la más tranquila); al volver, la canción de la zona sigue por donde iba. El tempo sube con la velocidad del juego (y con el ajuste de
  velocidad), y al ir más rápido entran el charles y el bombo. Se pausa con la pausa y se corta al morir; el menú
  es silencioso. Los efectos y la música se activan por separado y se recuerdan.
- **Vibración**: solo en Android (en iPhone no aparece el botón: Safari no permite vibrar desde una web).
- **Idioma**: español o inglés. Se elige solo según el idioma del navegador y se cambia con el botón *English* / *Español* del menú.
- **Ranking**: botón *Ranking* del menú y de la pausa (ver más abajo), con opción de borrar tus datos.
- **Ayuda**: botón *Ayuda* del menú y de la pausa (o la tecla `H`), con controles, animales y consejos.

## Tu cuenta de Nostr

Botón **Entrar** del menú. Tres formas, y en ninguna ve el juego tu clave secreta:

- **Extensión del navegador** (NIP-07), si hay una.
- **App firmante** (NIP-46): un QR `nostrconnect://` para Amber, Clave y similares, o un enlace para abrirla en el mismo móvil.
- **Dirección `bunker://`** (NIP-46), pegada a mano. No se guarda.

Se firma **una sola vez**: un evento `kind 27235` (NIP-98) que solo vale para este sitio, durante 10 minutos y una vez. A cambio
el servidor da una cookie de sesión (`HttpOnly`, `SameSite=Strict`; 180 días desde el último uso), así que el firmante no hace
falta mientras juegas. Con
[HiveScope Bunker](https://github.com/rzazo24/hivescope-bunker) hay un perfil que solo firma esta entrada y los
retos del juego (con `panel` en vez del segundo `dino`, solo la entrada):

```bash
./hivescope-bunker add dino dino --url https://dino.hivescope.xyz/
```

La criptografía ([signer/](signer/), empaquetada en `js/vendor/signer.js` con `npm run signer`) solo se descarga al abrir esa pantalla.

## Publicar un reto

Al terminar una partida, **Publicar en Nostr** prepara una nota con tu puntuación y el enlace del duelo (o el de la carrera del día). Puedes cambiar el texto y el idioma;
nada se firma hasta que pulsas *Publicar*. Sale de tu cuenta a los relés de escritura de tu lista (NIP-65), directamente desde el
navegador: nuestro servidor no interviene.

Para firmarla hace falta tu firmante. Con extensión, se le pide en el momento. Con firmante remoto, el juego guarda la conexión en ese dispositivo
(una clave propia de la app, nunca la tuya) solo si lo eliges al entrar o al publicar el primer reto. No viaja con la partida, se borra al salir y
con *Olvidarlo* en tu cuenta.

## Tu partida, en la cuenta

Con la cuenta puesta, el progreso se guarda solo: récords, monedas, compras, aspectos, logros, estadísticas y retos. Los ajustes del
dispositivo (velocidad, volumen, idioma...) no viajan. Se guarda al terminar cada partida, al comprar y al salir de la app, y al entrar
en otro dispositivo se recupera.

Si la cuenta y el dispositivo tienen partidas distintas (jugaste sin conexión, o antes de entrar), el juego enseña las dos y eliges con cuál
te quedas: nunca se machaca una sin preguntar. Al salir de la cuenta, el progreso sigue en el dispositivo.

La copia está en nuestro servidor, sin publicar nada en Nostr. Endpoints: `GET /api/save?have=<versión>` y `POST /api/save`
(`{ data, rev, bases, force }`).

## Ranking global

Dos periodos: **Semana** (se reinicia cada lunes a las 00:00 UTC) e **Histórico**, cada uno con tablero global y uno por
animal (los 20 primeros y tu posición). El nombre y la foto salen de tu perfil de Nostr; la foto pasa por nuestro servidor,
así que quien la aloja no ve a los jugadores.

- **En Nostr:** tu mejor puntuación con cada animal se publica como evento `kind 30762`, el
  [borrador de puntuaciones de Gamestr](https://github.com/teamgamestr/gamestr/blob/master/NIP.md), firmado por la **clave del
  juego** y con tu clave pública en `p`. Si lo firmase cada jugador, cualquiera podría publicar la puntuación que quisiera.
- **Trampas:** no hay protección perfecta en un juego de navegador. El servidor firma cada partida al empezar y la acepta una sola vez;
  el juego le va contando los puntos cada 8 segundos, y no se admite más de lo que se puede ganar en ese tiempo (medido haciendo
  que el juego se juegue solo sin fallar). Un récord que no cuadra con lo que se ha visto, o de más de 50 000 puntos, queda **en
  revisión**: ni sale en el ranking ni se publica hasta que alguien lo mira. Frena las trampas fáciles, no un robot hecho a medida.
  Las partidas con `?stage=`, `?extras=` o `?season=` no cuentan.
- **Sin conexión:** la puntuación se guarda y se envía cuando vuelva la red.
- **Privacidad:** se guardan tu clave pública, el nombre y la foto de tu perfil, tus mejores puntuaciones y tu partida. La IP se usa un
  momento, en memoria, para limitar envíos. *Borrar mis datos* lo elimina todo del servidor (si una cuenta está expulsada del ranking, se conserva solo ese dato) y pide a los relés que borren los
  eventos (NIP-09); los relés suelen hacer caso, pero no se les puede obligar.
- **Carrera del día:** el servidor guarda tu mejor resultado de cada día durante una semana, cuántos intentos llevas y los puntos que tenías cada pocos
  segundos, que es lo que dibuja tu silueta a los demás y se borra al acabar el día siguiente. No se publica en Nostr. *Borrar mis datos* también lo elimina.
- **Cuánto se juega:** el servidor suma las veces que se abre el juego y las partidas de cada día, también sin cuenta: cuántas empiezan y cuántas
  acaban, en qué modo, entre qué puntos, si había una cuenta puesta y si era la primera en ese dispositivo. Solo guarda los totales: ni IP, ni identificadores, ni una
  línea por partida.

El servidor está en [server/](server/): Node 24, SQLite y `nostr-tools`. Endpoints: `GET /api/challenge`, `POST /api/login`,
`POST /api/logout`, `GET /api/me`, `GET /api/start`, `POST /api/beat`, `POST /api/open`, `POST /api/end`, `POST /api/score`, `GET /api/ranking?board=all|dino|…&period=week|all`,
`GET /api/race`, `GET /api/race/course`, `POST /api/race` y `POST /api/delete`.

### Cuidar del ranking

```bash
./scripts/admin.sh pending            # récords en revisión: quién, cuánto y por qué
./scripts/admin.sh approve 3          # al ranking y a Nostr
./scripts/admin.sh reject 3           # se descarta
./scripts/admin.sh top                # el ranking, con el npub de cada uno
./scripts/admin.sh race 2027-01-02    # la carrera de un día (hoy si no se dice); las que esperan salen en pending como r12
./scripts/admin.sh remove npub1...    # quita sus puntuaciones (puede seguir jugando)
./scripts/admin.sh ban npub1... motivo   # las quita y no admite más; unban lo deshace, bans los lista
./scripts/admin.sh plays 30           # cuánto se ha jugado en los últimos 30 días (14 si no se dice)
```

Al quitar una puntuación publicada se pide a los relés que la borren (NIP-09).

## Tests

Node 24+, Chrome/Chromium y `npm ci`.

```bash
npm test                  # sintaxis + API + juego en Chrome (unos 10 min)
npm run test:server       # solo la API (unos segundos)
node tests/ui.test.mjs    # solo el juego
```

Los tests arrancan un relé y un firmante de mentira, el servidor real con la base de datos en memoria, y manejan Chrome por
DevTools con la misma política de seguridad (CSP) que en producción. El juego expone `window.__dp` solo si la URL lleva
`?test=1`. Si Chrome no está en el `PATH`, define `CHROME_BIN`.

## Compartir

Al morir aparece el botón **Retar a un amigo** (en modo Zen, **Compartir**, sin duelo): abre el menú de compartir del móvil (o copia el texto y el enlace al
portapapeles en escritorio). El enlace al juego muestra una vista previa con imagen en WhatsApp, Telegram y redes
(`og-image.png`, generada con el propio juego: `node scripts/make-og.mjs`).

El duelo va entero en el enlace, sin guardar nada en el servidor: `/?duel=<semilla>.<puntos>.<animal>.<n|h>.<nombre>`
(`h` = modo difícil; el nombre es opcional). Cada obstáculo se sortea solo con la semilla y su número de orden, así que el
recorrido coincide aunque las puntuaciones se separen; lo que depende de los puntos (zona, pájaros, jefes) puede variar.

## Ejecutarlo en local

```bash
npm ci
npm run dev     # abre http://localhost:8080
```

Incluye el ranking, con la base de datos en memoria y sin relés: no se publica nada.

## Desplegar

```bash
./scripts/deploy.sh ~/proyectos/nostr-relay-khatru dino.hivescope.xyz
```

Construye el contenedor de la API ([deploy/compose.yml](deploy/compose.yml)), sin puertos publicados, copia el sitio y añade su
bloque al Caddy del relé, que valida antes de recargar. La primera vez crea la clave del juego en `~/.config/dinopixel/key`
(solo enseña la pública); los datos van en `~/.local/share/dinopixel`. **Haz copia de las dos cosas**: sin la clave no se
pueden actualizar ni borrar los récords ya publicados. [scripts/backup.sh](scripts/backup.sh) guarda ambas (la clave, en claro) y explica
cómo restaurarlas.

## De pie o tumbado

En el móvil se juega como lo sujetes. De pie se ve el mismo ancho de camino que tumbado (un poco menos, nunca más), con más cielo arriba y el suelo abajo para el pulgar; los saltos, la velocidad y los
puntos son los mismos. El laberinto y los pollitos se dibujan girados un cuarto de vuelta, con el mismo recorrido. Si giras el móvil a media partida, se pone en pausa. En Android, el menú de pausa
tiene un botón para elegir la postura aunque el giro esté bloqueado. La carrera del día se corre siempre en horizontal, para que todos vean lo mismo.

## PWA: publicar una versión nueva

El service worker guarda los archivos en una caché con nombre. Para que los usuarios reciban un cambio y vean el
aviso **"Nueva versión"**, sube el número de `CACHE` en [sw.js](sw.js) en cada publicación:

```js
const CACHE = 'dinopixel-nostr-v17';   // -> 'dinopixel-nostr-v18', ...
```

Notas de instalación:

- **Android (Chrome):** menú ⋮ → *Instalar aplicación*. Se abre a pantalla completa, sin barra de estado ni botones del sistema. Si ya la tenías instalada, Chrome actualiza la app solo en un día o así; para verlo ya, desinstálala y vuelve a instalarla.
- **iPhone/iPad:** Safari → Compartir → *Añadir a pantalla de inicio*. iOS no permite fijar la orientación ni
  vibrar; con el móvil de pie se juega en vertical, salvo la carrera del día, que pide girarlo.
- Si ya habías instalado una versión antigua como acceso directo, bórrala y vuelve a instalarla.

## Estructura

```
index.html      menú, escenario del juego, overlays y etiquetas de vista previa (Open Graph)
style.css       interfaz pixel (botones biselados, iconos, adaptación a móvil/notch)
js/             el juego, dividido por temas y cargado en este orden:
  i18n.js         idioma (español/inglés) y traducción de la página
  sprites.js      constantes, sprites de animales y obstáculos
  helpers.js      utilidades, paletas de día/noche y zonas
  canvas.js       canvas a resolución nativa y márgenes del notch
  audio.js        efectos, música chiptune y vibración
  progress.js     desbloqueos, logros y habilidades
  chain.js        bloques: la cadena de las monedas recogidas
  duel.js         duelos por enlace y recorridos con semilla
  engine.js       estado, obstáculos, física y colisiones
  scenery.js      cielo, paisaje de cada zona y suelo
  render.js       dibujo del juego y fuente pixel
  maze.js         fases especiales: lo común y el laberinto
  cross.js        fase especial: el cruce
  chicks.js       fase especial: la fila de pollitos
  climb.js        fase especial: la subida
  dig.js          fase especial: la excavación
  eggs.js         fase especial: la lluvia de huevos
  memo.js         fase especial: las parejas
  portal.js       el portal y el iris con los que se entra y se sale de ellas
  events.js       eventos sorpresa de las vueltas
  boss.js         jefes de zona en persona
  perks.js        ventajas que se eligen al completar una vuelta
  controls.js     iconos, volumen, velocidad, bucle, pausa y entrada
  screens.js      ayuda, compartir y logros
  ranking.js      ranking online
  account.js      cuenta de Nostr: entrar y salir
  daily.js        reto del día
  post.js         publicar un reto como nota
  cloud.js        guardado de la partida en la cuenta
  race.js         carrera del día
  vendor/signer.js  NIP-07 y NIP-46, generado desde signer/
  menu.js         menú, ajustes, instalación, PWA y gancho de tests
sw.js           service worker (caché, aviso de nueva versión)
server/         la API: cuentas, ranking y publicación en Nostr
signer/         fuente de js/vendor/signer.js
deploy/         contenedor y bloque de Caddy
tests/          tests automáticos (API y navegador)
manifest.json   datos de la PWA
icons/          iconos de la app
fonts/          Press Start 2P (licencia OFL)
docs/           capturas del README y del manifest
og-image.png    imagen de vista previa al compartir el enlace (1200x630)
```

Cómo está hecho, por si quieres tocarlo:

- **Sprites** definidos como texto en [js/sprites.js](js/sprites.js) (`ANIMALS`), con contorno automático. Para añadir un animal, copia una entrada y define su cuerpo, patas y habilidad.
- **Resolución nativa**: el canvas usa los píxeles reales de la pantalla con escala entera, así que el pixel art
  se ve nítido en cualquier densidad.
- **Texto e iconos pixel** dibujados desde mapas de bits, sin imágenes.

## Licencia

El código y el arte de este proyecto se publican bajo la licencia [MIT](LICENSE). La fuente Press Start 2P
(en `fonts/`) mantiene su propia licencia, la [SIL OFL 1.1](fonts/OFL.txt), y las librerías incluidas en `js/vendor/signer.js`,
[las suyas](js/vendor/LICENSES.txt).

## Créditos

- Fuente [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) de CodeMan38, bajo licencia
  [SIL Open Font License 1.1](fonts/OFL.txt).
- Inspirado en el dinosaurio sin conexión de Chrome. El arte y el código del juego son originales; la criptografía es de
  [nostr-tools](https://github.com/nbd-wtf/nostr-tools) y [noble](https://paulmillr.com/noble/), y el QR, de [uqr](https://github.com/unjs/uqr).
