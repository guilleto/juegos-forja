'use strict';
// Bancos de contenido original de Fiesta Forja. Puedes agregar más al final de cada lista.
const lista = s => s.split('|').map(x => x.trim()).filter(Boolean);

// Palabras para dibujar y hacer mímica
const faciles = lista(`casa|árbol|sol|luna|estrella|flor|perro|gato|pez|pájaro|mariposa|culebra|vaca|cerdo|caballo|gallina|pato|conejo|ratón|elefante|jirafa|león|mono|tortuga|araña|abeja|rana|ballena|pingüino|oso|
carro|bus|avión|barco|bicicleta|moto|tren|cohete|globo|cometa|balón|muñeca|trompo|guitarra|tambor|piano|campana|vela|regalo|moño|árbol de Navidad|muñeco de nieve|reno|trineo|pesebre|ángel|buñuelo|corona|
pizza|helado|torta|banano|manzana|piña|sandía|uvas|zanahoria|mazorca|huevo|pan|queso|arepa|empanada|café|leche|sopa|cuchara|tenedor|olla|taza|botella|vaso|plato|
silla|mesa|cama|puerta|ventana|escalera|lámpara|reloj|televisor|teléfono|libro|lápiz|tijeras|llave|paraguas|sombrero|gafas|zapato|camisa|media|bota|guante|bufanda|maleta|escoba|
nube|lluvia|arco iris|montaña|río|playa|volcán|isla|fuego|corazón|mano|pie|ojo|boca|nariz|diente|bebé|abuela|payaso|pirata|
búfalo|zorro|lobo|tigre|cebra|burro|oveja|cabra|gallo|pollito|pavo|loro|tucán|águila|paloma|cisne|flamenco|ardilla|zorrillo|mico|gorila|rinoceronte|foca|tiburón|medusa|estrella de mar|caballito de mar|gusano|mosca|zancudo|cucaracha|grillo|mariquita|libélula|alacrán|sapo|lagartija|dinosaurio|pez espada|langosta|camarón|concha|
hoja|árbol seco|palmera|cactus|pino|rama|raíz|semilla|hongo|rosa|girasol|trébol|pasto|piedra|cueva|desierto|selva|lago|cascada|mar|ola|arena|cielo|trueno|rayo|viento|nieve|hielo|planeta|cometa de cola|amanecer|humo|gota|charco|isla desierta|
naranja|limón|mango|papaya|pera|fresa|cereza|coco|melón|guanábana|maracuyá|lulo|mora|tomate|cebolla|ajo|papa|yuca|plátano|lechuga|pimentón|pepino|brócoli|ahuyama|fríjoles|arroz|carne|pollo asado|salchicha|hamburguesa|perro caliente|papas fritas|palomitas|galleta|chocolate|dulce|chupeta|paleta|cono de helado|gelatina|flan|jugo|gaseosa|agua|miel|sal|
sofá|armario|cajón|espejo|cuadro|cortina|tapete|almohada|cobija|toalla|jabón|peine|cepillo|ducha|inodoro|lavamanos|bañera|balde|trapero|recogedor|basurero|estufa|horno|sartén|cuchillo|jarra|pocillo|servilleta|mantel|florero|candelabro|bombillo|enchufe|cable|pila|control remoto|radio|parlante|micrófono|
pantalón|falda|vestido|corbata|cinturón|gorra|casco|chancla|tenis|tacón|pijama|delantal|bolsillo|botón|cremallera|anillo|collar|arete|pulsera|reloj de pulsera|cartera|billetera|moneda|billete|sobre|carta|
camión|volqueta|taxi|patrulla|carro de bomberos|lancha|velero|avioneta|teleférico|metro|carreta|monopatín|patines|llanta|timón|casco de moto|
oreja|pelo|bigote|barba|lengua|muela|dedo|uña|rodilla|codo|hueso|cerebro|sonrisa|lágrima|
pala|pica|hacha|clavo|tornillo|destornillador|alicate|brocha|regla|borrador|sacapuntas|cuaderno|mochila escolar|tablero|tiza|pegante|cinta|aguja|hilo|gancho de ropa|
dado|cartas|ajedrez|rompecabezas|balero|canicas|lazo|hula hula|columpio de llanta|raqueta|bate|arco y flecha|medalla|trofeo|silbato|
corona de rey|espada|escudo|varita mágica|bandera|mapa|cofre|diamante|anzuelo|red de pescar|caña de pescar|jaula|nido|colmena|establo|choza|iglú|carpa de circo|
reina|rey|princesa|bruja|duende|hada|gigante|vaquero|soldado|marinero|
tarjeta|confeti|serpentina|velitas|árbol con regalos|estrella de Belén|campanas|bastón de caramelo|calcetín navideño|chimenea encendida`);

const medias = lista(`natilla|novena|villancico|chimenea|aguinaldo|luces de Navidad|juegos pirotécnicos|farolito|zambomba|maracas|pandereta|sombrero vueltiao|ruana|mochila|hamaca|chiva|tejo|yoyo|radio antiguo|olleta|totuma|alpargatas|carriel|año viejo|molinillo|chocolatera|sancocho|bandeja paisa|
tamal|lechona|obleas|aguacate|mango biche|cafetal|orquídea|cóndor|colibrí|iguana|armadillo|oso perezoso|delfín|pulpo|cangrejo|camello|canguro|cocodrilo|hipopótamo|murciélago|búho|pavo real|erizo|caracol|hormiga|
astronauta|bombero|médico|dentista|cocinero|pintor|pescador|campesino|policía|profesor|peluquero|carpintero|mago|futbolista|ciclista|boxeador|nadador|portero|reina de belleza|director de orquesta|
semáforo|puente|faro|castillo|iglesia|hospital|biblioteca|estadio|parque de diversiones|rueda de Chicago|columpio|rodadero|piscina|carpa|fogata|linterna|brújula|mapa del tesoro|ancla|submarino|helicóptero|ambulancia|tractor|canoa|patineta|
nevera|licuadora|plancha|aspiradora|lavadora|ventilador|microondas|computador|audífonos|cámara de fotos|microscopio|telescopio|imán|candado|martillo|serrucho|termómetro|cepillo de dientes|secador de pelo|máquina de coser|
cumpleaños|piñata|matrimonio|serenata|siesta|estornudo|cosquillas|parqués|trancón|mudanza|sirena|dragón|unicornio|fantasma|momia|robot|extraterrestre|espantapájaros|telaraña|huella|
ajiaco|mondongo|fritanga|chicharrón|morcilla|chorizo|patacón|pandebono|almojábana|mazamorra|arequipe|bocadillo|cocada|masato|chicha|aguapanela|salpicón|cholado|raspado|arroz con leche|mazorca asada|chontaduro|pitahaya|uchuva|granadilla|tomate de árbol|
marimonda|torito de carnaval|reina del carnaval|silletero|silleta de flores|chapolera|arriero|trapiche|finca cafetera|balcón colonial|plaza de mercado|galería|tienda de barrio|droguería|panadería|peluquería|cancha de tejo|corraleja|paseo de olla|parranda vallenata|conjunto vallenato|guacharaca|caja vallenata|tiple|cuatro llanero|arpa|marimba|gaita|flauta|trompeta|saxofón|violín|batería|
Monserrate|piedra del Peñol|catedral de sal|Torre del Reloj de Cartagena|balsa muisca|cabeza de San Agustín|palma de cera|ceiba|flor de mayo|Caño Cristales|Sierra Nevada|nevado|páramo|frailejón|manglar|
jaguar|oso de anteojos|chigüiro|delfín rosado|anaconda|piraña|tucán en una rama|guacamaya|rana venenosa|tití|danta|zarigüeya|nutria|mapache|koala|panda|oso polar|morsa|avestruz|pelícano|gaviota|cigüeña|pájaro carpintero|gavilán|lombriz|ciempiés|pez globo|calamar|manatí|
albañil|electricista|plomero|mecánico|taxista|lustrabotas|vendedor de minutos|cartero|jardinero|panadero|carnicero|sastre|zapatero|fotógrafo|payaso de fiesta|cantante|bailarina|torero|árbitro|entrenador|juez|abogado|ingeniero|arquitecto|científico|enfermera|veterinario|piloto|azafata|buzo|paracaidista|alpinista|salvavidas|
ascensor|escaleras eléctricas|estación de tren|aeropuerto|terminal de buses|peaje|túnel|represa|molino de viento|torre de energía|antena|fábrica|granja|zoológico|museo|teatro|cine|supermercado|banco|cárcel|cementerio|convento|catedral|campanario|fuente|monumento|
impresora|calculadora|brújula antigua|reloj de arena|despertador|reloj cucú|máquina de escribir|teléfono de disco|tocadiscos|casete|disco de acetato|televisor antiguo|plancha de carbón|lámpara de petróleo|molino de maíz|olla a presión|pilón|fogón de leña|cantina de leche|estufa de gas|
extintor|hidrante|alcancía|abanico|sombrilla de playa|flotador|salvavidas inflable|bronceador|binóculos|lupa|estetoscopio|jeringa|muletas|silla de ruedas|curita|yeso|gotas para los ojos|báscula|metro de costura|nivel de burbuja|taladro|pulidora|manguera|regadera|carretilla|guadaña|machete|azadón|
equilibrista|domador de leones|hombre bala|mimo|estatua humana|serenata con mariachis|quinceañera|primera comunión|bautizo|grado|luna de miel|trasteo|apagón|inundación|terremoto|incendio|tormenta|eclipse|sequía|
resfriado|dolor de muela|pesadilla|bostezo|hipo|ronquido|carcajada|abrazo|beso volador|chisme|secreto|regaño|madrugada|puente festivo|
fútbol de salón|ciclismo de montaña|lanzamiento de jabalina|salto con garrocha|levantamiento de pesas|natación sincronizada|esquí acuático|surf|karate|esgrima|golf|bolos|billar|ping pong|voleibol playa|patinaje artístico|
sirena de ambulancia|marciano|platillo volador|nave espacial|satélite|agujero negro|constelación|cinturón de Orión|
amigo secreto|cena navideña|pavo relleno|alumbrado navideño|globos de cantoya|totes|chispitas mariposa|corona de adviento|muñeco de año viejo|doce uvas|maleta de año nuevo|lentejas en el bolsillo|reloj dando las doce`);

// Acciones que funcionan muy bien para mímica
const acciones = lista(`lavarse los dientes|amasar buñuelos|revolver la natilla|abrir un regalo|armar el árbol de Navidad|rezar la novena|tocar la pandereta|bailar salsa|bailar cumbia|montar en bicicleta|nadar|pescar|jugar fútbol|tender la cama|barrer la casa|freír un huevo|
pintar una pared|cambiar un pañal|arrullar un bebé|pasear al perro|ordeñar una vaca|montar a caballo|volar una cometa|prender una vela|tomarse una foto|hablar por teléfono|quedarse dormido en el bus|pelar una cebolla|comerse un helado que se derrite|tocar guitarra|
maquillarse|afeitarse|peinarse|hacer ejercicio|saltar lazo|esquiar|boxear|jugar tejo|jugar rana|inflar un globo|romper una piñata|envolver un regalo|manejar un bus lleno|espantar un zancudo|ponerse unos zapatos apretados|tomar tinto muy caliente|buscar las gafas que tiene puestas|caminar en la cuerda floja|hacer una fila eterna|cargar un mercado pesado|
hacer una arepa|batir chocolate|exprimir un limón|pelar un banano|comer espaguetis|comer un mango chupado|morder un limón|comer ají por error|servir un sancocho|lavar los platos|trapear el piso|lavar ropa a mano|exprimir una toalla|colgar ropa|planchar una camisa|coser un botón|enhebrar una aguja|tejer con dos agujas|regar las matas|cortar el pasto|
podar un árbol|clavar un clavo|serruchar una tabla|cambiar un bombillo|destapar un inodoro|cambiar una llanta|empujar un carro varado|lavar el carro|parquear en un espacio pequeño|manejar una moto|montar en mula|remar en una canoa|bucear|surfear|tirarse a la piscina|flotar boca arriba|escalar una montaña|saltar en paracaídas|montar en montaña rusa|montar en columpio|
rodar por un rodadero|jugar golosa|bailar un trompo|jugar yoyo|jugar canicas|saltar en trampolín|hacer yoga|levantar pesas|correr en una trotadora|hacer abdominales|meter un gol y celebrarlo|cobrar un penalti|tapar un penalti|sacar tarjeta roja|jugar tenis|jugar ping pong|jugar bolos|jugar billar|lanzar una jabalina|hacer karate|
tocar acordeón|tocar tambor|tocar violín|tocar trompeta|tocar piano|dirigir una orquesta|cantar ópera|bailar joropo|bailar reguetón|bailar vals de quince|bailar twist|bailar como robot|hacer de estatua|hacer malabares|sacar un conejo de un sombrero|domar un león|hacer de payaso|tomar una serenata en el balcón|pedir matrimonio|lanzar el ramo|
partir la torta|soplar las velas|brindar|repartir aguinaldos|cantar villancicos|poner las luces de Navidad|desenredar las luces|quemar el año viejo|prender velitas|comer doce uvas|salir a correr con maleta|recibir un regalo que no gusta|hacer el pesebre|disfrazarse de Papá Noel|bajar por una chimenea|cargar un saco de regalos|hacer un muñeco de nieve|tiritar de frío|sudar de calor|echarse aire con abanico|
matar una mosca|huir de una abeja|asustarse con una cucaracha|perseguir una gallina|alimentar gallinas|bañar un perro|cargar un gato arisco|pisar chicle|resbalarse con un jabón|golpearse el dedo pequeño|tropezarse|quemarse la lengua|estornudar varias veces|tener hipo|sonarse la nariz|bostezar en misa|despertarse con el despertador|levantarse tarde y vestirse corriendo|hacerse el dormido|caminar dormido|
caminar con tacones|probarse ropa que no cierra|ponerse corbata|ponerse lentes de contacto|echarse bloqueador|sacarse una muela|ir al dentista|tomar un jarabe amargo|ponerse una inyección|caminar con muletas|tomar una selfie grupal|posar para una foto de cédula|buscar señal de celular|escribir en el celular caminando|ver una película de miedo|llorar con una novela|gritar un gol frente al televisor|contar plata|pagar en la tienda sin encontrar plata|regatear en la plaza|
subirse a un bus en marcha|colgarse en TransMilenio lleno|pedir un taxi bajo la lluvia|abrir un paraguas con viento|saltar un charco|cruzar un río por piedras|encender una fogata|armar una carpa|pescar un zapato|ordeñar y que la vaca patee|recoger café|cortar caña|sembrar una planta|cavar un hueco|pintarse las uñas|alisarse el pelo|ponerse rulos|cortar el pelo a alguien|leer el periódico|hacer un crucigrama`);

const frases = lista(`Un reno bailando salsa en la sala|La abuela escondiendo los buñuelos|Papá Noel atrapado en un trancón|Un gato que se comió la natilla|El tío contando el mismo chiste otra vez|Un perro cantando villancicos|Una vaca montando en bicicleta|El pesebre con un dinosaurio invitado|
Un bebé manejando un bus|Papá Noel perdido en la playa|Un pingüino vendiendo helados|La tía tomándose cien fotos|Un elefante escondido detrás de una matica|El árbol de Navidad que sale corriendo|Un astronauta comiendo sancocho|Una gallina jugando fútbol|
El abuelo ganando una carrera en patineta|Un pez que quiere aprender a volar|La familia entera durmiendo antes de las doce|Un ratón robando el regalo más grande|Un muñeco de nieve sudando en Cartagena|El mono que se puso la ruana del abuelo|Una tortuga repartiendo regalos|Un dragón prendiendo las velitas|
Los Reyes Magos pidiendo un taxi|Un burro con gafas de sol|La mamá buscando el control del televisor|Un oso haciendo buñuelos|El perro debajo de la mesa esperando comida|Un fantasma que le tiene miedo a la oscuridad|Una jirafa pasando por una puerta pequeña|El primo abriendo regalos ajenos|
Un pulpo tocando ocho instrumentos|Una sirena en la piscina del barrio|Un robot bailando cumbia|El cóndor viajando en avión|Un cerdo disfrazado para escapar de la cena|La vecina chismoseando por la ventana|Un león en la peluquería|Un tamal gigante que aplasta la mesa|
El niño que no quiere dormirse para ver los regalos|Una araña tejiendo medias navideñas|Un cocodrilo en el dentista|El tío bailando con la escoba|Un caballo tomando tinto|Una nube con gripa|El sol usando paraguas|Un canguro cargando el mercado|
Un pirata buscando el aguinaldo|La novena interrumpida por un apagón|Un pato con botas de caucho|El pavo huyendo de la cocina|Un mago que desaparece la cena|Una abeja en una fiesta de cumpleaños|El abuelo roncando en la mecedora|Un hipopótamo en una hamaca|
Santa bajando por una chimenea muy estrecha|Un caracol con mucho afán|Una piñata que no se quiere romper|El bombero regando las matas|Un zancudo gigante en la madrugada|La licuadora que explotó con jugo de mora|Un vampiro comiendo arepa|El gato tumbando las bolas del árbol|
Un señor pescando una bota|Una bruja barriendo el patio|Un extraterrestre probando la natilla|El loro que repite los secretos|Una fila larguísima para entrar al baño|Un perro paseando a su dueño|La estrella de Belén con gafas|Un sapo cantando en la ducha|
El cocinero que se quedó dormido sobre la torta|Una familia de patos cruzando la calle|Un ciclista subiendo una montaña de arroz|La foto familiar donde nadie mira a la cámara|Un oso perezoso en una competencia de velocidad|El niño pintando al perro de verde|Un reno con la nariz tapada|Papá Noel haciendo dieta|
Un ángel enredado en las luces|El carro cargado hasta el techo para el paseo|Una vaca en la sala viendo novela|El tío prendiendo el asado con un secador|Un ratón con sombrero vueltiao|La abuela ganando en el parqués|Un tiburón con dolor de muela|Una carrera de tías por la última empanada|
El pastorcito que perdió sus ovejas|Un búho que trabaja de vigilante|Un globo que se lleva al perro|La cena servida y el invitado que no llega|Un pollito manejando un tractor|Santa tomando el sol en una isla|Un mico robando las gafas del turista|El bebé probando limón por primera vez|Un perro con bufanda esperando el bus|La abuela bailando merengue|Un gigante tratando de envolver un regalo|Una oveja que se escapó del pesebre|Un conejo repartiendo natilla en moto|El tío dormido con el control en la mano|Un mariachi cantándole a una vaca|Un niño escondiendo las verduras debajo del plato|Un fantasma decorando el árbol|Santa haciendo fila en el banco|Un gallo que canta a medianoche|Un señor paseando un cocodrilo|
Un elefante montado en una moto|La abuela manejando un tractor|Un pingüino bailando cumbia|Un perro cocinando sancocho|El gato dueño de la casa dando órdenes|Una vaca tomando una selfie|Un caballo jugando parqués|El cura bailando reguetón en la novena|Un pollo disfrazado de águila|La tía escondiendo lechona en la cartera|
Un tiburón en la piscina inflable|El abuelo haciendo yoga|Una jirafa con dolor de garganta|Un pulpo lavando los platos|El bebé dando un discurso|Una tortuga en patines|Un cocodrilo cepillándose los dientes|La suegra llegando sin avisar|Un mono manejando TransMilenio|Un loro cantando vallenato|
El pavo pidiendo perdón|Una gallina poniendo un huevo de Navidad|El tío atrapado en la hamaca|Una fila de hormigas llevándose el buñuelo|El burro del pesebre en huelga|Un reno con gafas de buceo|Papá Noel montado en una chiva|El Niño Dios revisando la lista|Un pastor tomando tinto|Los Reyes Magos perdidos con el celular sin batería|
Un camello en el centro de Bogotá|Un oso de anteojos usando lentes de sol|Un cóndor con miedo a las alturas|Un delfín rosado en una bañera|Un chigüiro en el spa|Una iguana tomando el sol en el techo del carro|Un jaguar aprendiendo a maullar|Un tucán con la nariz tapada|Una anaconda usando bufanda|Un armadillo jugando bolos|
La licuadora bailando sola|Una nevera con antojos|El televisor que habla mal de la familia|Una olla pitadora a punto de despegar|Un árbol de Navidad con gripa|La escoba que se fue de fiesta|Un zapato buscando su pareja|Un reloj que se quedó dormido|Las gafas perdidas en la cabeza del abuelo|El control remoto escondido en la nevera|
Una arepa que no quiere que la volteen|Un aguacate esperando madurar|La natilla que no cuajó|Un buñuelo que explota en la olla|El sancocho hecho en medio de un aguacero|Un helado derritiéndose en Melgar|La piñata que se venga|El tamal que salió sin carne|Una empanada gigante en el parque|Un banano con pijama|
El paseo de olla con lluvia|Diez personas en un carro pequeño|La familia posando frente al árbol caído|La prima que se demora tres horas arreglándose|El tío que cree que canta bien|Un niño que abrió todos los regalos antes de tiempo|La mamá persiguiendo con la chancla voladora|El papá armando un juguete sin instrucciones|La abuela tejiendo un suéter de tres mangas|El abuelo bailando con audífonos|
Un bombero apagando las velitas|Un policía haciendo una multa a un caballo|Un dentista atendiendo a un león|Un peluquero cortándole el pelo a un puercoespín|Un profesor enseñándole a leer a un pez|Un médico recetando natilla|Un cocinero que se le quema el agua|Un mariachi afónico|Un payaso que no hace reír|Un mago que no sabe desaparecer el desorden|
Un fantasma haciendo mercado|Una bruja con la escoba en el taller|Un vampiro en el dentista|Una momia envolviendo regalos con sus vendas|Un marciano aprendiendo a bailar salsa|Un robot llorando con la novela|Un dinosaurio en la fila del banco|Un unicornio en un trancón|Un dragón con hipo en una fiesta|Una sirena montando bicicleta|
El perro que se hizo el dormido en el sofá prohibido|Un gato enredado en la lana|Una vaca en el techo|Un marrano en la sala|Un pato en la ducha|Una cabra comiéndose la carta a Papá Noel|Un conejo dentro de la bota navideña|Un ratón en el pesebre|Una araña en el pelo de la tía|Un sapo dentro del zapato|
El vecino poniendo música a las tres de la mañana|La pólvora que asusta al gato|El apagón justo en el gol|La abuela dando la bendición por videollamada|Un brindis donde se riega todo|El primo que se comió las doce uvas de todos|La maleta que da la vuelta a la manzana sola|El año viejo que sale corriendo|Un señor que ronca más duro que la pólvora|La cena que se comió el perro|
Un ciclista subiendo La Línea en una cicla de niño|Un arquero dormido en la portería|El árbitro que se roba el balón|Un nadador con miedo al agua|Un boxeador peleando con su sombra|Un equipo de gatos jugando fútbol|Una carrera de caracoles con público|El tío perdiendo en tejo y culpando la mecha|La reina de belleza con un moco|Un patinador sin frenos|
Santa con el trineo varado|Un duende empacando mil regalos|Los renos en paro|El muñeco de nieve comprando un ventilador|Un elfo dormido en el taller|Papá Noel tomando aguapanela|Santa estrenando tenis|La señora Claus regañando a Santa|Un reno probando patacones|Santa pidiendo la clave del wifi|
Un astronauta colgando ropa en la Luna|El Sol con gafas oscuras|La Luna bostezando|Una estrella que se cayó en la sopa|Un arco iris usado como rodadero|Una nube haciendo cosquillas|El viento robando un sombrero|Una montaña con sombrero vueltiao|Un volcán con tos|El mar devolviendo una chancla|
La tía que llora con todos los mensajes|El grupo familiar lleno de audios eternos|Un abuelo usando un filtro de perrito|La mamá tomando fotos con el dedo en la cámara|El niño enseñándole el celular al abuelo|Toda la familia peleando por el último cargador|El tío dando consejos de plata sin plata|Un perro con su propio celular|El sobrino escondido para no saludar|La visita que no se quiere ir|
La abuela jugando videojuegos|Un bebé con bigote|Un perro con gafas leyendo el periódico|Un gato tocando piano|Una vaca bailando ballet|Un pez montado en bicicleta|Un caballo en el ascensor|Un oso tomando una ducha|Un león con rulos|Una rana con paraguas|
El abuelo persiguiendo una gallina|La mamá apagando todas las luces|El papá peleando con la antena del televisor|La tía bailando encima de una silla|El primo quemando el arroz|Un niño pintando la pared con la comida|La abuela escondiendo plata dentro del colchón|El tío llegando cuando ya se acabó la comida|La hermana monopolizando el baño|El cuñado repitiendo tres veces|
Un señor vendiendo minutos en la selva|Un vendedor de aguacates con megáfono|Una fila para comprar empanadas en la Luna|Un taxista que no tiene vueltas|Un bus lleno de gallinas|Una chiva volando|Un burro cargando un televisor|Una mula que no quiere caminar|Un arriero perdido en un centro comercial|Juan Valdez tomando té|
Un ángel con las alas al revés|La estrella del árbol con vértigo|Un pesebre inundado por el perro|Los pastores haciendo un asado|El buey roncando en el pesebre|La mula comiéndose el musgo|Un villancico desafinado a todo pulmón|La maraca que se rompió en plena novena|Los buñuelos volando por la cocina|Un regalo que se mueve solo|
Un zombi haciendo ejercicio|Un pirata con dos parches que no ve nada|Un caballero con armadura en tierra caliente|Un faraón pidiendo domicilio|Un cavernícola con celular|Una princesa arreglando una llanta|Un rey lavando su corona|Un superhéroe planchando su capa|Un ninja haciendo mucho ruido|Un vaquero montado en un marrano|
El pingüino que se derrite de calor en Girardot|Una foca haciendo malabares con arepas|Un cangrejo cortando el pelo|Una ballena en una tina|Un caracol ganando una carrera|Una mariposa con casco|Un murciélago que no puede dormir|Un búho usando despertador|Una abeja alérgica a las flores|Un zancudo con servilleta|
La cometa enredada en los cables con el abuelo colgando|Un paseo al río con la olla flotando|La carpa que se la lleva el viento|Una fogata que solo echa humo|La familia empujando el carro varado|El mapa al revés en pleno viaje|La maleta que no cierra|El bloqueador que no se aplicó el tío colorado|Un castillo de arena gigante con inquilinos|Un flotador pinchado en la mitad de la piscina`);

// [pregunta, respuesta correcta, incorrecta, incorrecta, incorrecta]
const trivia_base = `¿Cuál es la capital de Colombia?|Bogotá|Medellín|Cali|Barranquilla
¿Cuál es el ave nacional de Colombia?|El cóndor de los Andes|El colibrí|El tucán|La guacamaya
¿Cuál es el árbol nacional de Colombia?|La palma de cera|La ceiba|El guayacán|El roble
¿En qué ciudad se celebra la Feria de las Flores?|Medellín|Cali|Manizales|Pereira
¿En qué ciudad se celebra el carnaval donde baila la Marimonda?|Barranquilla|Pasto|Cartagena|Santa Marta
¿En qué año ganó Gabriel García Márquez el Premio Nobel de Literatura?|1982|1970|1990|2002
¿Quién escribió "Cien años de soledad"?|Gabriel García Márquez|Álvaro Mutis|Jorge Isaacs|Rafael Pombo
¿Quién escribió la fábula "El renacuajo paseador"?|Rafael Pombo|José Asunción Silva|Tomás Carrasquilla|Jorge Isaacs
¿En qué ciudad nació Shakira?|Barranquilla|Cartagena|Bogotá|Santa Marta
¿En qué ciudad nació el pintor Fernando Botero?|Medellín|Bogotá|Cali|Popayán
¿Qué día se conmemora el Grito de Independencia de 1810?|20 de julio|7 de agosto|12 de octubre|11 de noviembre
¿En qué año fue la Batalla de Boyacá?|1819|1810|1830|1886
¿Cuál es la capital del departamento de Boyacá?|Tunja|Duitama|Sogamoso|Chiquinquirá
¿Cuál es la capital del departamento de Nariño?|Pasto|Ipiales|Popayán|Tumaco
¿Cuál es la capital del departamento del Huila?|Neiva|Ibagué|Pitalito|Florencia
¿Cuál es la capital del departamento del Tolima?|Ibagué|Neiva|Armenia|Honda
¿Cuál es la capital del departamento de Santander?|Bucaramanga|Cúcuta|San Gil|Barrancabermeja
¿Cuál es la capital del Chocó?|Quibdó|Buenaventura|Apartadó|Nuquí
¿Cuál es la capital del Amazonas colombiano?|Leticia|Mocoa|Mitú|Inírida
¿Cuántos departamentos tiene Colombia, sin contar Bogotá D.C.?|32|28|30|35
¿Cuál es el río más importante que recorre Colombia de sur a norte?|Magdalena|Amazonas|Meta|Atrato
¿En qué departamento está Caño Cristales, el río de colores?|Meta|Guaviare|Casanare|Vichada
¿A qué cerro de Bogotá con santuario se sube en funicular o teleférico?|Monserrate|La Popa|El Nevado|Las Tres Cruces
¿Qué colombiano fue el primero en ganar el Tour de Francia?|Egan Bernal|Nairo Quintana|Lucho Herrera|Rigoberto Urán
¿En qué deporte ganó Mariana Pajón sus medallas de oro olímpicas?|BMX|Patinaje|Natación|Atletismo
¿En qué prueba ganó oro olímpico Caterine Ibargüen en 2016?|Salto triple|Salto alto|100 metros|Lanzamiento de jabalina
¿Qué ingrediente principal lleva la arepa?|Maíz|Trigo|Arroz|Avena
¿Cuál de estos es un instrumento típico del vallenato?|Acordeón|Arpa|Violín|Gaita escocesa
¿Cómo se llama el sombrero típico de la región Caribe colombiana?|Vueltiao|Aguadeño|Charro|Boina
¿Cuántos días dura la Novena de Aguinaldos?|9|7|12|15
¿Qué día de diciembre empieza la Novena de Aguinaldos?|16|1|8|20
¿En qué noche de diciembre se celebra el Día de las Velitas?|7|16|24|31
Según la tradición, ¿en qué ciudad nació Jesús?|Belén|Nazaret|Jerusalén|Roma
¿Cuántos son tradicionalmente los Reyes Magos?|Tres|Dos|Cuatro|Doce
¿Cuál de estos regalos llevaron los Reyes Magos?|Mirra|Plata|Seda|Miel
¿Cuál de estos NO es uno de los Reyes Magos?|Nicodemo|Melchor|Gaspar|Baltasar
¿Qué animales tiran del trineo de Papá Noel?|Renos|Caballos|Perros|Camellos
¿Qué fecha se celebra la Navidad?|25 de diciembre|6 de enero|31 de diciembre|8 de diciembre
¿Qué día se celebra tradicionalmente la llegada de los Reyes Magos?|6 de enero|1 de enero|28 de diciembre|2 de febrero
¿Qué se celebra el 28 de diciembre?|Día de los Santos Inocentes|Día de las Velitas|Día de Reyes|Año Viejo
¿Cuál es el planeta más grande del sistema solar?|Júpiter|Saturno|Neptuno|La Tierra
¿Cuál es el planeta más cercano al Sol?|Mercurio|Venus|Marte|La Tierra
¿Qué planeta es conocido como el planeta rojo?|Marte|Venus|Júpiter|Saturno
¿Cuántos planetas tiene el sistema solar?|8|7|9|10
¿Qué planeta es famoso por sus grandes anillos?|Saturno|Marte|Venus|Mercurio
¿Cuál es el satélite natural de la Tierra?|La Luna|El Sol|Venus|Titán
¿Quién fue la primera persona en caminar sobre la Luna?|Neil Armstrong|Yuri Gagarin|Buzz Aldrin|John Glenn
¿Cuál es la estrella más cercana a la Tierra?|El Sol|Sirio|La estrella Polar|Alfa Centauri
¿Cuál es el océano más grande del mundo?|Pacífico|Atlántico|Índico|Ártico
¿Cuál es el país más grande del mundo en territorio?|Rusia|Canadá|China|Brasil
¿Cuál es la montaña más alta del mundo sobre el nivel del mar?|Everest|Aconcagua|Kilimanjaro|Mont Blanc
¿En qué continente está la mayor parte de Egipto?|África|Asia|Europa|Oceanía
¿Cuál es la capital de Francia?|París|Londres|Roma|Berlín
¿Cuál es la capital de Italia?|Roma|Milán|Venecia|Nápoles
¿Cuál es la capital de España?|Madrid|Barcelona|Sevilla|Valencia
¿Cuál es la capital de Japón?|Tokio|Kioto|Osaka|Pekín
¿Cuál es la capital del Perú?|Lima|Cusco|Quito|La Paz
¿Cuál es la capital del Ecuador?|Quito|Guayaquil|Cuenca|Lima
¿Cuál es la capital de Argentina?|Buenos Aires|Córdoba|Santiago|Montevideo
¿Cuál es la capital de México?|Ciudad de México|Guadalajara|Monterrey|Cancún
¿Qué país tiene forma de bota?|Italia|Grecia|Chile|Portugal
¿En qué país están las pirámides de Guiza?|Egipto|México|Perú|India
¿En qué país está la Torre Eiffel?|Francia|Italia|Inglaterra|España
¿En qué país está Machu Picchu?|Perú|Bolivia|Ecuador|México
¿En qué país se encuentra el Taj Mahal?|India|China|Irán|Turquía
¿Qué idioma se habla principalmente en Brasil?|Portugués|Español|Francés|Italiano
¿En qué continente está Brasil?|América|África|Europa|Asia
¿Cuál es el animal más grande del planeta?|La ballena azul|El elefante africano|La jirafa|El tiburón ballena
¿Cuál es el animal terrestre más alto?|La jirafa|El elefante|El camello|El avestruz
¿Cuántas patas tiene una araña?|8|6|10|4
¿Cuántas patas tiene un insecto adulto?|6|8|4|10
¿Cuál de estos animales es un mamífero?|El delfín|El tiburón|El pingüino|La tortuga
¿Cuál de estos mamíferos puede volar?|El murciélago|La ardilla|El canguro|El avestruz
¿Cuál es el ave viva más alta y pesada?|El avestruz|El cóndor|El águila|El pavo
¿Qué producen las abejas?|Miel|Seda|Leche|Azúcar de caña
¿De qué se transforma una mariposa?|De una oruga|De un renacuajo|De una lombriz|De un caracol
¿Cómo se llama la cría de la rana?|Renacuajo|Larva de pez|Potro|Cachorro
¿Cómo se llama la cría del caballo?|Potro|Ternero|Cabrito|Lechón
¿Qué animal tiene una trompa larga?|El elefante|El rinoceronte|El hipopótamo|El camello
¿Qué animal lleva a sus crías en una bolsa?|El canguro|El mono|El oso polar|La cebra
¿Qué gas necesitamos respirar para vivir?|Oxígeno|Helio|Hidrógeno|Dióxido de carbono
¿A cuántos grados Celsius hierve el agua al nivel del mar?|100|50|90|120
¿A cuántos grados Celsius se congela el agua pura?|0|10|-10|32
¿Cuál es la fórmula química del agua?|H2O|CO2|O2|NaCl
¿Cuál es el órgano que bombea la sangre?|El corazón|El pulmón|El hígado|El riñón
¿Cuál es el órgano más grande del cuerpo humano?|La piel|El hígado|El cerebro|El pulmón
¿Cuántos dientes tiene normalmente un adulto, contando las muelas del juicio?|32|28|36|24
¿Qué proceso usan las plantas para fabricar su alimento con la luz?|Fotosíntesis|Digestión|Respiración|Fermentación
¿Cuántos colores tiene el arco iris según Newton?|7|5|6|10
¿Qué color resulta de mezclar pintura azul y amarilla?|Verde|Morado|Naranja|Café
¿Qué color resulta de mezclar pintura roja y amarilla?|Naranja|Verde|Morado|Rosado
¿Cuántos días tiene un año bisiesto?|366|365|364|360
¿Cuál es el mes que puede tener 28 o 29 días?|Febrero|Enero|Abril|Junio
¿Cuántos minutos tiene una hora y media?|90|60|120|150
¿Cuánto es 7 por 8?|56|54|48|64
¿Cuántos lados tiene un hexágono?|6|5|7|8
¿Cuántos jugadores de un equipo de fútbol hay en la cancha al empezar?|11|9|10|12
¿Cada cuántos años se celebran los Juegos Olímpicos de verano?|4|2|3|5
¿En qué deporte se usa una raqueta y una pelota amarilla sobre polvo de ladrillo o césped?|Tenis|Golf|Béisbol|Voleibol
¿Cuántas cuerdas tiene una guitarra clásica?|6|4|5|8
¿Quién pintó La Mona Lisa?|Leonardo da Vinci|Miguel Ángel|Pablo Picasso|Vincent van Gogh
¿Quién escribió "Don Quijote de la Mancha"?|Miguel de Cervantes|William Shakespeare|Lope de Vega|Pablo Neruda
¿En qué año llegó Cristóbal Colón a América?|1492|1500|1453|1521
¿Cuál es el metal líquido a temperatura ambiente?|Mercurio|Hierro|Aluminio|Cobre
¿De qué fruta se saca el vino?|La uva|La manzana|La mora|La ciruela
¿De qué semilla se hace el chocolate?|Cacao|Café|Maní|Ajonjolí`;

// Preguntas por generación (para equilibrar cada ronda)
const trivia_mayores = `Complete el refrán: "Dios los cría...|y ellos se juntan|y el diablo los separa|y la vida los educa|y el tiempo los cambia
Complete el refrán: "A lo hecho...|pecho|techo|provecho|derecho
Complete el refrán: "Cuentas claras...|y chocolate espeso|y amigos lejos|y bolsillo lleno|y café caliente
Complete el refrán: "Aunque la mona se vista de seda...|mona se queda|nadie la hospeda|en el palo se enreda|nadie la remeda
Complete el refrán: "Mucho ruido...|y pocas nueces|y poca plata|y nada de fiesta|y muchas voces
Complete el refrán: "A cada marrano...|le llega su diciembre|le gusta su barro|le toca su corral|le dan su maíz
Complete el refrán: "El que se fue para Barranquilla...|perdió su silla|bailó en la orilla|comió butifarra|volvió en chiva
Complete el refrán: "Ladrón que roba a ladrón...|tiene cien años de perdón|termina en la prisión|se gana un buen coscorrón|no tiene corazón
Complete el refrán: "Cuando el gato no está...|los ratones hacen fiesta|el perro se acuesta|la casa se alborota|el queso se acaba
Complete el refrán: "Donde manda capitán...|no manda marinero|no hay tormenta|no se hunde el barco|obedece el viento
Complete el refrán: "Tanto va el cántaro al agua...|que al fin se rompe|que al fin se llena|que el pozo se seca|que aprende el camino
Complete el refrán: "En martes...|ni te cases ni te embarques|ni compres ni vendas|ni siembres ni coseches|ni barras ni cocines
Complete el refrán: "Genio y figura...|hasta la sepultura|con mucha cordura|sin compostura|toda una aventura
Complete el refrán: "Al que no quiere caldo...|se le dan dos tazas|se le da sopa fría|se le sirve arroz|se le quita el plato
Complete el refrán: "Caras vemos...|corazones no sabemos|amigos no tenemos|nombres no conocemos|mentiras no creemos
Complete el refrán: "Loro viejo...|no aprende a hablar|no cambia de jaula|no come cacao|no vuela lejos
Complete el refrán: "El que calla...|otorga|espera|aprende|esconde
Complete el refrán: "El que tiene tienda...|que la atienda|que la venda|que la defienda|que la encienda
¿Qué significa "echarle los perros" a alguien?|Coquetearle|Regañarlo|Cobrarle|Asustarlo
¿Qué significa estar "tragado" de alguien?|Estar muy enamorado|Estar muy bravo|Deberle plata|Tenerle envidia
¿A qué hora se toman las "medias nueves"?|A media mañana|Al mediodía|A media tarde|A medianoche
¿Qué es "el algo" para los paisas?|La merienda de la tarde|El primer café del día|La siesta del almuerzo|La propina del tendero
¿Qué significa "tener palanca"?|Tener un contacto influyente|Tener mucha fuerza|Tener carro propio|Tener mal genio
¿Qué significa "echar carreta"?|Hablar mucho sin fundamento|Trabajar de sol a sol|Llevar un trasteo|Caminar muy despacio
¿Qué significa "quedarse vistiendo santos"?|Quedarse sin casar|Quedarse sin trabajo|Quedarse dormido|Quedarse sin plata
¿Quién compuso el vallenato "La gota fría"?|Emiliano Zuleta|Leandro Díaz|Alejo Durán|Calixto Ochoa
¿Qué gran compositor vallenato, autor de "Matilde Lina", era ciego?|Leandro Díaz|Rafael Escalona|Emiliano Zuleta|Tobías Enrique Pumarejo
¿Quién fue el primer Rey Vallenato, en 1968?|Alejo Durán|Colacho Mendoza|Luis Enrique Martínez|Alfredo Gutiérrez
¿Con qué agrupación vallenata se hizo famoso el cantante Rafael Orozco?|El Binomio de Oro|Los Hermanos Zuleta|Los Betos|Los Diablitos
¿Qué cumbia compusieron Wilson Choperena y Juan Madera?|La pollera colorá|La piragua|Cumbia cienaguera|Navidad negra
¿Qué cantante mexicano popularizó la canción decembrina "El año viejo"?|Tony Camargo|Pedro Vargas|Marco Antonio Muñiz|Javier Solís
¿Quién grabó los clásicos decembrinos "Ron de vinola" y "Grito vagabundo"?|Guillermo Buitrago|Rodolfo Aicardi|Pastor López|Gustavo Quintero
¿A qué cantante de Los Graduados le decían "El Loco"?|Gustavo Quintero|Rodolfo Aicardi|Lisandro Meza|Pastor López
¿De qué país era Pastor López, voz infaltable de los diciembres?|Venezuela|Ecuador|México|Panamá
¿Qué cantante cartagenero hizo famosa la canción "Rebelión"?|Joe Arroyo|Checo Acosta|Wilson Saoko|Piper Pimienta
¿Qué orquesta colombiana grabó el éxito de salsa "El preso"?|Fruko y sus Tesos|Los Corraleros de Majagual|La Sonora Matancera|El Gran Combo
¿Qué músico dominicano fundó la famosa orquesta Caracas Boys?|Billo Frómeta|Renato Capriles|Johnny Pacheco|Wilfrido Vargas
¿Quién compuso el bolero "Bésame mucho"?|Consuelo Velázquez|María Grever|Agustín Lara|Armando Manzanero
¿Quién compuso el bolero "Solamente una vez"?|Agustín Lara|Pedro Flores|Rafael Hernández|Álvaro Carrillo
¿Cuál de estos grupos era un trío de boleros?|Los Panchos|Los Iracundos|Los Ángeles Negros|Los Graduados
¿A qué cantante puertorriqueño le decían "El Inquieto Anacobero"?|Daniel Santos|Tito Rodríguez|Bobby Capó|Héctor Lavoe
¿A qué cantante cubano llamaban "El Bárbaro del Ritmo"?|Benny Moré|Bienvenido Granda|Compay Segundo|Miguelito Valdés
¿A qué músico cubano se le conoce como "El Rey del Mambo"?|Dámaso Pérez Prado|Ernesto Lecuona|Bebo Valdés|Miguel Matamoros
¿En qué ciudad colombiana murió Carlos Gardel en 1935?|Medellín|Bogotá|Cali|Barranquilla
¿Quién compuso "El camino de la vida"?|Héctor Ochoa|Jorge Villamil|José A. Morales|Rafael Godoy
¿Quién compuso "Pueblito viejo"?|José A. Morales|Jorge Villamil|José Barros|Lucho Bermúdez
¿Qué apellido completa el nombre del famoso dueto tolimense "Garzón y..."?|Collazos|Villalba|Martínez|Villamil
¿Quién escribió la letra del Himno Nacional de Colombia?|Rafael Núñez|José Asunción Silva|Rafael Pombo|Miguel Antonio Caro
¿Qué músico italiano compuso la música del Himno Nacional de Colombia?|Oreste Sindici|Giuseppe Verdi|Gioachino Rossini|Giacomo Puccini
¿A qué cantante argentino le decían "El Gitano"?|Sandro|Leonardo Favio|Palito Ortega|Piero
¿Qué cantante español hizo famosas "Perdóname" y "Algo de mí"?|Camilo Sesto|Nino Bravo|Raphael|José Luis Perales
¿Qué cantautor mexicano compuso "Amor eterno"?|Juan Gabriel|Marco Antonio Solís|José José|Armando Manzanero
¿De qué país es Roberto Carlos, el cantante de "Amigo"?|Brasil|Portugal|España|Argentina
¿A qué cantante caleña le decían "La Ronca de Oro"?|Helenita Vargas|Matilde Díaz|Claudia de Colombia|Carmiña Gallo
¿Quién compuso la ranchera "El rey"?|José Alfredo Jiménez|Cuco Sánchez|Jorge Negrete|Javier Solís
¿A qué cantante y actor mexicano llamaban "El Charro Cantor"?|Jorge Negrete|Antonio Aguilar|Miguel Aceves Mejía|José Alfredo Jiménez
¿Qué cantante puertorriqueño, ciego de nacimiento, compuso "Feliz Navidad"?|José Feliciano|Danny Rivera|Chucho Avellanet|Tito Rodríguez
¿De qué país era el grupo ABBA?|Suecia|Noruega|Inglaterra|Alemania
¿Qué actor interpretaba a Don Chinche en la televisión colombiana?|Héctor Ulloa|Carlos Benjumea|Víctor Hugo Morant|Hernando Casanova
¿A quién llamaban "la primera dama de la televisión colombiana"?|Gloria Valencia de Castaño|Judy Henríquez|Teresa Gutiérrez|María Eugenia Dávila
¿Qué sacerdote creó el programa de televisión "El Minuto de Dios"?|Rafael García Herreros|Camilo Torres|José Joaquín Salcedo|Alfonso Llano
¿Quién presentaba el concurso de televisión "Concéntrese"?|Julio E. Sánchez Vanegas|Jorge Barón|Alfonso Lizarazo|Jimmy Salcedo
¿Qué apellido tenía la familia de la comedia "Dejémonos de vainas"?|Vargas|Pinzón|Rodríguez|Gómez
¿Qué presentador llevó "El show de las estrellas" por los pueblos de Colombia?|Jorge Barón|Fernando González Pacheco|Jimmy Salcedo|Alfonso Lizarazo
¿Qué animalito era Topo Gigio?|Un ratón|Un conejo|Un gato|Un oso
¿Cómo se llamaba el niño que acompañaba a Kalimán en sus aventuras?|Solín|Toro|Robin|Aladino
¿De qué país salió la famosa radionovela "El derecho de nacer"?|Cuba|México|Argentina|Venezuela
¿Cómo se llamaba el compañero de Emeterio en el dueto cómico Los Tolimenses?|Felipe|Jacinto|Ramón|Anselmo
¿Con qué nombre se hizo famoso el humorista paisa Guillermo Zuluaga?|Montecristo|Cantinflas|Don Chinche|El Culebrero
¿Para qué se creó Radio Sutatenza?|Educar a los campesinos|Transmitir ciclismo|Emitir radionovelas|Dar el estado del tiempo
¿Cómo se llamaba el sargento bonachón de la serie "El Zorro"?|García|Pérez|González|Ramírez
¿Qué apellido tenía la familia de la serie del oeste "Bonanza"?|Cartwright|Ingalls|Ewing|Walton
¿Cómo se llamaba el compañero indígena del Llanero Solitario?|Toro|Gerónimo|Águila|Solín
¿Cómo hacía magia Samantha en la serie "Hechizada"?|Moviendo la nariz|Con una varita|Chasqueando los dedos|Aplaudiendo dos veces
¿Dónde llevaba escondido el teléfono el Superagente 86?|En el zapato|En el sombrero|En el reloj|En la corbata
¿Cómo se llamaba la mona que acompañaba a Tarzán en el cine?|Chita|Kika|Lola|Tita
¿Cómo se llamaba el compañero de comedias de Capulina?|Viruta|Tin Tan|Resortes|Clavillazo
¿Qué luchador del cine mexicano era "El Enmascarado de Plata"?|El Santo|Blue Demon|Mil Máscaras|Huracán Ramírez
¿A qué estrella del cine mexicano llamaban "La Doña"?|María Félix|Dolores del Río|Silvia Pinal|Sara García
¿Qué actriz protagonizó "La novicia rebelde"?|Julie Andrews|Audrey Hepburn|Doris Day|Judy Garland
¿Qué actor interpretó a Rhett Butler en "Lo que el viento se llevó"?|Clark Gable|Cary Grant|Humphrey Bogart|Gary Cooper
¿Qué ciclista era conocido como "El Jardinerito de Fusagasugá"?|Lucho Herrera|Fabio Parra|Rafael Antonio Niño|Efraín Forero
¿Quién fue el primer ciclista colombiano en subir al podio final del Tour de Francia?|Fabio Parra|Lucho Herrera|Álvaro Mejía|Santiago Botero
¿Qué ciclista ganó la primera Vuelta a Colombia, en 1951?|Efraín Forero|Ramón Hoyos|Cochise Rodríguez|Álvaro Pachón
¿En qué club colombiano jugó Alfredo Di Stéfano?|Millonarios|Santa Fe|América de Cali|Deportivo Cali
¿Contra qué selección empató Colombia 4 a 4 en el Mundial de Chile 1962?|Unión Soviética|Yugoslavia|Uruguay|Checoslovaquia
¿Contra qué selección hizo Maradona el gol de "la mano de Dios"?|Inglaterra|Alemania|Italia|Bélgica
¿Qué selección ganó el famoso "Maracanazo" de 1950?|Uruguay|Argentina|Italia|Suecia
¿Qué gimnasta logró el primer 10 perfecto en unos Juegos Olímpicos, en 1976?|Nadia Comaneci|Olga Korbut|Nellie Kim|Mary Lou Retton
¿Con qué nombre nació el boxeador Muhammad Ali?|Cassius Clay|Joe Frazier|George Foreman|Sonny Liston
¿Para qué se tenía una bacinilla debajo de la cama?|Para orinar de noche|Para guardar joyas|Para calentar los pies|Para espantar zancudos
¿Con qué material trabaja un talabartero?|Cuero|Madera|Vidrio|Hierro
¿Para qué se usa el bolinillo en la cocina?|Batir el chocolate|Amasar las arepas|Colar el café|Pelar el maíz
¿Para qué servía el papel carbón?|Sacar copias al escribir|Prender el fogón|Envolver el pan|Borrar la tinta
¿Con qué se prepara principalmente el hogao?|Tomate y cebolla|Papa y cilantro|Ajo y limón|Maíz y panela
¿Qué ingrediente lleva el mote de queso costeño, además del queso?|Ñame|Arracacha|Papa criolla|Garbanzo
¿De qué municipio santandereano son famosas las obleas?|Floridablanca|Barichara|Socorro|San Gil
¿Para qué dolor usaban las abuelas el clavo de olor?|Dolor de muela|Dolor de rodilla|Dolor de espalda|Dolor de oído
¿Para qué se le pone a un bebé un hilito mojado en la frente?|Para quitarle el hipo|Para que duerma|Para que hable pronto|Para bajarle la fiebre
¿En qué ciudad se celebra el Festival del Bambuco, en San Juan y San Pedro?|Neiva|Tunja|Popayán|Villavicencio
¿Cómo se llamaba la perrita que viajó al espacio en 1957?|Laika|Lassie|Dolly|Pelusa
¿Quién fue el primer ser humano en viajar al espacio?|Yuri Gagarin|Neil Armstrong|Buzz Aldrin|John Glenn
¿Qué famoso cometa se vio pasar en 1986?|Halley|Hale-Bopp|Hyakutake|Kohoutek
¿Qué actriz de Hollywood se convirtió en princesa de Mónaco?|Grace Kelly|Ingrid Bergman|Rita Hayworth|Elizabeth Taylor
¿Qué municipio cordobés es sede del Festival Nacional del Porro?|San Pelayo|Lorica|Sahagún|Montelíbano
¿Qué música se celebra en el Festival Mono Núñez, en Ginebra, Valle?|Música andina colombiana|Salsa|Vallenato|Música llanera
¿Cómo se llama la joyería tejida en hilos de oro o plata, típica de Mompox?|Filigrana|Barniz|Macramé|Tagua
¿Qué hacía un "sereno" en las ciudades de antes?|Vigilar las calles de noche|Repartir pan al amanecer|Barrer los parques|Llevar cartas a caballo
¿Qué marca es famosa por sus máquinas de coser?|Singer|Olivetti|Philips|Kodak
Complete el refrán: "Al que madruga...|Dios le ayuda|le da sueño|no desayuna|llega tarde
Complete el refrán: "Camarón que se duerme...|se lo lleva la corriente|se queda sin comer|amanece cansado|no ve el sol
Complete el refrán: "En casa de herrero...|cuchillo de palo|todo es de hierro|nadie descansa|puerta de oro
Complete el refrán: "Más vale pájaro en mano...|que cien volando|que jaula vacía|que gato en el tejado|que nido lejano
Complete el refrán: "Perro que ladra...|no muerde|no duerme|quiere comida|cuida bien
Complete el refrán: "No todo lo que brilla...|es oro|es plata|alumbra|es bonito
Complete el refrán: "Ojos que no ven...|corazón que no siente|pies que tropiezan|gato que se escapa|mente que olvida
Complete el refrán: "De tal palo...|tal astilla|tal rama|tal sombra|tal fruto
Complete el refrán: "En boca cerrada...|no entran moscas|no sale humo|no hay hambre|todo se guarda
¿Quién compuso la canción "Colombia tierra querida"?|Lucho Bermúdez|José Barros|Rafael Escalona|Jorge Villamil
¿Quién compuso la cumbia "La piragua"?|José Barros|Lucho Bermúdez|Rafael Escalona|Joe Arroyo
¿Qué boxeador colombiano fue conocido como Kid Pambelé?|Antonio Cervantes|Rodrigo Valdez|Fidel Bassa|Miguel Lora
¿Qué ciclista colombiano ganó la Vuelta a España en 1987?|Lucho Herrera|Fabio Parra|Martín Cochise Rodríguez|Santiago Botero
¿Qué fruta se usa para hacer el bocadillo veleño?|Guayaba|Mango|Lulo|Papaya
Según los agüeros de fin de año, ¿qué se hace para tener muchos viajes?|Salir con una maleta|Comer lentejas|Barrer la casa|Prender una vela azul
¿Cómo se llaman los muñecos que se queman el 31 de diciembre?|Años viejos|Matachines|Cabezones|Mojigangas
¿Cómo se llaman las partes cantadas de la Novena de Aguinaldos?|Gozos|Salmos|Coplas|Trovas
¿Qué oficio tenía San José?|Carpintero|Pescador|Pastor|Herrero
Complete el refrán: "A caballo regalado...|no se le mira el colmillo|se le pone silla|hay que venderlo|se le da pasto
Complete el refrán: "Árbol que nace torcido...|jamás su tronco endereza|da mucha sombra|se cae pronto|no da semilla
Complete el refrán: "Cría cuervos...|y te sacarán los ojos|y tendrás compañía|y cantarán de noche|y volarán lejos
Complete el refrán: "Dime con quién andas...|y te diré quién eres|y te diré dónde vas|y te acompaño|y te presto plata
Complete el refrán: "A palabras necias...|oídos sordos|respuestas largas|boca abierta|ojos cerrados
Complete el refrán: "Barriga llena...|corazón contento|sueño seguro|bolsillo vacío|cara colorada
Complete el refrán: "El que mucho abarca...|poco aprieta|mucho gana|se enriquece|descansa bien
Complete el refrán: "Gallina vieja...|da buen caldo|no pone nunca|se va al corral|canta de noche
Complete el refrán: "Hijo de tigre...|sale pintado|sale manso|come pasto|duerme solo
Complete el refrán: "La curiosidad...|mató al gato|hizo al sabio|abrió la puerta|quemó la sopa
Complete el refrán: "Lo cortés...|no quita lo valiente|no cuesta nada de plata|se hereda|se aprende tarde
Complete el refrán: "Más sabe el diablo por viejo...|que por diablo|que por rico|que por estudiado|que por astuto
Complete el refrán: "Río revuelto...|ganancia de pescadores|peligro de nadadores|agua para todos|puente caído
Complete el refrán: "Zapatero...|a tus zapatos|a tu taller|sin clientes|trabaja de noche
Complete el refrán: "No por mucho madrugar...|amanece más temprano|se gana más|se duerme mejor|llega primero
Complete el refrán: "A buen entendedor...|pocas palabras bastan|muchas explicaciones|no hay regaño|todo le sirve
Complete el refrán: "Del dicho al hecho...|hay mucho trecho|no hay nada|se gana tiempo|hay un refrán
Complete el refrán: "El que ríe de último...|ríe mejor|no entendió|llora después|ríe solo
Complete el refrán: "A falta de pan...|buenas son tortas|no hay desayuno|se come sopa|toca ayunar
Complete el refrán: "Al mal tiempo...|buena cara|buen paraguas|mala gana|puerta cerrada
Complete el refrán: "Cuando el río suena...|piedras lleva|viene el pescado|va a llover|hay fiesta
Complete el refrán: "El hábito no hace...|al monje|al ladrón|al rico|al sabio
Complete el refrán: "En tierra de ciegos...|el tuerto es rey|nadie camina|todos opinan|la luz sobra
Complete el refrán: "La esperanza es...|lo último que se pierde|lo primero que llega|un pájaro verde|cosa de niños
Complete el refrán: "Quien siembra vientos...|recoge tempestades|cosecha cometas|no recoge nada|refresca la tierra
Complete el refrán: "Más vale tarde...|que nunca|que temprano|y con hambre|y acompañado
Complete el refrán: "Agua que no has de beber...|déjala correr|guárdala en la olla|riega las matas|regálala
Complete el refrán: "No dejes para mañana...|lo que puedes hacer hoy|la siesta de hoy|el almuerzo frío|las cuentas del mes
¿Qué compositor vallenato escribió "La casa en el aire"?|Rafael Escalona|Lucho Bermúdez|Jorge Villamil|José A. Morales
¿Qué compositor huilense escribió "Espumas"?|Jorge Villamil|Rafael Escalona|José Barros|Pacho Galán
¿Cómo le decían a Diomedes Díaz?|El Cacique de La Junta|El Jilguero de América|El Ruiseñor de Colombia|El Pollo Vallenato
¿Qué instrumento tocaba principalmente Alfredo Gutiérrez?|Acordeón|Saxofón|Arpa|Piano
¿Cómo se llamaba el personaje lustrabotas de Jaime Garzón?|Heriberto de la Calle|Dioselina Tibaná|John Lenin|Godofredo Cínico Caspa
¿Qué programa de concursos presentaba Fernando González Pacheco, entre otros?|Animalandia|Sábados en familia de Japón|El precio de la historia|La isla de los famosos
¿Quién dirigió "Sábados Felices" desde sus comienzos en 1972?|Alfonso Lizarazo|Jota Mario Valencia|Raúl Santi|Guillermo Vives
¿Qué programa de humor colombiano lleva más de cuatro décadas los sábados?|Sábados Felices|Siempre en domingo|La tele|Zoociedad
¿En qué serie Carlos Vives interpretó a un famoso compositor vallenato?|Escalona|La piragua|El Cacique|Compadres
¿Qué actriz protagonizó "Café, con aroma de mujer" en 1994?|Margarita Rosa de Francisco|Amparo Grisales|Ana María Orozco|Sandra Reyes
¿Qué ciclista colombiano fue apodado "Cochise"?|Martín Emilio Rodríguez|Lucho Herrera|Fabio Parra|Ramón Hoyos
¿Qué boxeador colombiano fue campeón mundial apodado "Happy" Lora?|Miguel Lora|Antonio Cervantes|Fidel Bassa|Irene Pacheco
¿Quién fue el primer campeón mundial de boxeo de Colombia?|Antonio Cervantes|Rodrigo Valdez|Miguel Lora|Fidel Bassa
¿Qué colombiano ganó carreras de Fórmula 1 a comienzos de los años 2000?|Juan Pablo Montoya|Roberto Guerrero|Carlos Muñoz|Sebastián Saavedra
¿Quién anotó el gol del empate contra Alemania en Italia 90?|Freddy Rincón|Faustino Asprilla|Arnoldo Iguarán|Leonel Álvarez
¿Cómo le decían al futbolista Faustino Asprilla?|El Tino|El Pibe|La Gambeta|El Tren
¿Quién fue el técnico de Colombia en el Mundial de Italia 90?|Francisco Maturana|Hernán Darío Gómez|Reinaldo Rueda|Gabriel Ochoa Uribe
¿Qué equipo colombiano ganó la Copa Libertadores en 1989?|Atlético Nacional|América de Cali|Millonarios|Santa Fe
¿Cómo se llama el himno navideño que dice en su título "Noche de..."?|Noche de paz|Noche de ronda|Noche de brujas|Noche de estreno
¿Qué aparato se usaba para escuchar discos de acetato?|El tocadiscos|El betamax|El télex|El mimeógrafo
¿Qué formato de video competía con el VHS?|Betamax|Casete de audio|Disquete|Acetato
¿Con qué se rebobinaba a mano un casete cuando se enredaba?|Un esfero|Un tenedor|Una moneda|Un cuchillo
¿Qué aparato público funcionaba con monedas para llamar?|El teléfono monedero|El fax|El beeper|El telégrafo
¿Qué se usaba para escribir antes del computador?|Máquina de escribir|Licuadora|Radioteléfono|Proyector
¿Qué se usaba para planchar antes de la plancha eléctrica?|Plancha de carbón|Plancha de vapor digital|Secador|Horno microondas
¿Con qué se molía el maíz en casa para las arepas?|Molino de mano|Licuadora de vaso|Rallador de queso|Exprimidor
¿En qué fogón tradicional se cocina con madera?|Fogón de leña|Estufa de inducción|Horno microondas|Freidora de aire
¿Qué era el "trapiche"?|Un molino para la caña|Un tipo de sombrero|Un baile|Un juego de cartas
¿Cómo se llama la unidad fraccionaria del peso colombiano?|Centavo|Céntimo de euro|Real inglés|Penique
¿Qué se jugaba con una pita que se enrolla para hacerlo bailar en el suelo?|Trompo|Yoyo|Balero|Catapis
¿Qué juego de niñas y niños consiste en saltar casillas dibujadas en el piso?|La golosa|Las escondidas|Ponchados|El yermis
¿Cómo se le llama en Colombia a las canicas?|Bolas o piquis|Trompos|Zumbambicas|Jacks
Complete el refrán: "A Dios rogando...|y con el mazo dando|y en la casa esperando|y la vela prendiendo|y el pan comiendo
Complete el refrán: "Al pan, pan...|y al vino, vino|y al queso, queso|y a la mesa todos|y el café caliente
Complete el refrán: "Cada loco...|con su tema|con su casa|en su silla|con su plata
Complete el refrán: "Cada oveja...|con su pareja|a su potrero|con su lana|tiene dueño
Complete el refrán: "Candil de la calle...|oscuridad de la casa|luz de la plaza|alumbra al vecino|se apaga temprano
Complete el refrán: "Del ahogado...|el sombrero|la camisa|los zapatos|el reloj
Complete el refrán: "El pez muere...|por la boca|por la cola|de viejo|en la red ajena
Complete el refrán: "El que busca...|encuentra|se pierde|se cansa|no come
Complete el refrán: "El que la hace...|la paga|la goza|la olvida|la repite
Complete el refrán: "El que tiene boca...|se equivoca|come primero|canta bonito|pide plata
Complete el refrán: "Entre gustos...|no hay disgustos|todo es caro|manda la mamá|siempre hay pelea
Complete el refrán: "La unión hace...|la fuerza|la fiesta|la plata|la paz del gato
Complete el refrán: "Lo que no mata...|engorda|cura|enferma|alimenta
Complete el refrán: "Más vale prevenir...|que lamentar|que comer|que pagar|que correr
Complete el refrán: "Nadie es profeta...|en su tierra|en la iglesia|en su juventud|sin barba
Complete el refrán: "Ojo por ojo...|diente por diente|nariz por nariz|y todos felices|mano por pie
Complete el refrán: "Una golondrina...|no hace verano|no hace nido|trae la lluvia|anuncia visita
Complete el refrán: "Vísteme despacio...|que tengo prisa|que hace frío|que estoy dormido|que es domingo
Complete el refrán: "Soldado advertido...|no muere en guerra|duerme tranquilo|gana medalla|corre primero
¿Qué se dejaba detrás de la puerta, según el agüero, para que una visita se fuera pronto?|Una escoba|Un paraguas abierto|Una olla|Un zapato nuevo
¿Con qué se asocia derramar la sal, según los agüeros?|Mala suerte|Matrimonio|Viaje|Plata segura
¿Qué planta se usa mucho en aromática para calmar los nervios?|Toronjil|Ortiga brava|Pringamoza|Cactus
¿Cómo se llama la fiesta en la que una niña cumple quince años?|Quinceañera|Bautizo|Primera comunión|Grado
¿Qué baile abre tradicionalmente la fiesta de quince?|El vals|El mapalé|El joropo|El breakdance
¿Qué se le amarra a un bebé para protegerlo del "mal de ojo"?|Una manilla con azabache|Un reloj|Una corbata|Una cinta de casete
¿Qué se prendía cuando se iba la luz en las casas?|Una vela|Un ventilador|Un televisor|Una nevera
¿Cómo se llama el juego de azar de cartones con números que se tapan con granos de maíz?|Bingo|Dominó|Ajedrez|Parqués
¿Qué juego de cartas con baraja española es muy popular en los paseos?|La brisca o el tute|Uno|Póker texano en línea|Magic
¿Cuáles son los palos de la baraja española?|Oros, copas, espadas y bastos|Corazones, picas, tréboles y diamantes|Sol, luna, estrella y nube|Rojo, verde, azul y amarillo
¿Cómo se llama el paseo familiar en el que se cocina junto al río?|Paseo de olla|Crucero|Safari|Peregrinaje polar
¿Qué se echaba a la ropa blanca para que quedara más blanca al lavar?|Azul de lavar o añil|Tinta negra|Café molido|Miel
¿En qué se guardaba la leche que dejaba el lechero a domicilio?|Cantina|Canasto de mimbre|Costal|Carriel
¿Qué transporte colorido sin ventanas laterales lleva gente y carga por las veredas?|La chiva|El metro|El tranvía|El crucero
¿Qué cantante mexicano protagonizó la película "Nosotros los pobres"?|Pedro Infante|Vicente Fernández|José José|Juan Gabriel
¿Qué cómico mexicano hizo famoso a un personaje de habla enredada, con bigotico y pantalón caído?|Cantinflas|Tin Tan de España|Charles Chaplin|Capulina de Chile
¿Cómo se llamaba el dúo de humor "El Gordo y el..."?|El Flaco|El Calvo|El Alto|El Mudo
¿Qué actor británico creó al vagabundo de bombín y bastón?|Charles Chaplin|Sean Connery|Cantinflas|Buster Keaton
¿Quién fue conocido como el "Rey del rock and roll"?|Elvis Presley|Frank Sinatra|Julio Iglesias|Nat King Cole
¿Qué grupo inglés formaron John, Paul, George y Ringo?|The Beatles|The Rolling Stones|Queen|Bee Gees
¿Cómo se llama el cantante español famoso por "Me olvidé de vivir"?|Julio Iglesias|Raphael|Camilo Sesto|Nino Bravo
¿Cómo le decían al cantante ecuatoriano Julio Jaramillo?|El Ruiseñor de América|El Sol de México|El Jefe|El Cacique
¿Qué papa polaco visitó Colombia en 1986?|Juan Pablo II|Francisco|Pablo VI|Benedicto XVI
¿Qué pueblo del Tolima desapareció por la avalancha de 1985?|Armero|Honda|Mariquita|Melgar
¿Qué presidente colombiano es recordado por traer la televisión en 1954?|Gustavo Rojas Pinilla|Alfonso López Pumarejo|Belisario Betancur|César Gaviria
¿Qué colombiano ganó el Premio Nobel de Paz en 2016?|Juan Manuel Santos|Álvaro Uribe|Belisario Betancur|Ernesto Samper`;
const trivia_medios = `¿Cómo se llama el líder pelirrojo de los Thundercats?|Leon-O|Tigro|Pantro|Mumm-Ra
¿Qué villano con cara de calavera enfrenta a He-Man?|Skeletor|Megatron|Destructor|Gárgamel
¿Cuál de las Tortugas Ninja usa antifaz naranja?|Miguel Ángel|Leonardo|Rafael|Donatello
¿Cómo se llama la rata que entrena a las Tortugas Ninja?|Splinter|Yoda|Miyagi|Roshi
¿Cómo se llama el brujo que persigue a los Pitufos?|Gárgamel|Merlín|Skeletor|Jafar
¿Cómo se llama el perro de Los Supersónicos?|Astro|Dino|Pluto|Pulgoso
¿Quién es el líder de los Autobots en "Transformers"?|Optimus Prime|Megatron|Bumblebee|Starscream
¿Qué Caballero del Zodiaco usa la armadura de Pegaso?|Seiya|Shiryu|Hyoga|Ikki
¿A qué diosa protegen los Caballeros del Zodiaco?|Atenea|Afrodita|Hera|Artemisa
¿Qué deporte practicaba Oliver Atom en "Supercampeones"?|Fútbol|Béisbol|Voleibol|Baloncesto
¿Cómo se llama el arquero estrella amigo de Oliver en "Supercampeones"?|Benji Price|Tom Misaki|Steve Hyuga|Bruce Harper
¿Cómo se llama la protagonista de "Sailor Moon" en el doblaje latino?|Serena|Lita|Rei|Mina
¿Cómo se llama el hijo mayor de Gokú en "Dragon Ball Z"?|Gohan|Goten|Trunks|Vegeta
¿Cuántas esferas del dragón hay que reunir para pedir el deseo?|Siete|Cinco|Nueve|Doce
¿Qué caricatura tiene a un niño con cabeza de balón?|¡Oye, Arnold!|Doug|Rugrats|CatDog
¿Cómo se llama el bebé valiente que lidera a los "Rugrats"?|Tommy|Carlitos|Fili|Kimi
¿Qué ratón planea conquistar el mundo junto a Pinky?|Cerebro|Jerry|Speedy González|Mickey Mouse
¿Qué detective torpe saca aparatos de su sombrero y su gabardina?|Inspector Gadget|Dick Tracy|Sherlock Holmes|Inspector Clouseau
¿Cómo se llama el amigo flaco y miedoso inseparable de Scooby-Doo?|Shaggy|Fred|Scrappy|Pablo Mármol
¿Quién atiende la taberna que visita Homero Simpson?|Moe|Barney|Apu|Lenny
¿Qué instrumento toca Lisa Simpson?|Saxofón|Trompeta|Clarinete|Violín
¿Cómo se llaman los tres sobrinos del Pato Donald?|Hugo, Paco y Luis|Pepe, Paco y Juan|Hugo, Pablo y José|Tito, Paco y Lalo
¿Qué personaje de "Patoaventuras" nada en su bóveda llena de monedas?|Rico McPato|Pato Lucas|Pato Donald|Ciro Peraloca
¿Qué marca tienen los inventos que usa el Coyote contra el Correcaminos?|ACME|ATLAS|APEX|OMEGA
¿Qué gato naranja ama la lasaña y odia los lunes?|Garfield|Silvestre|Félix|Don Gato
¿En qué serie Kevin Arnold contaba recuerdos de su juventud?|Los años maravillosos|Salvado por la campana|Tres por tres|Blanco y negro
¿Qué actor protagonizó la serie "El príncipe del rap"?|Will Smith|Eddie Murphy|Jamie Foxx|Martin Lawrence
¿En qué ciudad viven los protagonistas de la serie "Friends"?|Nueva York|Chicago|Los Ángeles|Boston
¿Cómo se apellidan los agentes de "Los expedientes secretos X"?|Mulder y Scully|Starsky y Hutch|Cagney y Lacey|Crockett y Tubbs
¿De qué color era Jason, el primer líder de los Power Rangers?|Rojo|Verde|Azul|Negro
¿Cómo se llama el perro de Marimar en la telenovela?|Pulgoso|Firulais|Solovino|Canelo
¿Qué personaje de "El Chavo del 8" le lleva flores a doña Florinda?|El profesor Jirafales|Don Ramón|El Señor Barriga|Jaimito, el cartero
¿Qué actriz interpretó a Patricia Fernández en "Yo soy Betty, la fea"?|Lorna Cepeda|Natalia Ramírez|Stefanía Gómez|Marcela Posada
¿Cómo se llama el diseñador de Ecomoda en "Yo soy Betty, la fea"?|Hugo Lombardi|Mario Calderón|Daniel Valencia|Saúl Gutiérrez
¿Cómo se llama el mensajero de Ecomoda en "Yo soy Betty, la fea"?|Freddy|Wilson|Nicolás|Román
¿Qué apellido tienen Norma, Jimena y Sarita en "Pasión de gavilanes"?|Elizondo|Valencia|Montenegro|Mendoza
¿Qué actor interpretó a Edilberto en la telenovela colombiana "Los Reyes"?|Enrique Carriazo|Robinson Díaz|Miguel Varoni|Diego Trujillo
¿Quién escribió "Yo soy Betty, la fea" y "Café, con aroma de mujer"?|Fernando Gaitán|Gustavo Bolívar|Dago García|Julio Jiménez
¿Qué canción bailaba Pedro, el escamoso, con su paso característico?|El pirulino|La pollera colorá|La lambada|El baile del perrito
¿En qué película Keanu Reeves escoge entre una pastilla roja y una azul?|Matrix|Máxima velocidad|Constantine|Punto de quiebre
¿Qué actor hizo famosa la frase "Hasta la vista, baby"?|Arnold Schwarzenegger|Jean-Claude Van Damme|Steven Seagal|Chuck Norris
¿Qué actor interpretó a John McClane en "Duro de matar"?|Bruce Willis|Mel Gibson|Harrison Ford|Kurt Russell
¿Qué actriz protagonizó "Mujer bonita" junto a Richard Gere?|Julia Roberts|Meg Ryan|Sandra Bullock|Demi Moore
¿Qué actor protagonizó "Dirty Dancing" y "Ghost, la sombra del amor"?|Patrick Swayze|Tom Cruise|Kevin Costner|John Travolta
¿Qué arte marcial le enseña el señor Miyagi a Daniel?|Karate|Kung fu|Judo|Taekwondo
¿Quién canta "My Heart Will Go On", el tema de "Titanic"?|Céline Dion|Whitney Houston|Mariah Carey|Barbra Streisand
¿En qué película Robin Williams se disfraza de niñera?|Papá por siempre|Jumanji|Patch Adams|Hook
¿En qué película de 1995 un juego de mesa llena la casa de animales salvajes?|Jumanji|Casper|Babe|Pocahontas
¿Cómo se llama la criatura tierna de "Gremlins" que no se debe mojar?|Gizmo|Falkor|Chucky|Ewok
¿Cómo se llama el tío malvado de Simba en "El rey león"?|Scar|Mufasa|Rafiki|Zazú
¿Qué actor interpretó a Jack Sparrow en "Piratas del Caribe"?|Johnny Depp|Orlando Bloom|Brad Pitt|Geoffrey Rush
¿Quién era el vocalista de Soda Stereo?|Gustavo Cerati|Charly García|Andrés Calamaro|Fito Páez
¿Qué banda mexicana canta "Rayando el sol" y "Oye mi amor"?|Maná|Caifanes|Café Tacvba|Molotov
¿Qué banda argentina canta "Matador"?|Los Fabulosos Cadillacs|Los Auténticos Decadentes|Los Pericos|Soda Stereo
¿Qué banda hizo famosa la canción "Lamento boliviano"?|Los Enanitos Verdes|Hombres G|Los Prisioneros|Los Rodríguez
¿De qué país es la banda Hombres G?|España|Argentina|México|Chile
¿De qué país es la banda Los Prisioneros?|Chile|Perú|España|Uruguay
¿Qué banda española canta "La flaca"?|Jarabe de Palo|Duncan Dhu|Mecano|Héroes del Silencio
¿En qué álbum de Shakira está la canción "Estoy aquí"?|Pies descalzos|Servicio de lavandería|Peligro|Magia
¿Qué cantante colombiano canta "La camisa negra"?|Juanes|Cabas|Fonseca|Andrés Cepeda
¿Qué cantante bogotano hizo famosa la canción "Te mando flores"?|Fonseca|Andrés Cepeda|Santiago Cruz|Cabas
¿Qué cantante colombiano fue la voz del grupo Poligamia?|Andrés Cepeda|Fonseca|Juanes|Cabas
¿Qué canción del dúo Los del Río puso a bailar a todo el mundo en los 90?|Macarena|Aserejé|La bomba|Mayonesa
¿Qué grupo español lanzó la canción "Aserejé" en 2002?|Las Ketchup|Mecano|Azúcar Moreno|La Oreja de Van Gogh
¿Qué cantante hizo famosa "Livin' la vida loca" en 1999?|Ricky Martin|Chayanne|Enrique Iglesias|Marc Anthony
¿Qué cantante puertorriqueño es famoso por "Torero" y "Salomé"?|Chayanne|Ricky Martin|Luis Fonsi|Marc Anthony
¿Qué grupo canta "Wannabe"?|Spice Girls|Destiny's Child|The Bangles|TLC
¿Qué banda canta "Smells Like Teen Spirit"?|Nirvana|Pearl Jam|Metallica|Oasis
¿Qué dominicano canta "Ojalá que llueva café"?|Juan Luis Guerra|Wilfrido Vargas|Sergio Vargas|Johnny Ventura
¿Qué merenguero canta "Suavemente"?|Elvis Crespo|Eddy Herrera|Toño Rosario|Wilfrido Vargas
¿Quién compuso y canta "Pedro Navaja"?|Rubén Blades|Héctor Lavoe|Óscar D'León|Cheo Feliciano
¿En qué banda se hizo famoso Slash, el guitarrista del sombrero de copa?|Guns N' Roses|Aerosmith|Bon Jovi|Metallica
¿Qué artista canta "Gasolina", éxito del reguetón de 2004?|Daddy Yankee|Don Omar|Tego Calderón|Nicky Jam
¿Qué marca de chocolatinas trae láminas para llenar un álbum de animales?|Jet|Jumbo|Gol|Nucita
¿Qué consola portátil lanzó Nintendo en 1989?|Game Boy|Game Gear|PSP|Atari Lynx
¿Cómo se llama el hermano de gorra verde de Mario?|Luigi|Wario|Toad|Yoshi
¿En qué videojuego de pelea aparecen Ryu, Ken y Chun-Li?|Street Fighter|Mortal Kombat|Tekken|Killer Instinct
¿Qué aventurera protagoniza los videojuegos "Tomb Raider"?|Lara Croft|Jill Valentine|Samus Aran|Chun-Li
¿Qué enciclopedia digital de Microsoft venía en CD?|Encarta|Wikipedia|Larousse|Británica
¿Qué celulares tenían un PIN para agregar contactos a su chat propio?|BlackBerry|Nokia|Motorola|Siemens
¿Qué reproductor de música lanzó Apple en 2001?|iPod|Zune|Discman|Walkman
¿Qué selección ganó el Mundial de fútbol de 1998?|Francia|Brasil|Italia|Alemania
¿Qué piloto alemán ganó siete títulos de Fórmula 1?|Michael Schumacher|Sebastian Vettel|Nico Rosberg|Ralf Schumacher
¿Qué francés le dio un cabezazo a Materazzi en la final del Mundial 2006?|Zinedine Zidane|Thierry Henry|Patrick Vieira|Franck Ribéry
¿Qué equipo colombiano ganó la Copa Libertadores en 2004?|Once Caldas|América de Cali|Deportivo Cali|Millonarios
¿Quién hizo el gol de Colombia en la final de la Copa América 2001?|Iván Ramiro Córdoba|Víctor Aristizábal|Mario Alberto Yepes|Freddy Grisales
¿Con qué equipo de la NBA ganó Michael Jordan seis títulos?|Chicago Bulls|Los Angeles Lakers|Boston Celtics|Miami Heat
¿En qué deporte brilló el barranquillero Édgar Rentería?|Béisbol|Boxeo|Fútbol|Atletismo
¿Qué famosa carrera ganó Juan Pablo Montoya en 2000 y 2015?|Las 500 Millas de Indianápolis|Las 24 Horas de Le Mans|El Gran Premio de Mónaco|Las 500 Millas de Daytona
¿Qué colombiano fue campeón mundial de contrarreloj en ciclismo en 2002?|Santiago Botero|Víctor Hugo Peña|Mauricio Soler|Fabio Parra
¿Cómo se llama la empresa de moda de "Yo soy Betty, la fea"?|Ecomoda|Modastilo|Fashion Group|Textiles Mendoza
¿Cómo se llama el jefe de quien se enamora Betty, la fea?|Armando Mendoza|Mario Calderón|Nicolás Mora|Daniel Valencia
¿Cómo apodaban a la protagonista de "Café, con aroma de mujer"?|Gaviota|Paloma|Alondra|Golondrina
¿Qué actor protagonizó "Pedro, el escamoso"?|Miguel Varoni|Jorge Enrique Abello|Guy Ecker|Robinson Díaz
¿Cómo le dicen al futbolista Carlos Valderrama?|El Pibe|El Tino|El Tigre|El Loco
¿Qué arquero colombiano hizo la famosa jugada del escorpión?|René Higuita|Óscar Córdoba|Faryd Mondragón|David Ospina
¿Cuál fue el marcador de Colombia contra Argentina en Buenos Aires en 1993?|5 a 0|3 a 1|2 a 0|4 a 2
¿En qué año ganó la Selección Colombia la Copa América como anfitriona?|2001|1994|2011|1987
¿En qué ciudad nació Carlos Vives?|Santa Marta|Valledupar|Barranquilla|Cartagena
¿Quién era conocida como la reina de la salsa?|Celia Cruz|La India|Gloria Estefan|Totó la Momposina
¿Quién creó el programa "El Chavo del 8"?|Roberto Gómez Bolaños|Ramón Valdés|Carlos Villagrán|Cantinflas
¿Qué significa "hacer una vaca" en Colombia?|Recoger plata entre varios|Comprar una finca|Hacer un asado|Quedarse dormido
¿Qué significa "dar papaya" en Colombia?|Ponerse en riesgo de que se aprovechen|Regalar fruta|Invitar a comer|Hacer un favor
¿Cómo se le dice en Colombia a una taza pequeña de café negro?|Tinto|Perico|Carajillo|Pintado
¿Quién fue la primera persona de Colombia en ganar un oro olímpico?|María Isabel Urrutia|Mariana Pajón|Caterine Ibargüen|Óscar Figueroa
¿En qué ciudad se celebra el Festival de la Leyenda Vallenata?|Valledupar|Riohacha|Santa Marta|Sincelejo
¿En qué municipio está la famosa Catedral de Sal?|Zipaquirá|Nemocón|Chía|Guatavita
¿A qué ciudad le dicen "la ciudad de la eterna primavera"?|Medellín|Bucaramanga|Pereira|Popayán
¿Cómo se llama el mejor amigo de Betty, la fea?|Nicolás Mora|Mario Calderón|Freddy Stewart|Wilson Sastoque
¿Cómo se llama la novia de Armando en "Yo soy Betty, la fea"?|Marcela Valencia|Patricia Fernández|María Beatriz|Catalina Ángel
¿Qué apodo recibe Patricia Fernández en "Betty, la fea"?|La Peliteñida|La Bruja|La Coneja|La Gaviota
¿Cómo se llama el papá de Betty, la fea?|Don Hermes|Don Roberto|Don Efraín|Don Armando
¿Quién interpretó a Betty en la versión original colombiana?|Ana María Orozco|Natalia Ramírez|Lorna Cepeda|Marcela Posada
¿En qué telenovela aparecen Pedro Coral y la doctora Paula Dávila?|Pedro, el escamoso|La hija del mariachi|Francisco el matemático|Pasión de gavilanes
¿Qué telenovela contaba la historia de tres hermanos Reyes que buscan vengar a su hermana?|Pasión de gavilanes|La saga, negocio de familia|Zorro|Hasta que la plata nos separe
¿En qué serie un profesor de matemáticas trabaja en un colegio público de Bogotá?|Francisco el matemático|Padres e hijos|Clase aparte del mar|Oki Doki
¿Qué serie familiar colombiana duró más de quince años en las tardes?|Padres e hijos|Los Reyes|Pobre Pablo|Vecinos
¿A quién se le suele decir "cachaco" en Colombia?|A la persona del interior, sobre todo bogotana|A la persona de la Costa|A la persona de los Llanos|A la persona del Amazonas
La R de la sigla RCN viene de...|Radio|Revista|Red|Regional
¿En qué serie mexicana el personaje vive en un barril en la vecindad?|El Chavo del 8|El Chapulín Colorado|Cero en conducta|La familia Peluche
¿Cómo se llama el dueño de la vecindad que cobra la renta en "El Chavo"?|Señor Barriga|Don Ramón|Profesor Jirafales|Jaimito
¿Qué frase es típica del Chapulín Colorado?|"¡No contaban con mi astucia!"|"¡Elemental, mi querido Watson!"|"¡Hasta la vista, baby!"|"¡Que la fuerza te acompañe!"
¿Cómo se llama el niño amarillo travieso de Springfield?|Bart Simpson|Milhouse Flanders|Homero|Ned
¿En qué anime el protagonista Gokú busca las esferas?|Dragon Ball|Naruto|Pokémon|Los Caballeros del Zodiaco
¿De qué color es Pikachu, el Pokémon eléctrico?|Amarillo|Azul|Verde|Morado
¿Qué personaje de videojuego es un plomero con gorra roja?|Mario|Sonic|Link|Pac-Man
¿Qué videojuego clásico consiste en encajar piezas que caen?|Tetris|Pac-Man|Pong|Contra
¿Cómo se llama el erizo azul veloz de los videojuegos?|Sonic|Crash|Kirby|Yoshi
¿Qué mascota virtual de bolsillo había que alimentar en los años 90?|Tamagotchi|Furby de agua|Walkman|Beeper
¿Qué aparato portátil reproducía casetes con audífonos?|Walkman|Discman|iPod|Betamax
¿Qué programa de mensajería de Microsoft se usaba con "zumbidos"?|MSN Messenger|WhatsApp|Telegram|Skype empresarial
¿Qué película trata de un barco gigante que choca con un iceberg?|Titanic|Poseidón|Piratas del Caribe|Náufrago
¿Qué película tiene a un extraterrestre que quiere llamar a casa?|E.T.|Alien|Men in Black|Avatar
¿En qué saga hay un niño mago con una cicatriz en forma de rayo?|Harry Potter|Las crónicas de Narnia|El señor de los anillos|Percy Jackson
¿En qué película de Disney una joven tiene el pelo larguísimo encerrada en una torre?|Enredados|La Cenicienta|Mulán|Pocahontas
¿Qué película tiene un parque con dinosaurios clonados?|Jurassic Park|King Kong|Godzilla|La era de hielo
¿Qué actor interpretó a Rocky Balboa?|Sylvester Stallone|Arnold Schwarzenegger|Bruce Willis|Chuck Norris
¿Qué película navideña tiene a un niño olvidado en casa?|Mi pobre angelito|El Grinch|El expreso polar|Santa Cláusula
¿Quién es el personaje verde que quiere robarse la Navidad?|El Grinch|Shrek|Hulk|Yoda
¿Qué cantante es conocido como "el rey del pop"?|Michael Jackson|Elvis Presley|Luis Miguel|Freddie Mercury
¿Qué cantante mexicano es llamado "El Sol de México"?|Luis Miguel|Vicente Fernández|Juan Gabriel|Cristian Castro
¿Qué cantante mexicano de rancheras era llamado "Chente"?|Vicente Fernández|Antonio Aguilar|Pedro Infante|José José
¿Qué cantante mexicano era llamado "el Príncipe de la Canción"?|José José|Juan Gabriel|Marco Antonio Solís|Luis Miguel
¿Qué grupo británico cantaba con Freddie Mercury?|Queen|The Beatles|The Police|U2
¿De qué país era Soda Stereo?|Argentina|Chile|México|España
¿Qué grupo colombiano de rock-fusión canta "Bolero falaz"?|Aterciopelados|Kraken|Doctor Krápula|1280 Almas
¿Qué cantante lideraba Kraken, banda de rock de Medellín?|Elkin Ramírez|Andrea Echeverri|Juanes|César López
¿Quién es la vocalista de Aterciopelados?|Andrea Echeverri|Fonseca|Adriana Lucía|Marbelle
¿Cómo se llama el grupo de rock en el que empezó Juanes?|Ekhymosis|Poligamia|La Pestilencia|Superlitio
¿Qué grupo de Cali-Chocó canta "Somos Pacífico"?|ChocQuibTown|Herencia de Timbiquí|Monsieur Periné|Systema Solar
¿Cuál es la orquesta caleña famosa por "Cali Pachanguero"?|Grupo Niche|Guayacán Orquesta|La Sonora Carruseles|Los Titanes
¿Quién fundó el Grupo Niche?|Jairo Varela|Joe Arroyo|Fruko|Alexis Lozano
¿Qué colombiana ganó el título de Miss Universo en 2014?|Paulina Vega|Ariadna Gutiérrez|Taliana Vargas|Catalina Robayo
¿Quién fue la Miss Universo colombiana de 1958?|Luz Marina Zuluaga|Paulina Vega|Susana Caldas|Paola Turbay
¿Qué colombiana ganó el oro en pesas en Sídney 2000?|María Isabel Urrutia|Mabel Mosquera|Leidy Solís|Yuri Alvear
¿Qué colombiano ganó el Giro de Italia en 2014?|Nairo Quintana|Rigoberto Urán|Esteban Chaves|Egan Bernal
¿En qué año ganó Egan Bernal el Tour de Francia?|2019|2014|2016|2022
¿En qué país fue el Mundial donde Andrés Escobar jugó por última vez, en 1994?|Estados Unidos|Italia|Francia|México
¿Qué significa "mamar gallo" en Colombia?|Tomar del pelo o bromear|Madrugar mucho|Criar gallos|Comer pollo
¿Qué significa "estar en la olla"?|Estar muy mal de plata o de situación|Estar cocinando|Estar de vacaciones|Tener mucho calor
¿Qué significa "me cogió la tarde"?|Se me hizo tarde|Me dio sueño|Me asoleé|Me dio hambre
¿Qué es "un parche" para los colombianos?|Un grupo o plan de amigos|Una deuda|Un dolor de muela|Un tipo de sopa
¿Qué significa "sacar la piedra"?|Hacer enojar a alguien|Construir un muro|Trabajar en una mina|Ganar un premio
¿Qué significa "ponerse las pilas"?|Ponerse alerta y activo|Cargar el celular|Irse a dormir|Vestirse elegante
¿Qué significa "hacer conejo"?|Irse sin pagar|Saltar muy alto|Cocinar para todos|Adoptar una mascota
¿Qué es una "rumba"?|Una fiesta|Un regaño|Una siesta|Una fila
¿Qué es "un guayabo" en Colombia después de la fiesta?|La resaca|Un postre|Un árbol sembrado|Un regalo
¿Qué significa "estar embolatado"?|Estar perdido, confundido o sin encontrarse|Estar de fiesta|Estar muy elegante|Estar descansando
¿Qué significa "¡qué oso!"?|Qué vergüenza|Qué miedo a los animales|Qué frío|Qué rico
¿Qué es "la ñapa"?|Un poquito extra que regalan|Una multa|Un sombrero|Una siesta
¿Qué es "un sapo" en el habla colombiana?|Un chismoso o delator|Un buen nadador|Un jefe|Un niño
¿Qué es "cantaleta"?|Regaño largo y repetido|Canción infantil|Instrumento de viento|Plato con papa
¿Qué telenovela juvenil mexicana tenía al grupo RBD?|Rebelde|Muchachitas|Carrusel|Primer amor a mil por hora
¿Qué actriz y cantante mexicana protagonizó "María la del barrio"?|Thalía|Lucero|Paulina Rubio|Gloria Trevi
¿Cómo se llamaba la mascota robot de la serie "El auto fantástico", el carro que hablaba?|KITT|R2-D2|HAL|Bumblebee
¿En qué serie un hombre resuelve todo con una navaja y cinta?|MacGyver|Kojak|Columbo|Baywatch
¿Qué serie de salvavidas tenía escenas corriendo por la playa?|Guardianes de la bahía|Los magníficos|División Miami|Lobo del aire
¿Cómo se llama el extraterrestre peludo de una comedia de los 80 que quería comer gatos?|Alf|E.T.|Yoda|Gizmo
¿Qué superheroína televisiva giraba para transformarse?|La Mujer Maravilla|Gatúbela|La Mujer Biónica|Xena
¿Qué caricatura tiene a un gato persiguiendo a un ratón llamado Jerry?|Tom y Jerry|Silvestre y Piolín|El gato Félix|Don Gato
¿Cómo se llama el canario amarillo que persigue Silvestre?|Piolín|Lucas|Porky|Speedy
¿Qué conejo pregunta "¿Qué hay de nuevo, viejo?"?|Bugs Bunny|Roger Rabbit|Tambor|Peter Rabbit
¿En qué caricatura viven en la edad de piedra Pedro y Vilma?|Los Picapiedra|Los Supersónicos|Los Simpson|Los Pitufos
¿Qué héroes azules caricaturescos tienen un jefe llamado Papá?|Los Pitufos|Los Thundercats|Los Motorratones|Los Gummis
¿Cuál es el grito de poder de He-Man?|"¡Por el poder de Grayskull!"|"¡Avengers, unidos!"|"¡Al infinito y más allá!"|"¡Shazam!"
¿Qué robot gigante se arma con cinco leones?|Voltron|Mazinger Z|Optimus Prime|Astro Boy
¿En qué película un científico viaja en el tiempo en un carro DeLorean?|Volver al futuro|Terminator|Los cazafantasmas|Gremlins
¿Qué película tiene a un equipo que atrapa fantasmas?|Los cazafantasmas|Hombres de negro|Casper|Beetlejuice
¿Qué arqueólogo del cine usa látigo y sombrero?|Indiana Jones|James Bond|Rambo|El Zorro
¿En qué saga aparecen Luke Skywalker y Darth Vader?|Star Wars|Star Trek|Matrix|Alien
¿Qué agente secreto pide el martini "agitado, no revuelto"?|James Bond|Ethan Hunt|Jason Bourne|Sherlock Holmes
¿Qué película tiene un niño que dice "veo gente muerta"?|El sexto sentido|El exorcista|Poltergeist|El aro
¿Qué película protagonizada por Tom Hanks dice "la vida es como una caja de chocolates"?|Forrest Gump|Náufrago|Big|Apolo 13
¿Cómo se llama el balón amigo del náufrago en "Náufrago"?|Wilson|Spalding|Mikasa|Golty
¿Qué actor protagonizó "La máscara"?|Jim Carrey|Robin Williams|Eddie Murphy|Adam Sandler
¿Qué colombiana actuó en la serie "Modern Family" como Gloria?|Sofía Vergara|Catalina Sandino|Natalia Reyes|Isabella Santodomingo
¿Qué colombiana fue nominada al Óscar por "María llena eres de gracia"?|Catalina Sandino|Sofía Vergara|Angie Cepeda|Amparo Grisales
¿Qué película colombiana de 1993 trata de vecinos que se unen para evitar un desalojo?|La estrategia del caracol|Rosario Tijeras|La vendedora de rosas|Soñar no cuesta nada
¿Quién dirigió "La estrategia del caracol"?|Sergio Cabrera|Víctor Gaviria|Ciro Guerra|Dago García
¿Qué director paisa hizo "Rodrigo D" y "La vendedora de rosas"?|Víctor Gaviria|Sergio Cabrera|Ciro Guerra|Harold Trompetero
¿Qué película colombiana fue nominada al Óscar en 2016?|El abrazo de la serpiente|El paseo|Sumas y restas|La sirga
¿Qué alcalde de Bogotá usó mimos para enseñar cultura ciudadana?|Antanas Mockus|Enrique Peñalosa|Lucho Garzón|Samuel Moreno
¿Qué aparato pequeño recibía mensajes antes del celular?|El beeper|El fax|El módem|El télex de bolsillo
¿Qué juego venía instalado en los celulares Nokia antiguos?|La culebrita|Candy Crush|Fortnite|Angry Birds
¿Qué se usaba para guardar archivos antes de la memoria USB?|El disquete|El casete VHS|El acetato|La cinta pegante
¿Qué sonido hacía el internet antiguo al conectarse?|El del módem telefónico|El de una campana de iglesia|El de una licuadora programada|El de un timbre de puerta
¿Qué cubo de colores se arma girando sus caras?|El cubo de Rubik|El tangram|El jenga|El sudoku
¿Qué juguete bajaba y subía con una cuerda enrollada en la mano?|El yoyo|El trompo|El balero|La perinola`;
const trivia_jovenes = `¿En qué pueblo ocurre la serie "Stranger Things"?|Hawkins|Riverdale|Derry|Springfield
¿Qué materia enseñaba Walter White en el colegio en "Breaking Bad"?|Química|Física|Biología|Matemáticas
¿Quién planea los atracos en "La casa de papel"?|El Profesor|Denver|Río|Helsinki
¿Cuál es el verdadero nombre del popular "Baby Yoda"?|Grogu|Din Djarin|Ahsoka|Mace Windu
¿En qué serie varias familias se disputan el Trono de Hierro?|Game of Thrones|Vikingos|The Witcher|Outlander
¿Cómo se llama la mano que acompaña a Merlina?|Dedos|Largo|Pericles|Homero
¿Qué personaje de "The Big Bang Theory" dice "¡Bazinga!"?|Sheldon|Leonard|Howard|Raj
¿Qué producto vende la empresa Dunder Mifflin en la serie "The Office"?|Papel|Muebles|Seguros|Computadores
¿Qué elemento domina Aang desde niño en "Avatar: la leyenda de Aang"?|Aire|Agua|Tierra|Fuego
¿Cómo se llaman los mellizos protagonistas de "Gravity Falls"?|Dipper y Mabel|Finn y Jake|Phineas y Ferb|Star y Marco
¿Cómo se llama el perro mágico de "Hora de aventura"?|Jake|Finn|Gunter|Coraje
¿En qué restaurante trabaja Bob Esponja?|El Crustáceo Cascarudo|El Balde de Carnada|Los Pollos Hermanos|Krusty Burger
¿Cómo se llama el ornitorrinco de "Phineas y Ferb"?|Perry|Terry|Harry|Jerry
¿Qué animal es la policía Judy Hopps en "Zootopia"?|Una coneja|Una zorra|Una nutria|Una oveja
¿Cómo se llama el reino donde viven Elsa y Anna en "Frozen"?|Arendelle|Corona|Agrabah|DunBroch
¿En qué celebración mexicana ocurre la película "Coco"?|Día de Muertos|Las Posadas|Día de la Independencia|Día de la Candelaria
¿Cómo llama Sulley a la niña en "Monsters, Inc."?|Boo|Lilo|Bonnie|Agnes
¿Cómo se llama el bebé de "Los Increíbles"?|Jack-Jack|Dash|Violeta|Frozono
¿Cómo se llama el panda protagonista de "Kung Fu Panda"?|Po|Shifu|Oogway|Tai Lung
¿Qué animal es Gloria en la película "Madagascar"?|Una hipopótama|Una jirafa|Una cebra|Una leona
¿Qué intenta guardar siempre la ardilla Scrat en "La era de hielo"?|Una bellota|Una fresa|Una zanahoria|Una manzana
¿Qué emoción de color naranja llega en "Intensamente 2"?|Ansiedad|Envidia|Vergüenza|Nostalgia
¿Cuál es el don de Luisa en la película "Encanto"?|La superfuerza|Hacer crecer flores|Curar con comida|Hablar con animales
¿Cómo se llama la princesa que se casa con Shrek?|Fiona|Aurora|Mérida|Jazmín
¿Quién es el hermano adoptivo de Thor?|Loki|Odín|Heimdall|Balder
¿De qué metal es el escudo del Capitán América en el cine de Marvel?|Vibranium|Adamantium|Titanio|Kryptonita
¿Qué actor interpretó a Iron Man en las películas de Marvel?|Robert Downey Jr.|Chris Evans|Mark Ruffalo|Chris Hemsworth
¿Cuántas Gemas del Infinito hay en las películas de Marvel?|Seis|Cuatro|Siete|Diez
¿Qué actor interpreta a Deadpool en el cine?|Ryan Reynolds|Ryan Gosling|Hugh Jackman|Chris Pratt
¿Cuál es la identidad secreta de Superman?|Clark Kent|Bruce Wayne|Barry Allen|Peter Parker
¿Cómo se llama el mayordomo de Batman?|Alfred|Jarvis|Gordon|Lucius
¿Qué actor protagonizó la película "Joker" de 2019?|Joaquin Phoenix|Jared Leto|Heath Ledger|Jack Nicholson
¿Cuál es el nombre real de Black Widow en el cine de Marvel?|Natasha Romanoff|Wanda Maximoff|Carol Danvers|Pepper Potts
¿Cómo se llama el mundo de los Na'vi en la película "Avatar"?|Pandora|Tatooine|Asgard|Arrakis
¿A qué casa de Hogwarts pertenece Harry Potter?|Gryffindor|Slytherin|Ravenclaw|Hufflepuff
¿Cómo se llama la protagonista de "Los juegos del hambre"?|Katniss Everdeen|Tris Prior|Bella Swan|Hermione Granger
¿Qué criatura es Edward Cullen en "Crepúsculo"?|Un vampiro|Un hombre lobo|Un brujo|Un fantasma
¿Cómo se llama la criatura verde que explota en Minecraft?|Creeper|Enderman|Aldeano|Slime
¿Qué empresa creó el videojuego Fortnite?|Epic Games|Riot Games|Ubisoft|Rockstar Games
¿Qué empresa creó el videojuego League of Legends?|Riot Games|Blizzard|Valve|Epic Games
¿Quién protagoniza "GTA: San Andreas"?|Carl Johnson, "CJ"|Niko Bellic|Tommy Vercetti|Trevor Philips
¿Cómo se llama la moneda virtual de Fortnite?|Pavos|Robux|Diamantes|Rupias
¿Quiénes son los enemigos de los pájaros en Angry Birds?|Los cerdos verdes|Los gatos negros|Los zorros rojos|Los monos azules
¿Qué debe esquivar el pajarito en el juego Flappy Bird?|Tuberías|Nubes|Aviones|Árboles
¿Quién protagoniza la saga de videojuegos "God of War"?|Kratos|Dante|Geralt|Ezio
¿Cómo se llama la joven que acompaña a Joel en "The Last of Us"?|Ellie|Zoe|Clementine|Aloy
¿En qué Pokémon evoluciona Pikachu?|Raichu|Pichu|Jolteon|Electabuzz
¿Quién canta "Despacito" junto a Daddy Yankee?|Luis Fonsi|Ricky Martin|Chayanne|Nicky Jam
¿Quién canta "Bad Guy"?|Billie Eilish|Ariana Grande|Dua Lipa|Olivia Rodrigo
¿Quién canta "Shape of You"?|Ed Sheeran|Shawn Mendes|Justin Bieber|Sam Smith
¿Quién canta "Blinding Lights"?|The Weeknd|Bruno Mars|Drake|Post Malone
¿Quién canta "Rolling in the Deep"?|Adele|Rihanna|Beyoncé|Lady Gaga
¿Quién canta "Levitating" y "New Rules"?|Dua Lipa|Rita Ora|Selena Gomez|Katy Perry
¿De qué grupo hizo parte Harry Styles?|One Direction|Big Time Rush|Jonas Brothers|The Wanted
¿Cuántas integrantes tiene el grupo BLACKPINK?|Cuatro|Tres|Cinco|Siete
¿Qué artista surcoreano canta "Gangnam Style"?|PSY|Rain|Jungkook|G-Dragon
¿Con qué rapera canta Karol G la canción "Tusa"?|Nicki Minaj|Cardi B|Doja Cat|Megan Thee Stallion
¿Qué cantante española lanzó el álbum "Motomami"?|Rosalía|Aitana|Bad Gyal|Lola Índigo
¿De qué ciudad es la banda Morat?|Bogotá|Medellín|Cali|Bucaramanga
¿Quién canta "Mi gente" junto a Willy William?|J Balvin|Maluma|Ozuna|Sebastián Yatra
¿Qué banda canta "Believer" y "Radioactive"?|Imagine Dragons|Coldplay|Maroon 5|OneRepublic
¿Qué significa tener "FOMO"?|Miedo a perderse de algo|Ganas de comer dulce|Sueño a toda hora|Pereza de contestar mensajes
¿Qué es hacer un "spoiler"?|Contar lo que pasa en una trama|Recomendar una serie|Ver una serie en un día|Saltarse los créditos
¿Qué es un "crush"?|Alguien que a uno le gusta|Un amigo de la infancia|Un compañero de trabajo|Un rival en los videojuegos
¿Qué es un "NPC" en un videojuego?|Un personaje no jugable|Un nivel secreto|Un arma especial|Un jugador experto
¿Qué es un "pódcast"?|Un programa de audio en línea|Un filtro para fotos|Un correo con publicidad|Un juego de celular
¿Qué se hace en un video de "unboxing"?|Abrir un producto nuevo|Bailar en grupo|Ordenar la casa|Preparar una receta
¿Qué nombre tomó Twitter en 2023?|X|Threads|Meta|Bluesky
¿Quién es el fundador más famoso de Facebook?|Mark Zuckerberg|Bill Gates|Steve Jobs|Jeff Bezos
¿Qué figura aparece en el logo de Snapchat?|Un fantasma|Un pájaro|Una cámara|Un rayo
¿Qué empresa compró YouTube en 2006?|Google|Microsoft|Yahoo|Facebook
¿De qué raza era el perro del meme "Doge"?|Shiba inu|Akita|Pomerania|Husky siberiano
¿Qué significa "GG" al terminar una partida en línea?|Buen juego|Gran golpe|Gané gratis|Grupo ganador
¿Qué quiere decir que algo da "cringe"?|Que da pena ajena|Que da mucha hambre|Que da sueño|Que da mucha risa
¿Qué fruta le encanta a Ryuk en "Death Note"?|La manzana|La cereza|La sandía|La uva
¿En qué anime la humanidad vive tras murallas para protegerse de gigantes?|Attack on Titan|Demon Slayer|Bleach|Tokyo Ghoul
¿Cómo se llama la hermana de Tanjiro en "Demon Slayer"?|Nezuko|Shinobu|Mitsuri|Kanao
¿Qué animal de nueve colas está sellado dentro de Naruto?|Un zorro|Un lobo|Un gato|Un mapache
¿Quién dirigió la película "El viaje de Chihiro"?|Hayao Miyazaki|Akira Toriyama|Makoto Shinkai|Satoshi Kon
¿Qué deporte practican en el anime "Haikyuu!!"?|Voleibol|Baloncesto|Fútbol|Natación
¿Cómo se llama el héroe calvo de "One Punch Man"?|Saitama|Genos|Krilin|Garou
¿Qué selección ganó el Mundial de fútbol de 2010?|España|Países Bajos|Alemania|Brasil
¿Qué selección le ganó 7 a 1 a Brasil en el Mundial de 2014?|Alemania|Argentina|Países Bajos|Francia
¿Contra qué selección hizo James Rodríguez el gol premiado con el Puskás?|Uruguay|Grecia|Japón|Brasil
¿Cómo se llamaba el balón del Mundial de Sudáfrica 2010?|Jabulani|Brazuca|Telstar 18|Al Rihla
¿Qué corneta ruidosa se hizo famosa en el Mundial de Sudáfrica 2010?|La vuvuzela|La maraca|La matraca|El cencerro
¿En qué deporte ganó Óscar Figueroa el oro olímpico en Río 2016?|Levantamiento de pesas|Boxeo|Lucha|Judo
¿De qué país es el velocista Usain Bolt?|Jamaica|Bahamas|Trinidad y Tobago|Estados Unidos
¿En qué deporte es una leyenda la estadounidense Simone Biles?|Gimnasia artística|Natación|Atletismo|Patinaje artístico
¿En qué prueba ganó plata Anthony Zambrano en los Olímpicos de Tokio?|400 metros planos|Salto largo|Maratón|100 metros planos
¿Qué cantante colombiana interpretó "Waka Waka" en el Mundial de 2010?|Shakira|Karol G|Fanny Lu|Adriana Lucía
¿Qué colombiano fue el goleador del Mundial de Brasil 2014?|James Rodríguez|Radamel Falcao|Juan Guillermo Cuadrado|Jackson Martínez
¿Cómo le dicen al futbolista Radamel Falcao García?|El Tigre|El Toro|El Pibe|El Tino
¿En qué ciudad nació el cantante Juanes?|Medellín|Bogotá|Cali|Manizales
¿Qué equipo colombiano ganó la Copa Libertadores en 2016?|Atlético Nacional|Millonarios|Junior|Deportivo Cali
¿Qué película animada de Disney está inspirada en Colombia?|Encanto|Coco|Moana|Frozen
En la película "Encanto", ¿cómo se llama la familia protagonista?|Madrigal|Buendía|Mendoza|Rivera
¿En qué país nació el futbolista Lionel Messi?|Argentina|España|Uruguay|Brasil
¿Cómo se llama el juguete vaquero de la película "Toy Story"?|Woody|Buzz|Andy|Rex
¿Qué animal es Simba en "El rey león"?|Un león|Un tigre|Un leopardo|Un jabalí
¿En qué continente se jugó el Mundial de fútbol de 2010?|África|Europa|Asia|América
¿Cómo se llama el muñeco de nieve de la película "Frozen"?|Olaf|Sven|Kristoff|Hans
¿Cómo se llama la cantante paisa conocida como "La Bichota"?|Karol G|Greeicy|Farina|Goyo
¿De qué ciudad es el cantante Maluma?|Medellín|Barranquilla|Cali|Bogotá
¿De qué ciudad es el reguetonero J Balvin?|Medellín|Cartagena|Pasto|Ibagué
¿Cómo se llama el álbum de Karol G cuyo nombre habla de un mañana bonito?|Mañana será bonito|Ayer fue peor|Un día normal|Sin fronteras
¿De qué país es Bad Bunny?|Puerto Rico|República Dominicana|Panamá|Colombia
¿Qué cantante colombiano es famoso por "Hawái"?|Maluma|Feid|Camilo|Sebastián Yatra
¿A qué cantante de Medellín le dicen "Ferxxo"?|Feid|Ryan Castro|Blessd|Manuel Turizo
¿Cuál es el apellido del cantante vallenato Silvestre?|Dangond|Vives|Celedón|Zuleta
¿Qué grupo colombiano canta "Soy yo" y "Fuego"?|Bomba Estéreo|ChocQuibTown|Monsieur Periné|Morat
¿Quién canta la canción "Dakiti" junto a Jhay Cortez?|Bad Bunny|Ozuna|Anuel AA|Myke Towers
¿Qué cantante estadounidense hizo la gira "The Eras Tour"?|Taylor Swift|Billie Eilish|Ariana Grande|Dua Lipa
¿De qué país es el grupo BTS?|Corea del Sur|Japón|China|Tailandia
¿Qué red social se hizo famosa por videos cortos y bailes virales?|TikTok|LinkedIn|Wikipedia|Gmail
¿Qué aplicación de ícono verde se usa para mensajes y notas de voz?|WhatsApp|Netflix|Uber|Google Maps
¿Qué plataforma es famosa por series como "Stranger Things"?|Netflix|Disney Channel|Caracol Play|Twitch
¿En qué juego se construye el mundo con bloques?|Minecraft|Fortnite|FIFA|Candy Crush
¿Qué juego popular tiene un autobús volador y una tormenta que se cierra?|Fortnite|Minecraft|Roblox|Among Us
¿En qué juego hay que descubrir al impostor de la nave?|Among Us|Free Fire|Clash Royale|Pokémon GO
¿Qué juego de celular invita a caminar para atrapar criaturas?|Pokémon GO|Candy Crush|Angry Birds|Clash of Clans
¿Qué juego consiste en juntar tres dulces iguales?|Candy Crush|Fruit Ninja|Angry Birds|Tetris
¿En qué serie coreana hay juegos infantiles mortales?|El juego del calamar|La casa de papel|Dark|Élite
¿En qué serie española los ladrones usan máscaras de Dalí?|La casa de papel|El juego del calamar|Narcos|Élite
¿Qué serie de Netflix tiene a una chica gótica de la familia Addams?|Merlina|Stranger Things|Riverdale|Sex Education
¿Quién es el superhéroe que lanza telarañas?|Spider-Man|Batman|Superman|Flash
¿Cuál es la ciudad de Batman?|Gotham|Metrópolis|Wakanda|Springfield
¿Cuál es el país ficticio de Pantera Negra?|Wakanda|Zamunda|Genovia|Narnia
¿Quién es el superhéroe del martillo?|Thor|Hulk|Iron Man|Aquaman
¿Cómo se llama el nombre civil de Iron Man?|Tony Stark|Bruce Wayne|Peter Parker|Clark Kent
¿De qué color se pone Hulk?|Verde|Rojo|Azul|Amarillo
¿Cómo se llama la protagonista de "Frozen" que tiene poderes de hielo?|Elsa|Anna|Rapunzel|Mérida
¿En qué película de Disney la joven navega con el semidiós Maui?|Moana|Encanto|Raya|La Sirenita
En "Encanto", ¿cómo se llama la protagonista sin don aparente?|Mirabel|Isabela|Luisa|Dolores
En "Encanto", ¿de quién no se habla?|Bruno|Camilo|Antonio|Agustín
En "Coco", ¿qué instrumento quiere tocar Miguel?|Guitarra|Batería|Piano|Trompeta
¿En qué película las emociones viven dentro de una niña llamada Riley?|Intensamente|Soul|Luca|Up
¿En qué película una casa vuela con globos?|Up|Encanto|Cars|Ratatouille
¿Qué animal cocina en "Ratatouille"?|Una rata|Un ratón de campo con alas|Un mapache|Un gato
¿Cómo se llama el carro rojo protagonista de "Cars"?|Rayo McQueen|Mate|Doc Hudson|Sally
¿Qué personaje es un ogro verde que vive en un pantano?|Shrek|Grinch|Sulley|Burro
¿Cómo se llaman las criaturas amarillas de "Mi villano favorito"?|Minions|Trolls|Pitufos|Gremlins
¿De qué color son los Pitufos?|Azules|Verdes|Rojos|Amarillos
¿Dónde vive Bob Esponja?|En una piña bajo el mar|En una cueva|En un árbol|En un iglú
¿Cómo se llama el mejor amigo de Bob Esponja?|Patricio|Calamardo|Don Cangrejo|Plankton
¿Qué cerdita rosada protagoniza una serie infantil donde salta en charcos?|Peppa|Piggy de los Muppets|Olivia|Babe
¿En qué anime un joven ninja quiere ser Hokage?|Naruto|One Piece|Bleach|Dragon Ball
¿Cómo se llama el pirata de sombrero de paja en "One Piece"?|Luffy|Zoro|Naruto|Ichigo
¿Qué futbolista portugués celebra gritando "¡Siuu!"?|Cristiano Ronaldo|Lionel Messi|Neymar|Kylian Mbappé
¿Qué selección ganó el Mundial de Catar 2022?|Argentina|Francia|Brasil|Croacia
¿En qué país se jugó el Mundial femenino Sub-17 donde Colombia fue subcampeona en 2022?|India|Catar|Japón|Brasil
¿Qué joven futbolista colombiana hizo un golazo a Alemania en el Mundial 2023?|Linda Caicedo|Yoreli Rincón|Daniela Montoya|Natalia Gaitán
¿Qué futbolista guajiro fichó por el Liverpool en 2022?|Luis Díaz|Juan Cuadrado|Davinson Sánchez|Yerry Mina
¿Qué defensa colombiano metió goles de cabeza y bailaba en el Mundial 2018?|Yerry Mina|Cristián Zapata|Santiago Arias|Frank Fabra
¿En qué deporte compite la antioqueña Camila Osorio?|Tenis|Golf|Ciclismo|Voleibol
¿Qué significa "stalkear"?|Mirar a escondidas el perfil de alguien|Borrar una cuenta|Enviar plata|Apagar el celular
¿Qué es un "meme"?|Una imagen o video gracioso que se comparte|Una contraseña|Un tipo de teléfono|Una moneda virtual
¿Qué es una "selfie"?|Una foto que uno se toma a sí mismo|Un video en cámara lenta|Un mensaje borrado|Una llamada grupal
¿Qué significa "dejar en visto"?|Leer y no responder|Guardar una foto|Bloquear|Reenviar
¿Qué es un "influencer"?|Alguien que influye en su audiencia en redes|Un reparador de internet|Un tipo de antivirus|Un cajero
¿Qué es el "wifi"?|Conexión inalámbrica a internet|Un cargador|Una batería|Un parlante
¿Qué significa "estar en modo avión"?|Con las conexiones inalámbricas apagadas|Viajando siempre|Con la cámara prendida|Con la pantalla rota
¿Qué empresa hace el iPhone?|Apple|Samsung|Motorola|Huawei
¿Qué sistema operativo tiene como logo un robot verde?|Android|Windows|iOS|Linux
¿Qué plataforma de música de origen sueco es muy popular?|Spotify|Netflix|Zoom|Waze
¿Qué aplicación se usa para ver rutas y trancones con reportes de usuarios?|Waze|Canva|Duolingo|Tinder
¿Qué aplicación usa un búho verde para enseñar idiomas?|Duolingo|Kahoot|Zoom|Pinterest
¿Cuál es la red social de fotos con "historias" e icono de cámara?|Instagram|Telegram|Reddit|Discord
¿Qué herramienta de videollamada se hizo muy popular en la pandemia?|Zoom|Paint|Excel|Shazam
¿Qué significa la sigla "GPS" en la práctica?|Sistema de ubicación por satélite|Cargador rápido|Red social|Tipo de cámara
¿Qué es un "emoji"?|Una figurita para expresar algo en mensajes|Un virus|Una contraseña|Un teclado físico
¿Qué es un "hashtag"?|Una etiqueta que empieza con #|Un correo|Un archivo dañado|Una llamada
¿Qué es un "streamer"?|Alguien que transmite en vivo por internet|Un reparador de redes|Un vendedor ambulante|Un programa antivirus
¿Qué plataforma morada es famosa por transmisiones de videojuegos?|Twitch|Netflix|Waze|Deezer
¿Qué significa hacer "ghosting"?|Desaparecer sin dar explicaciones|Disfrazarse de fantasma|Grabar de noche|Cambiar la contraseña
¿Qué es el "Bluetooth"?|Conexión inalámbrica de corto alcance|Un diente pintado|Una red social|Un tipo de pantalla
¿Qué se escanea para pagar o ver un menú con la cámara?|Un código QR|Una huella de gato|Un billete viejo|Un sello de correo
¿Cómo se llama la billetera digital de Bancolombia para enviar plata desde el celular?|Nequi|Waze|Tinder|Canva
¿Qué aplicación de domicilios nació en Colombia y usa un bigote como logo?|Rappi|Uber Eats|Glovo|DiDi
¿Cómo se llama la herramienta de inteligencia artificial de OpenAI para conversar?|ChatGPT|Siri|Alexa|Cortana
¿Cómo se llama la asistente de voz de Amazon?|Alexa|Siri|Cortana|Bixby
¿Cómo se llama la asistente de voz del iPhone?|Siri|Alexa|Cortana|Waze
¿Qué consola de Nintendo se puede usar en la mano o conectada al televisor?|Switch|PlayStation 2|Xbox 360|Atari
¿Qué empresa fabrica la PlayStation?|Sony|Nintendo|Microsoft|Sega
¿Qué empresa fabrica la consola Xbox?|Microsoft|Sony|Nintendo|Apple
¿Cómo se le llama al traje que cambia la apariencia de un personaje en un videojuego?|Skin|Spam|Sticker|Lag
¿Qué significa que un juego tenga "lag"?|Que se demora o se traba|Que es gratis|Que tiene música|Que se ganó
¿En qué película de Marvel chasquea Thanos los dedos por primera vez?|Avengers: Infinity War|Iron Man|Ant-Man|Black Widow
¿Cómo se llama el árbol que solo dice su nombre en "Guardianes de la galaxia"?|Groot|Rocket|Drax|Loki
¿En qué película animada el protagonista Miles Morales es héroe?|Spider-Man: un nuevo universo|Big Hero 6|Los Increíbles|Megamente
¿Qué película de 2023 tiene a una muñeca rubia que sale al mundo real?|Barbie|Annabelle|Coraline|Enredados
¿Qué película de 2023 trata de un plomero y su hermano en un reino de hongos?|Super Mario Bros. La película|Sonic 2|Ralph el demoledor|Pixeles
¿En "Intensamente", qué emoción es de color azul?|Tristeza|Alegría|Furia|Desagrado
¿Qué robot basurero se enamora de EVA?|WALL-E|R2-D2|Baymax|Bender
¿Cómo se llama el robot inflable médico de "Grandes héroes"?|Baymax|WALL-E|Olaf|Sulley
¿Cómo se llama el pececito payaso que buscan en una película de Pixar?|Nemo|Flounder|Sebastián|Klaus
¿Qué pez azul olvidadizo acompaña a Marlin?|Dory|Nemo|Ariel|Ursula
¿Cómo se llama el dragón amigo de Hipo en "Cómo entrenar a tu dragón"?|Chimuelo|Mushu|Smaug|Falkor
¿Cómo se llama el dragón pequeño de "Mulán"?|Mushu|Chimuelo|Spyro|Drogon
¿Por qué se distingue la salsa caleña?|Por los pasos muy rápidos de pies|Por bailarse sentado|Por bailarse en cámara lenta|Por no tener música
¿Cuál de estos artistas es conocido por el género urbano?|Ryan Castro|Jorge Celedón|Totó la Momposina|Petrona Martínez
¿Qué cantante colombiano de rizos es conocido por "Traicionera" y "Robarte un beso" con Carlos Vives?|Sebastián Yatra|Maluma|Feid|J Balvin
¿Con quién grabó Shakira la sesión número 53 del productor argentino?|Bizarrap|Tainy|Sky Rompiendo|Ovy on the Drums
¿En qué deporte es famosa la colombiana Fabriana Arias?|Patinaje de velocidad|Esgrima|Judo|Natación
¿Qué colombiana es figura mundial del salto triple con oro olímpico?|Caterine Ibargüen|Mariana Pajón|Camila Osorio|Linda Caicedo
¿Quién es el portero argentino famoso por sus bailes en los penales del Mundial 2022?|Emiliano Martínez|Franco Armani|David Ospina|Manuel Neuer
¿Qué delantero francés es conocido como la estrella veloz que brilló en los Mundiales 2018 y 2022?|Kylian Mbappé|Karim Benzema|Zinedine Zidane|Thierry Henry
¿Qué estrella brasileña usó el número 10 en el Mundial 2014?|Neymar|Ronaldinho|Kaká|Romário`;
const trivia_todos = `¿Cuál es el punto más al norte de Suramérica, en La Guajira?|Punta Gallinas|Punta Arenas|Punta Cana|Punta del Este
¿En qué departamento colombiano queda Providencia, la del mar de siete colores?|San Andrés|Magdalena|Atlántico|Sucre
¿En qué ciudad queda la Quinta de San Pedro Alejandrino, donde murió Bolívar?|Santa Marta|Cartagena|Honda|Barranquilla
¿En qué país nació Simón Bolívar?|Venezuela|Colombia|Ecuador|España
¿En qué municipio nació Gabriel García Márquez?|Aracataca|Ciénaga|Fundación|El Banco
¿Cómo se llama el pueblo imaginario de "Cien años de soledad"?|Macondo|Comala|La Mancha|Santa María
¿En qué departamento queda el Cañón del Chicamocha?|Santander|Huila|Caldas|Cauca
¿En qué departamento queda el Nevado del Cocuy?|Boyacá|Nariño|Tolima|Quindío
¿En qué ciudad desemboca el río Magdalena en el mar, por Bocas de Ceniza?|Barranquilla|Santa Marta|Riohacha|Turbo
¿En cuál río desemboca el río Cauca?|Magdalena|Amazonas|Orinoco|Atrato
¿Con qué país limita Colombia por el Tapón del Darién?|Panamá|Ecuador|Perú|Brasil
¿Con qué país limita Colombia por el puente de Rumichaca?|Ecuador|Venezuela|Brasil|Perú
¿En qué departamento queda el pueblo de Jardín?|Antioquia|Caldas|Huila|Tolima
¿En qué departamento queda Ráquira, el pueblo de la cerámica?|Boyacá|Nariño|Caldas|Sucre
¿En qué departamento queda San Basilio de Palenque?|Bolívar|Chocó|La Guajira|Cauca
¿En qué departamento queda la isla Gorgona?|Cauca|Chocó|Bolívar|Magdalena
¿De qué piedra preciosa verde es famosa Colombia, sobre todo Muzo?|Esmeralda|Rubí|Zafiro|Topacio
¿En qué municipio de Nariño es famoso el trabajo artesanal en barniz?|Pasto|Tumaco|Ipiales|Túquerres
¿En qué lago suramericano, compartido por Perú y Bolivia, hay islas de totora?|Titicaca|Maracaibo|Nahuel Huapi|Llanquihue
¿Cuál es la capital de Costa Rica?|San José|Managua|San Salvador|Tegucigalpa
¿Cuál es la capital de República Dominicana?|Santo Domingo|San Juan|Kingston|Puerto Príncipe
¿Cuál es la capital de Suecia?|Estocolmo|Oslo|Helsinki|Copenhague
¿Cuál es la capital de Marruecos?|Rabat|Casablanca|Marrakech|Fez
¿Cuál es la capital de Corea del Sur?|Seúl|Busan|Pionyang|Bangkok
¿Cuál es la capital de Turquía?|Ankara|Estambul|Esmirna|Antalya
¿Cuál es el país más pequeño del mundo?|Ciudad del Vaticano|Mónaco|San Marino|Liechtenstein
¿En qué ciudad se puede pasear en góndola por sus canales?|Venecia|Florencia|Milán|Nápoles
¿En qué país está la ciudad antigua de Petra, tallada en roca?|Jordania|Turquía|Marruecos|Israel
¿En qué ciudad queda la basílica de la Sagrada Familia, de Gaudí?|Barcelona|Madrid|Sevilla|Valencia
¿En qué océano está la isla de Madagascar?|Índico|Atlántico|Pacífico|Ártico
¿Qué mar baña las costas de Egipto, Grecia e Italia?|Mediterráneo|Caribe|Báltico|Negro
¿Qué país tiene una hoja de arce en su bandera?|Canadá|Suiza|Noruega|Irlanda
¿Qué país tiene en su bandera un círculo rojo sobre fondo blanco?|Japón|China|Vietnam|Turquía
¿A qué país pertenecen las islas Galápagos?|Ecuador|Perú|Chile|Colombia
¿A qué país pertenece la Isla de Pascua, la de los moáis?|Chile|Perú|México|Australia
¿Entre qué dos países están las cataratas del Iguazú?|Argentina y Brasil|Perú y Bolivia|Chile y Argentina|Brasil y Venezuela
¿En qué país está el Salto Ángel, la caída de agua más alta del mundo?|Venezuela|Brasil|Canadá|Islandia
¿En qué país está el salar de Uyuni?|Bolivia|Chile|Perú|Argentina
¿Qué línea imaginaria divide la Tierra en hemisferio norte y sur?|El ecuador|El meridiano|El trópico|El círculo polar
¿Cuál es la moneda oficial de Japón?|Yen|Yuan|Won|Rupia
¿Cuál es la moneda oficial del Reino Unido?|Libra esterlina|Euro|Franco|Corona
¿Con qué grano se hace el hummus?|Garbanzo|Lenteja|Arveja|Maíz
¿De qué país es originaria la paella?|España|Italia|Portugal|Francia
¿De qué está hecho principalmente el tofu?|Soya|Arroz|Trigo|Leche de vaca
¿Qué especia se saca de los estigmas de una flor morada?|Azafrán|Cúrcuma|Comino|Canela
¿De qué parte del árbol sale la canela?|De la corteza|De la raíz|De la hoja|De la flor
¿Con qué fruta se hacen las tradicionales pasas?|Uva|Fresa|Cereza|Mora
¿Qué ingrediente hace que la masa del pan crezca?|Levadura|Sal|Azúcar|Aceite
¿De qué fruta se saca el aceite más usado en la dieta mediterránea?|Aceituna|Coco|Aguacate|Almendra
¿Qué ingrediente principal lleva la natilla para que espese?|Fécula de maíz|Harina de trigo|Harina de yuca|Gelatina
¿Qué queso se usa en Colombia para hacer buñuelos?|Queso costeño|Queso azul|Queso parmesano|Queso crema
¿Con qué se hace el tradicional masato colombiano?|Arroz|Papa|Plátano|Garbanzo
¿De qué tubérculo se hacen las carimañolas?|Yuca|Papa|Ñame|Arracacha
¿Qué le ponen por dentro a la arepa frita típica de la Costa Caribe?|Huevo|Chorizo|Bocadillo|Atún
¿De qué ciudad es típico el champús, bebida con lulo y maíz?|Cali|Tunja|Riohacha|Leticia
¿Qué verdura hace llorar al picarla?|La cebolla|El pepino|La lechuga|El apio
¿Cuál es el animal terrestre más pesado?|El elefante africano|El rinoceronte|El hipopótamo|El búfalo
¿Qué ave no vuela y vive en el hielo de la Antártida?|El pingüino|El flamenco|La gaviota|El pelícano
¿Qué ave rosada suele pararse en una sola pata?|El flamenco|El cisne|La garza|El pavo real
¿Cómo se llama la cría de la cabra?|Cabrito|Cordero|Ternero|Lechón
¿Cómo se llama la cría del cerdo?|Lechón|Ternero|Cabrito|Cachorro
¿Cómo se llama el macho de la oveja?|Carnero|Chivo|Toro|Potro
¿Qué sonido hace el caballo?|Relincho|Mugido|Balido|Rebuzno
¿Qué animal hace el sonido llamado rebuzno?|El burro|La vaca|El cerdo|La cabra
¿Qué mamífero pone huevos y tiene pico parecido al de un pato?|El ornitorrinco|El castor|La nutria|El erizo
¿Qué animal tiene la piel con rayas blancas y negras y vive en África?|La cebra|El tigre|El tapir|El leopardo
¿Qué insecto brilla de noche con su propia luz?|La luciérnaga|La libélula|El grillo|El saltamontes
¿Cómo se llama un animal que come carne y plantas?|Omnívoro|Carnívoro|Herbívoro|Insectívoro
¿Qué comen principalmente los koalas?|Hojas de eucalipto|Bambú|Pescado|Insectos
¿Cuántos brazos tiene un pulpo?|8|6|10|12
¿Qué mono pequeño de penacho blanco es exclusivo del norte de Colombia?|El tití cabeciblanco|El mono aullador|El mono araña|El tití pigmeo
¿Qué animal lento cuelga de los árboles y casi nunca baja?|El perezoso|El armadillo|El zorro|El venado
¿Qué animal de caparazón se enrolla para protegerse?|El armadillo|La tortuga|El escarabajo|El cangrejo
¿Cuántos huesos tiene aproximadamente el cuerpo de un adulto?|206|106|306|406
¿Cómo se llaman las células rojas de la sangre?|Glóbulos rojos|Plaquetas|Neuronas|Anticuerpos
¿Qué parte del ojo le da su color?|El iris|La pupila|La retina|La córnea
¿Dónde queda el hueso más pequeño del cuerpo humano?|En el oído|En la nariz|En el pie|En la mano
¿Qué órgano controla los movimientos y los pensamientos?|El cerebro|El hígado|El estómago|El páncreas
¿Cómo se llaman los primeros dientes, los que se mudan en la niñez?|Dientes de leche|Muelas cordales|Colmillos|Dientes postizos
¿Qué hueso protege al cerebro?|El cráneo|El esternón|La clavícula|La pelvis
¿Cómo se llama la articulación que une el muslo y la pierna?|La rodilla|El codo|El tobillo|La cadera
¿Qué sustancia le da color a la piel?|La melanina|La insulina|La queratina|La adrenalina
¿Qué tipo de sangre es donante universal de glóbulos rojos?|O negativo|AB positivo|A positivo|B positivo
¿Qué órgano produce la insulina?|El páncreas|El riñón|El bazo|El pulmón
¿Qué gas es el más abundante en el aire?|Nitrógeno|Oxígeno|Helio|Hidrógeno
¿Qué gas se usa para que los globos suban solos?|Helio|Oxígeno|Nitrógeno|Dióxido de carbono
¿Qué metal atraen con fuerza los imanes?|Hierro|Aluminio|Cobre|Plata
¿Qué viaja más rápido?|La luz|El sonido|Un avión|Un cohete
¿Qué se ve primero en una tormenta lejana?|El relámpago|El trueno|El arco iris|El eco
¿Qué aparato registra los temblores?|Sismógrafo|Barómetro|Altímetro|Cronómetro
¿Qué instrumento se usa para ver las estrellas lejanas?|Telescopio|Microscopio|Periscopio|Estetoscopio
¿Qué instrumento usa el médico para escuchar el corazón?|Estetoscopio|Termómetro|Bisturí|Otoscopio
¿Cómo se llama el paso de sólido a líquido?|Fusión|Condensación|Solidificación|Evaporación
¿Cómo se llama el cambio de vapor a agua líquida?|Condensación|Fusión|Sublimación|Congelación
¿Qué fenómeno sucede cuando la Luna tapa al Sol?|Eclipse solar|Eclipse lunar|Aurora boreal|Solsticio
¿Cómo se llama la galaxia donde está la Tierra?|Vía Láctea|Andrómeda|Sombrero|Triángulo
¿Qué fuerza hace que las cosas caigan al piso?|La gravedad|El magnetismo|La fricción|La electricidad
¿Cuántos kilos tiene una tonelada métrica?|1.000|100|500|10.000
¿Cuántos segundos tiene una hora?|3.600|360|1.200|6.000
¿Cuántos mililitros tiene un litro?|1.000|100|500|750
¿Cuántas horas hay en una semana?|168|144|150|180
¿Cómo se llama el triángulo que tiene sus tres lados iguales?|Equilátero|Isósceles|Escaleno|Rectángulo
¿Qué número romano es la C?|100|50|500|1.000
¿Quién inventó el teléfono, según la patente de 1876?|Alexander Graham Bell|Samuel Morse|Nikola Tesla|Isaac Newton
¿Qué inventó Alfred Nobel, el creador de los premios?|La dinamita|El pararrayos|El telégrafo|La radio
¿Qué sistema de escritura en puntos usan las personas ciegas?|Braille|Morse|Taquigrafía|Jeroglífico
¿De qué país antiguo vienen la pólvora y el papel?|China|Grecia|Egipto|Roma
¿Cuál de estos barcos vino en el primer viaje de Colón?|La Pinta|La Victoria|El Mayflower|El Beagle
¿Qué ciudad quedó sepultada por el volcán Vesubio en el año 79?|Pompeya|Atenas|Cartago|Troya
¿Qué civilización construyó Chichén Itzá?|Los mayas|Los incas|Los vikingos|Los muiscas
¿Cuál era la capital del imperio azteca?|Tenochtitlán|Cuzco|Tikal|Teotihuacán
¿Qué emperador francés fue derrotado en Waterloo?|Napoleón|Julio César|Carlomagno|Luis XIV
¿Qué líder sudafricano pasó 27 años preso y luego fue presidente?|Nelson Mandela|Mahatma Gandhi|Martin Luther King|Desmond Tutu
¿Qué monumento le regaló Francia a Estados Unidos en el siglo XIX?|La Estatua de la Libertad|El Capitolio|El Monte Rushmore|El Puente de Brooklyn
¿Qué día se conmemora la Batalla de Boyacá?|7 de agosto|20 de julio|11 de noviembre|12 de octubre
¿Quién fue la heroína de Guaduas en la Independencia?|Policarpa Salavarrieta|Manuela Beltrán|Antonia Santos|Manuela Sáenz
¿Quién fue la comunera que rompió el edicto de impuestos en 1781?|Manuela Beltrán|Policarpa Salavarrieta|Antonia Santos|Mercedes Ábrego
¿Cuántos minutos dura el tiempo reglamentario de un partido de fútbol?|90|80|100|120
¿Desde qué distancia se cobra un penalti en el fútbol?|11 metros|9 metros|15 metros|7 metros
¿Cuántos puntos vale un tiro libre encestado en baloncesto?|1|2|3|4
¿En qué deporte se usa el término "nocaut"?|Boxeo|Natación|Ciclismo|Golf
¿Qué distancia aproximada tiene una maratón?|42 kilómetros|21 kilómetros|30 kilómetros|50 kilómetros
¿De qué color es la camiseta del líder del Tour de Francia?|Amarilla|Rosada|Roja|Verde
¿En qué país nació el judo?|Japón|China|Corea|Tailandia
¿Qué pieza del ajedrez se mueve en forma de L?|El caballo|El alfil|La torre|La reina
¿Cuántos hoyos tiene un campo de golf completo?|18|12|15|20
¿Qué estilo de natación se nada boca arriba?|Espalda|Mariposa|Pecho|Libre
¿Cuántas teclas tiene un piano estándar?|88|66|76|100
¿Cuántas cuerdas tiene un violín?|4|5|6|8
¿Cuál de estos es un instrumento de viento?|La flauta|El violín|El tambor|El arpa
¿De qué país es originario el tango, junto con Uruguay?|Argentina|Chile|Cuba|Brasil
¿Qué compositor quedó sordo y aun así escribió la Novena Sinfonía?|Beethoven|Mozart|Bach|Vivaldi
¿Quién compuso "Las cuatro estaciones"?|Antonio Vivaldi|Mozart|Chopin|Beethoven
¿Quién pintó "La noche estrellada"?|Vincent van Gogh|Pablo Picasso|Claude Monet|Salvador Dalí
¿Quién pintó el "Guernica"?|Pablo Picasso|Salvador Dalí|Francisco de Goya|Joan Miró
¿Quién escribió "Romeo y Julieta"?|William Shakespeare|Charles Dickens|Victor Hugo|Oscar Wilde
¿Quién escribió "El principito"?|Antoine de Saint-Exupéry|Julio Verne|Victor Hugo|Hans Christian Andersen
¿A qué muñeco de madera le crece la nariz cuando miente?|Pinocho|Pulgarcito|Peter Pan|Aladino
¿Qué perdió Cenicienta al salir corriendo del baile?|Una zapatilla|Un collar|Una corona|Un guante
¿Cuántos enanitos acompañan a Blancanieves?|7|5|6|8
¿Qué premio de cine es una estatuilla dorada de un hombre?|El Óscar|El Grammy|El Emmy|El Tony
¿Cuántas letras tiene el abecedario español?|27|25|28|30
¿Cómo se llama una palabra que significa lo contrario de otra?|Antónimo|Sinónimo|Homófono|Diminutivo
¿Cómo se llama una palabra que se lee igual al derecho y al revés?|Palíndromo|Trabalenguas|Acrónimo|Sinónimo
¿En qué país se compuso el villancico "Noche de paz"?|Austria|Francia|Italia|Inglaterra
¿De qué país es originaria la flor de Navidad o poinsettia?|México|España|Holanda|Japón
¿A qué santo se le atribuye haber hecho el primer pesebre viviente?|San Francisco de Asís|San Nicolás|San Antonio de Padua|San Agustín
¿Qué santo inspiró el personaje de Papá Noel?|San Nicolás|San Valentín|San Patricio|San Francisco
¿Cómo se llama el reno de la nariz roja?|Rodolfo|Cometa|Bambi|Relámpago
¿Quién escribió "Cuento de Navidad", con el tacaño Scrooge?|Charles Dickens|Mark Twain|Oscar Wilde|Julio Verne
¿Qué frito redondo de queso acompaña a la natilla en Navidad?|El buñuelo|La empanada|El patacón|La carimañola
¿Cómo se llama la misa de la medianoche del 24 de diciembre?|Misa de Gallo|Misa de Ramos|Misa de Ceniza|Misa Criolla
¿Cómo se llama el pan dulce con frutas típico de la Navidad italiana?|Panettone|Baguette|Croissant|Ciabatta
Complete el refrán: "Al que le caiga el guante...|que se lo chante|que lo devuelva|que lo guarde|que se lo quite
Complete el refrán: "El que a buen árbol se arrima...|buena sombra le cobija|buen fruto recoge|buena leña le queda|nunca se moja
Complete el refrán: "Donde comen dos...|comen tres|sobra comida|falta uno|nadie cocina
¿Qué producto casero sirve para quitar el sarro de una olla?|Vinagre|Aceite|Harina|Azúcar
¿Qué herramienta se usa para apretar tuercas?|La llave inglesa|El serrucho|El martillo|La lija
¿Para qué sirve un nivel de burbuja?|Ver si algo está derecho|Medir la temperatura|Pesar los alimentos|Inflar las llantas
¿Qué aparato mide cuánta luz se gasta en la casa?|El contador|El bombillo|El enchufe|El interruptor
¿Qué electrodoméstico conserva la comida fría?|La nevera|El horno|La licuadora|La estufa
¿Quién dirigió las películas "Tiburón" y "E.T."?|Steven Spielberg|George Lucas|James Cameron|Tim Burton
¿Con qué objeto vuela Mary Poppins?|Un paraguas|Una escoba|Un globo|Una alfombra
¿Qué gorila gigante trepó el Empire State en el cine?|King Kong|Godzilla|Donkey Kong|Chewbacca
¿Qué río pasa por la ciudad de París?|El Sena|El Támesis|El Danubio|El Tíber
¿Cuál es la isla más grande del mundo?|Groenlandia|Madagascar|Islandia|Cuba
¿Cuál es un plato típico de Bogotá con tres clases de papa?|Ajiaco|Sancocho|Mondongo|Mute
¿Qué hierba le da el sabor característico al ajiaco?|Guascas|Cilantro|Perejil|Albahaca
¿De qué región es típica la bandeja paisa?|Antioquia y el Eje Cafetero|La Costa Caribe|Los Llanos|El Pacífico
¿Qué departamento es famoso por la lechona?|Tolima|Nariño|Chocó|Cesar
¿Qué departamento es famoso por las hormigas culonas?|Santander|Meta|Cauca|Sucre
¿De qué departamento es típico el pandebono?|Valle del Cauca|Boyacá|Magdalena|Caquetá
¿En qué ciudad se celebra el Carnaval de Negros y Blancos?|Pasto|Popayán|Barranquilla|Ibagué
¿En qué departamento está el parque arqueológico de San Agustín?|Huila|Tolima|Cauca|Quindío
¿Cuál es la capital del departamento de Antioquia?|Medellín|Rionegro|Envigado|Bello
¿Cuál es la capital del departamento del Valle del Cauca?|Cali|Palmira|Buga|Tuluá
¿Cuál es la capital del departamento del Atlántico?|Barranquilla|Cartagena|Santa Marta|Sincelejo
¿Cuál es la capital del departamento de Bolívar?|Cartagena|Magangué|Barranquilla|Montería
¿Cuál es la capital del departamento del Magdalena?|Santa Marta|Riohacha|Ciénaga|Valledupar
¿Cuál es la capital del departamento del Cesar?|Valledupar|Aguachica|Riohacha|Montería
¿Cuál es la capital de La Guajira?|Riohacha|Maicao|Valledupar|Uribia
¿Cuál es la capital del departamento de Córdoba?|Montería|Sincelejo|Lorica|Cereté
¿Cuál es la capital del departamento de Sucre?|Sincelejo|Montería|Corozal|Tolú
¿Cuál es la capital de Norte de Santander?|Cúcuta|Bucaramanga|Ocaña|Pamplona
¿Cuál es la capital del departamento de Caldas?|Manizales|Pereira|Armenia|La Dorada
¿Cuál es la capital del departamento de Risaralda?|Pereira|Manizales|Armenia|Dosquebradas
¿Cuál es la capital del departamento del Quindío?|Armenia|Pereira|Calarcá|Manizales
¿Cuál es la capital del departamento del Cauca?|Popayán|Pasto|Cali|Santander de Quilichao
¿Cuál es la capital del departamento del Meta?|Villavicencio|Yopal|Acacías|Granada
¿Cuál es la capital del departamento de Casanare?|Yopal|Villavicencio|Arauca|Aguazul
¿Cuál es la capital del departamento del Caquetá?|Florencia|Mocoa|Neiva|San Vicente del Caguán
¿Cuál es la capital del departamento del Putumayo?|Mocoa|Florencia|Puerto Asís|Leticia
¿Cuál es la capital del departamento del Guaviare?|San José del Guaviare|Mitú|Inírida|Leticia
¿Cuál es la capital del departamento del Vaupés?|Mitú|Inírida|Leticia|Mocoa
¿Cuál es la capital del departamento del Guainía?|Inírida|Mitú|Puerto Carreño|Leticia
¿Cuál es la capital del departamento del Vichada?|Puerto Carreño|Inírida|Arauca|Yopal
¿En qué departamento queda Villa de Leyva?|Boyacá|Cundinamarca|Santander|Tolima
¿En qué departamento queda Guatapé, con su famosa piedra?|Antioquia|Caldas|Santander|Boyacá
¿En qué departamento está el Valle de Cocora?|Quindío|Huila|Nariño|Boyacá
¿En qué departamento está Barichara?|Santander|Boyacá|Huila|Tolima
¿En qué departamento está Santa Cruz de Mompox?|Bolívar|Atlántico|Cauca|Chocó
¿En qué departamento está el santuario de Las Lajas?|Nariño|Cauca|Huila|Boyacá
¿En qué departamento queda el desierto de la Tatacoa?|Huila|La Guajira|Tolima|Cesar
¿En qué departamento queda el Cabo de la Vela?|La Guajira|Magdalena|Bolívar|Sucre
¿En qué departamento queda el Parque Tayrona?|Magdalena|La Guajira|Atlántico|Córdoba
¿En qué departamento está la laguna de Tota?|Boyacá|Cundinamarca|Nariño|Santander
¿En qué departamento está Girardot?|Cundinamarca|Tolima|Huila|Meta
¿Qué ciudad colombiana es famosa por sus murallas y el Castillo de San Felipe?|Cartagena|Santa Marta|Popayán|Tunja
¿En qué ciudad está el monumento a los Zapatos Viejos?|Cartagena|Tunja|Cali|Manizales
¿En qué ciudad está el monumento al Cristo Rey en el cerro de los Cristales?|Cali|Medellín|Bogotá|Pasto
¿En qué ciudad está el Puente del Humilladero?|Popayán|Tunja|Pamplona|Honda
¿Qué ciudad es conocida como "la Sucursal del Cielo"?|Cali|Pereira|Ibagué|Neiva
¿Qué ciudad es conocida como "la Puerta de Oro de Colombia"?|Barranquilla|Cartagena|Buenaventura|Santa Marta
¿Qué ciudad es conocida como "la Ciudad Musical de Colombia"?|Ibagué|Neiva|Armenia|Tunja
¿Qué ciudad es conocida como "la Ciudad Bonita"?|Bucaramanga|Cúcuta|Montería|Florencia
¿Qué ciudad es conocida como "la Ciudad Blanca"?|Popayán|Pasto|Manizales|Sincelejo
¿Cuál es el puerto colombiano más importante sobre el Pacífico?|Buenaventura|Barranquilla|Santa Marta|Coveñas
¿Cuál de estos países NO limita con Colombia por tierra?|Bolivia|Ecuador|Perú|Panamá
¿Cuántos océanos bañan las costas de Colombia?|Dos|Uno|Tres|Cuatro
¿Qué colores tiene la bandera de Colombia de arriba hacia abajo?|Amarillo, azul y rojo|Azul, blanco y rojo|Rojo, amarillo y verde|Azul, amarillo y rojo
¿Qué color ocupa la mitad de la bandera de Colombia?|Amarillo|Azul|Rojo|Verde
¿Cómo se llama la moneda de Colombia?|Peso|Bolívar|Sol|Quetzal
¿Cuál es la flor nacional de Colombia?|La orquídea Cattleya trianae|La rosa|El girasol|El clavel
¿Cómo se llama el aeropuerto principal de Bogotá?|El Dorado|José María Córdova|Ernesto Cortissoz|Matecaña
¿Cómo se llama el sistema de buses articulados de Bogotá?|TransMilenio|Metrolínea|El MÍO|Transmetro
¿Cómo se llama el sistema de transporte masivo de Cali?|El MÍO|TransMilenio|Megabús|Transmetro
¿En qué ciudad hay metro y Metrocable desde hace décadas?|Medellín|Tunja|Pasto|Cúcuta
¿Cómo se llama la plaza principal de Bogotá?|Plaza de Bolívar|Plaza de la Aduana|Parque Berrío|Plaza de Caycedo
¿En qué museo de Bogotá se exhibe la balsa muisca?|Museo del Oro|Museo Botero|Museo Nacional del Transporte|Museo de Antioquia
¿Qué leyenda está relacionada con la laguna de Guatavita?|El Dorado|La Patasola|El Sombrerón|La Madremonte
¿Qué pueblo indígena habitaba el altiplano cundiboyacense?|Los muiscas|Los wayúu|Los emberá|Los ticuna
¿Qué pueblo indígena es característico de La Guajira?|Wayúu|Muisca|Guambiano|Huitoto
¿Cómo se llaman los bolsos tejidos tradicionales de los wayúu?|Mochilas|Carrieles|Canastos|Alforjas
¿De qué región es típico el carriel?|Antioquia|La Guajira|Los Llanos|El Amazonas
¿Cuál es el baile típico de los Llanos Orientales?|El joropo|El currulao|El sanjuanero|El mapalé
¿De qué región es típico el currulao?|El Pacífico|El Altiplano|Los Llanos|Antioquia
¿De qué departamento es típico el baile del sanjuanero?|Huila|Nariño|Chocó|La Guajira
¿Cuál es el instrumento de cuerdas pequeño típico del joropo llanero?|El cuatro|El banjo|El violonchelo|El ukelele
¿Cuántas cuerdas tiene el cuatro llanero?|4|6|8|12
¿Qué instrumento acompaña al acordeón y la caja en el vallenato?|La guacharaca|El arpa|El violín|La trompeta
¿Qué plato se envuelve en hojas y se come mucho en diciembre?|El tamal|La empanada|El patacón|El cholado
¿De qué está hecho el patacón?|Plátano verde|Papa|Yuca|Maíz
¿Cuál es el ingrediente principal de la mazamorra paisa?|Maíz|Arroz|Lenteja|Cebada
¿Qué bebida caliente se hace con panela y agua?|Aguapanela|Masato|Champús|Horchata
¿De qué planta sale la panela?|Caña de azúcar|Remolacha|Maíz|Palma
¿Qué dulce se hace cocinando leche con azúcar por largo rato?|Arequipe|Bocadillo|Cocada|Melcocha
¿Cuál es el principal ingrediente de la cocada?|Coco|Guayaba|Leche|Maní
¿Qué es el chontaduro?|Un fruto de palma|Un pez de río|Un tipo de pan|Un baile
¿Con qué se acompaña tradicionalmente el chocolate en la changua y el desayuno santafereño?|Queso y pan|Sushi|Chicharrón y yuca|Helado
¿Qué es la changua?|Una sopa de leche con huevo|Un dulce de coco|Un jugo de caña|Una arepa frita
¿Qué carne lleva tradicionalmente la lechona?|Cerdo|Res|Pollo|Pescado
¿De qué color suele verse el jugo de lulo?|Verdoso|Morado|Rojo|Negro
¿Qué fruta tiene forma de estrella al cortarla?|Carambolo|Pitahaya|Guanábana|Zapote
¿Qué fruta amarilla con espinitas en la cáscara tiene pulpa blanca y pepitas negras?|Pitahaya|Mango|Maracuyá|Níspero
¿Qué es la uchuva?|Una fruta pequeña y anaranjada|Un pez pequeño|Un tipo de papa|Un ave
¿Qué deporte colombiano usa mechas que explotan?|El tejo|La rana|El bolo criollo|El parqués
En el juego de la rana, ¿qué se lanza?|Argollas o fichas metálicas|Dardos|Canicas de vidrio|Balones
¿De qué país africano se considera originaria la planta del café arábigo?|Etiopía|Marruecos|Sudáfrica|Egipto
¿Cómo se llama la zona cafetera declarada Patrimonio de la Humanidad?|Paisaje Cultural Cafetero|Valle Sagrado|Ruta del Sol|Altiplano Dorado
¿Qué personaje de poncho y sombrero representa al café de Colombia?|Juan Valdez|Pedro Páramo|Juanito Alimaña|Juan Salvo
¿Cómo se llama la mula que acompaña a Juan Valdez?|Conchita|Rocinante|Platero|Canela
¿Qué animal aparece en la parte superior del escudo de Colombia?|El cóndor|El águila calva|El tucán|El jaguar
¿Cuál es el felino más grande de América?|El jaguar|El puma|El ocelote|El lince
¿Cuál es el roedor más grande del mundo?|El chigüiro|El castor|La rata|El puercoespín
¿Qué delfín de agua dulce vive en el Amazonas?|El delfín rosado|La orca|El delfín mular de mar|El narval
¿Qué animal es el anfibio?|La rana|La lagartija|La culebra|El pez payaso
¿Cuál de estos es un reptil?|La iguana|La salamandra|El sapo|La anguila
¿Cuál de estas aves puede volar hacia atrás?|El colibrí|La paloma|El loro|El gavilán
¿Cuál es el animal terrestre más rápido?|El guepardo|El caballo|El león|El avestruz
¿Cómo se llama la cría de la vaca?|Ternero|Potro|Cordero|Lechón
¿Cómo se llama la cría de la oveja?|Cordero|Cabrito|Ternero|Potrillo
¿Cómo se llama la casa de las abejas?|Colmena|Madriguera|Nido de barro|Establo
¿Qué animal fabrica la seda?|El gusano de seda|La araña de jardín|La abeja|La hormiga
¿Cómo respiran los peces?|Por branquias|Por pulmones|Por la piel solamente|Por la cola
¿Cómo se llama el grupo de lobos?|Manada|Enjambre|Cardumen|Bandada
¿Cómo se llama un grupo de peces que nadan juntos?|Cardumen|Jauría|Piara|Recua
¿Qué es un animal herbívoro?|Que come plantas|Que come carne|Que come de todo|Que no come
¿Qué animal cambia de color para camuflarse?|El camaleón|El elefante|El caballo|La jirafa
¿Cuántos corazones tiene un pulpo?|Tres|Uno|Dos|Cinco
¿Qué animal es famoso por construir represas?|El castor|La nutria|El mapache|El topo
¿Cuántas jorobas tiene un dromedario?|Una|Dos|Tres|Ninguna
¿Qué oso es blanco y negro y come bambú?|El panda|El oso pardo|El oso polar|El oso de anteojos
¿Cuál es el único oso que vive en Suramérica?|El oso de anteojos|El oso polar|El panda|El oso grizzly
¿Cuál es el hueso más largo del cuerpo humano?|El fémur|El húmero|La tibia|La clavícula
¿Cuántos sentidos se nombran tradicionalmente?|Cinco|Tres|Cuatro|Siete
¿Qué órgano filtra la sangre y produce la orina?|El riñón|El pulmón|El estómago|El páncreas
¿Con qué órgano respiramos?|Los pulmones|El hígado|Los riñones|El bazo
¿Qué vitamina ayuda a producir la piel con la luz del sol?|Vitamina D|Vitamina C|Vitamina A|Vitamina K
¿Qué vitamina es famosa en la naranja y el limón?|Vitamina C|Vitamina D|Vitamina B12|Vitamina K
¿Qué mineral es importante para los huesos?|Calcio|Sodio|Plomo|Azufre
¿Quién descubrió la penicilina?|Alexander Fleming|Louis Pasteur|Isaac Newton|Charles Darwin
¿Quién formuló la ley de la gravitación universal?|Isaac Newton|Galileo Galilei|Charles Darwin|Nikola Tesla
¿Quién propuso la teoría de la evolución por selección natural?|Charles Darwin|Isaac Newton|Louis Pasteur|Gregor Mendel
¿Quién descubrió la radioactividad del polonio y el radio?|Marie Curie|Ada Lovelace|Rosalind Franklin|Florence Nightingale
¿A quién se atribuye la invención de la imprenta de tipos móviles en Europa?|Gutenberg|Edison|Bell|Watt
¿Qué inventor es famoso por la bombilla incandescente comercial?|Thomas Edison|Alexander Graham Bell|Los hermanos Wright|Alfred Nobel
¿Quiénes son famosos por el primer vuelo en avión con motor?|Los hermanos Wright|Los hermanos Grimm|Los hermanos Lumière|Los hermanos Marx
¿Quiénes son famosos por los inicios del cine?|Los hermanos Lumière|Los hermanos Wright|Los hermanos Grimm|Los hermanos Karamázov
¿Qué gas toman las plantas del aire para la fotosíntesis?|Dióxido de carbono|Helio|Nitrógeno puro|Neón
¿Cuál es el símbolo químico del oro?|Au|Or|Ag|Go
¿Cuál es el mineral natural más duro?|El diamante|El cuarzo|El mármol|El talco
¿Qué instrumento sirve para medir la temperatura?|Termómetro|Barómetro|Metro|Balanza
¿Qué instrumento señala el norte?|La brújula|El reloj|El termómetro|La regla
¿Cuántos centímetros tiene un metro?|100|10|1000|60
¿Cuántos gramos tiene una libra de mercado en Colombia?|500|100|1000|250
¿Cuántos huevos hay en una docena?|12|10|6|15
¿Cuántos años tiene un siglo?|100|10|50|1000
¿Cuántos años son una década?|10|5|100|20
¿Cuánto es 9 por 9?|81|72|99|89
¿Cuántos grados tiene un ángulo recto?|90|45|180|360
¿Cuántos lados tiene un pentágono?|5|4|6|8
¿Cuántas cartas tiene una baraja francesa sin comodines?|52|40|48|54
¿Cuántas piezas tiene cada jugador al empezar una partida de ajedrez?|16|12|18|20
¿Cuántas fichas tiene un dominó doble seis?|28|21|36|40
¿Qué número romano representa el 50?|L|X|C|D
¿Qué número romano es la V?|5|10|50|100
¿En qué deporte se anota un "home run"?|Béisbol|Fútbol|Tenis|Baloncesto
¿Cuántos jugadores de un equipo de baloncesto hay en la cancha?|5|6|7|11
¿Cuántos jugadores de un equipo de voleibol de sala hay en la cancha?|6|5|7|11
¿Qué color de tarjeta expulsa a un futbolista?|Roja|Amarilla|Verde|Azul
¿En qué deporte se usa un "birdie" o pluma?|Bádminton|Tenis de mesa|Golf de salón|Squash
¿Cuántos anillos tiene el símbolo olímpico?|5|4|6|7
¿En qué país nacieron los Juegos Olímpicos de la antigüedad?|Grecia|Italia|Egipto|China
¿Qué país es famoso por el sushi?|Japón|India|Grecia|Perú
¿Qué país es famoso por la pizza?|Italia|China|Rusia|Egipto
¿Qué país es famoso por los tacos?|México|Francia|Japón|Alemania
¿En qué país está la Gran Muralla?|China|Japón|India|Tailandia
¿En qué ciudad está el Coliseo?|Roma|Atenas|París|Madrid
¿En qué ciudad está la Estatua de la Libertad?|Nueva York|Washington|Londres|Chicago
¿En qué ciudad está el reloj Big Ben?|Londres|Berlín|Viena|Dublín
¿En qué ciudad está el Cristo Redentor del Corcovado?|Río de Janeiro|São Paulo|Lisboa|Buenos Aires
¿Cuál es la capital de Inglaterra?|Londres|Manchester|Dublín|Edimburgo
¿Cuál es la capital de Alemania?|Berlín|Múnich|Viena|Hamburgo
¿Cuál es la capital de Portugal?|Lisboa|Oporto|Madrid|Coímbra
¿Cuál es la capital de Venezuela?|Caracas|Maracaibo|Valencia|Mérida
¿Cuál es la capital de Chile?|Santiago|Valparaíso|Mendoza|La Serena
¿Cuál es la capital de Cuba?|La Habana|Santiago de Cuba|San Juan|Santo Domingo
¿Cuál es la capital de Estados Unidos?|Washington D.C.|Nueva York|Los Ángeles|Miami
¿Cuál es la capital de Canadá?|Ottawa|Toronto|Montreal|Vancouver
¿Cuál es la capital de Australia?|Canberra|Sídney|Melbourne|Perth
¿Cuál es la capital de Rusia?|Moscú|San Petersburgo|Kiev|Varsovia
¿Cuál es la capital de China?|Pekín|Shanghái|Hong Kong|Tokio
¿Cuál es la capital de Egipto?|El Cairo|Alejandría|Luxor|Casablanca
¿Cuál es la capital de Grecia?|Atenas|Esparta|Sofía|Estambul
¿Cuál es la capital de Uruguay?|Montevideo|Punta del Este|Asunción|Rosario
¿Cuál es la capital de Paraguay?|Asunción|Montevideo|Sucre|Encarnación
¿En qué extremo del planeta está la Antártida?|El sur|El norte|El oriente|El occidente
¿Cuál es el continente más grande?|Asia|África|Europa|Oceanía
¿Cuál es el desierto cálido más grande del mundo?|El Sahara|La Tatacoa|Atacama|El Kalahari
¿Qué cordillera atraviesa Suramérica?|Los Andes|Los Alpes|El Himalaya|Las Rocosas
¿En cuántas cordilleras se dividen los Andes en Colombia?|Tres|Dos|Cuatro|Cinco
¿Qué canal une el océano Atlántico con el Pacífico en Centroamérica?|Canal de Panamá|Canal de Suez|Canal del Dique|Canal de la Mancha
¿Por dónde sale el sol?|Oriente|Occidente|Norte|Sur
¿Cuánto tarda la Tierra en dar una vuelta al Sol?|Un año|Un día|Un mes|Una semana
¿Cuánto tarda la Tierra en girar sobre sí misma?|Un día|Un año|Una hora|Un mes
¿En qué fase la Luna se ve completamente iluminada?|Llena|Nueva|Cuarto menguante|Cuarto creciente
¿Qué se forma cuando la luz del sol atraviesa las gotas de lluvia?|Un arco iris|Un eclipse|Un relámpago|Una aurora
¿Cómo se llama el paso del agua líquida a vapor?|Evaporación|Condensación|Congelación|Fusión
¿Qué animal prehistórico se conoce por sus fósiles gigantes?|El dinosaurio|El perro|La gallina|El caballo de paso
¿Qué civilización construyó Machu Picchu?|Los incas|Los mayas|Los aztecas|Los romanos
¿Qué civilización antigua momificaba a sus faraones?|La egipcia|La vikinga|La maya|La griega
¿En qué año llegó el ser humano a la Luna?|1969|1959|1979|1989
¿En qué año terminó la Segunda Guerra Mundial?|1945|1918|1939|1955
¿En qué año cayó el muro de Berlín?|1989|1969|1999|1979
¿En qué año empezó el grito de Independencia en Santafé?|1810|1492|1886|1903
¿Qué incidente famoso de 1810 inició con un objeto prestado?|El del florero de Llorente|El del caballo de Bolívar|El de la espada perdida|El del reloj del virrey
¿En qué año se firmó la Constitución colombiana que reemplazó a la de 1886?|1991|1951|2001|1975
¿Qué país se separó de Colombia en 1903?|Panamá|Ecuador|Venezuela|Perú
¿Quién es conocido como "el hombre de las leyes" en Colombia?|Francisco de Paula Santander|Antonio Nariño|Simón Bolívar|Camilo Torres
¿Quién tradujo los Derechos del Hombre en la Nueva Granada?|Antonio Nariño|Francisco José de Caldas|José Celestino Mutis|Pablo Morillo
¿Qué sabio español dirigió la Expedición Botánica?|José Celestino Mutis|Alexander von Humboldt|Agustín Codazzi|Francisco José de Caldas
¿A quién llamaban "el Sabio" en la Independencia colombiana?|Francisco José de Caldas|Antonio Ricaurte|Atanasio Girardot|José María Córdova
¿Qué héroe se inmoló en San Mateo?|Antonio Ricaurte|Atanasio Girardot|José Prudencio Padilla|Pedro Pascasio Martínez
¿Cuántas figuras de reyes llegan al pesebre?|Tres|Una|Cinco|Siete
¿Qué animales suelen acompañar al Niño en el pesebre?|El buey y la mula|El león y el tigre|El perro y el gato|La cebra y el mono
¿Cómo se llama la madre de Jesús?|María|Isabel|Marta|Magdalena
¿Qué guió a los Reyes Magos hasta Belén?|Una estrella|Un mapa|Un pájaro|Un río
¿Qué canto tradicional acompaña la Navidad?|El villancico|El bolero|El tango|La ranchera
¿Qué colores se asocian más con la Navidad?|Rojo y verde|Morado y negro|Naranja y café|Gris y azul oscuro
¿Qué árbol se decora tradicionalmente en Navidad?|El pino|La palma|El sauce|El mango
¿En qué noche se celebra la Nochebuena?|24 de diciembre|25 de diciembre|31 de diciembre|7 de diciembre
¿Qué fiesta celebra el 8 de diciembre la Iglesia católica?|La Inmaculada Concepción|La Ascensión|El Corpus Christi|La Candelaria
Según muchas familias colombianas, ¿quién trae los regalos de Navidad además de Papá Noel?|El Niño Dios|El Ratón Pérez|San Pedro|El Coco
¿Qué legumbre se come como agüero para la abundancia en fin de año?|Lentejas|Arvejas de lata|Garbanzos|Habas
¿Cuántas uvas se comen tradicionalmente a la medianoche del 31?|12|6|7|24
¿En qué ciudad se celebra a finales de diciembre una famosa feria con mucha salsa?|Cali|Tunja|Pasto|Cúcuta
¿En qué ciudad se celebra la Feria taurina y del café en enero?|Manizales|Neiva|Montería|Riohacha
¿Qué ciudad es famosa por sus alumbrados navideños junto a su río?|Medellín|Leticia|Quibdó|Yopal
¿Qué mes es famoso en Colombia por elevar cometas?|Agosto|Enero|Mayo|Noviembre
¿Qué día se celebra Halloween?|31 de octubre|1 de octubre|15 de septiembre|2 de noviembre
¿Qué mes se celebra Amor y Amistad en Colombia?|Septiembre|Febrero|Julio|Octubre
¿Qué domingo celebra Colombia el Día de la Madre?|El segundo domingo de mayo|El primer domingo de junio|El último domingo de abril|El tercer domingo de julio`;

// ¿Quién soy?: respuesta, alias aceptados, categoría y 5 pistas de la más difícil a la más fácil
const quien_base = `Simón Bolívar|el libertador|Personaje histórico|Nací en 1783 en una familia adinerada|Hice un juramento en un monte de Roma|Soñé con una gran nación llamada la Gran Colombia|Nací en Caracas y morí en Santa Marta|Me llaman El Libertador
Policarpa Salavarrieta|la pola;pola;policarpa|Personaje histórico|Trabajé como costurera|Nací en Guaduas, según se cuenta|Llevaba mensajes secretos a los patriotas|Soy una heroína de la Independencia de Colombia|Me conocen como La Pola
Cristóbal Colón|colon|Personaje histórico|Se cree que nací en Génova|Pedí apoyo a varios reyes para mi viaje|Quería llegar a la India por otro camino|Viajé con la Niña, la Pinta y la Santa María|Llegué a América en 1492
Leonardo da Vinci|da vinci|Personaje histórico|Escribía al revés, como en un espejo|Diseñé máquinas para volar|Nací en Italia en 1452|Pinté La Última Cena|Pinté La Mona Lisa
Albert Einstein|einstein|Personaje histórico|Nací en Alemania en 1879|Me gustaba tocar el violín|Gané el Premio Nobel de Física|Hay una foto mía famosa sacando la lengua|Mi fórmula más famosa es E = mc2
Cleopatra|cleopatra vii|Personaje histórico|Hablaba varios idiomas|Gobernaba desde Alejandría|Conocí a Julio César y a Marco Antonio|Fui reina junto a un río muy largo|Soy la reina más famosa de Egipto
Papá Noel|santa claus;san nicolas;papa noel|Personaje navideño|Mi historia viene de un obispo muy generoso|Trabajo mucho una sola noche al año|Viajo en trineo|Me visto de rojo y tengo barba blanca|Digo jo, jo, jo
El Ratón Pérez|raton perez;ratoncito perez|Personaje popular|Visito casas de noche|Me interesan cosas pequeñas y blancas|Soy muy pequeño y tengo cola|Dejo una moneda debajo de la almohada|Me llevo tu diente
La Llorona|llorona|Leyenda|Me aparecen en cuentos al lado del agua|Salgo de noche|Visto de blanco en muchos relatos|Busco a mis hijos perdidos|Mi nombre viene de que no paro de llorar
El Mohán|mohan;muan;el muan|Leyenda colombiana|Soy muy popular en el Tolima y el Huila|Vivo cerca de ríos y cuevas|Enredo las redes de los pescadores|Tengo el pelo muy largo y fumo tabaco|Me dicen el brujo de los ríos y empiezo por Mo
Jirafa|la jirafa|Animal|Duermo muy poco|Mi lengua es larga y oscura|Vivo en África|Tengo manchas en la piel|Tengo el cuello larguísimo
Elefante|el elefante|Animal|Me comunico con sonidos muy graves|Puedo vivir más de 60 años|Tengo las orejas muy grandes|Tengo colmillos de marfil|Tomo agua con mi trompa
Pingüino|el pinguino|Animal|El padre de algunas especies cuida el huevo en sus patas|Soy un ave|No puedo volar pero nado muy bien|Muchos vivimos en el hielo del sur|Camino balanceándome y parezco vestido de frac
Cóndor de los Andes|condor;el condor|Animal|Puedo vivir varias décadas|Como animales que ya murieron|Planeo sobre las montañas casi sin aletear|Aparezco en el escudo de Colombia|Soy el ave nacional de Colombia
Delfín|el delfin;tonina|Animal|Duermo con medio cerebro despierto|Me oriento con ecos|Respiro aire por un agujero en la cabeza|Vivo en el agua y soy mamífero|Tengo un pariente rosado en el Amazonas
Camello|el camello;dromedario|Animal|Puedo tomar muchísima agua de una sola vez|Tengo pestañas muy largas|Aguanto muchos días en el calor|Llevo joroba|Cargo viajeros por el desierto
Pulpo|el pulpo|Animal|Tengo tres corazones|Puedo cambiar de color|Lanzo tinta para escapar|Vivo en el mar y no tengo huesos|Tengo ocho brazos
Canguro|el canguro|Animal|Uso la cola para apoyarme|A veces parece que boxeo|Vivo en Australia|Me muevo dando saltos|Llevo a mi cría en una bolsa
Murciélago|el murcielago|Animal|Ayudo a polinizar y a controlar insectos|Me oriento con ecos|Descanso colgado boca abajo|Salgo de noche|Soy un mamífero que vuela
Oso perezoso|perezoso;el perezoso|Animal|En mi pelo pueden crecer algas|Bajo del árbol muy pocas veces|Vivo en selvas de América|Tengo garras largas y curvas|Me muevo muy, muy despacio
Tortuga|la tortuga;morrocoy|Animal|Algunas de mi familia viven más de cien años|No tengo dientes|Pongo huevos en la tierra o la arena|Camino despacio|Llevo mi casa a la espalda
Búho|el buho|Animal|Puedo girar muchísimo la cabeza|Vuelo casi sin hacer ruido|Cazo de noche|Tengo ojos grandes mirando al frente|Digo uh uh y me creen muy sabio
Abeja|la abeja|Animal|Me comunico bailando|Vivo con miles de compañeras y una reina|Voy de flor en flor|Puedo picar|Hago miel
Mariposa|la mariposa|Animal|Pruebo los sabores con las patas|Mis alas tienen escamas diminutas|Antes me arrastraba|Pasé un tiempo en un capullo o crisálida|Tengo alas de colores y vuelo entre flores
Paraguas|el paraguas|Objeto|Casi siempre me olvidan en algún lado|Tengo varillas|Me abren y me cierran|Me usan con la mano sobre la cabeza|Te protejo de la lluvia
Reloj|el reloj|Objeto|Hace siglos usaba sombra o arena|Tengo partes que nunca paran|A veces hago tic tac|Me llevan en la muñeca o me cuelgan|Te digo la hora
Nevera|refrigerador;la nevera;refrigeradora|Objeto|Hago un zumbido de vez en cuando|Me decoran con imanes|Vivo en la cocina|Se me enciende una luz al abrirme|Mantengo fría la comida
Espejo|el espejo|Objeto|Me usan en telescopios|Si me rompo dicen que trae mala suerte|Estoy casi siempre en el baño|Soy de vidrio y brillo|Te muestro tu propia cara
Escoba|la escoba|Objeto|Me ponen detrás de la puerta para que se vaya una visita|Tengo muchos pelitos y un palo|Trabajo con el recogedor|Las brujas me usan para volar|Sirvo para barrer
Guitarra|la guitarra|Objeto|Tengo cuello, puente y clavijas|Por dentro soy hueca|Acompaño serenatas|Tengo normalmente seis cuerdas|Me tocan rasgueando y me parezco al tiple
Árbol de Navidad|arbolito;arbol de navidad;arbolito de navidad|Objeto|Me guardan en una caja casi todo el año|A veces soy natural y a veces de plástico|Me cuelgan adornos redondos|Me ponen luces y una estrella arriba|Debajo de mí dejan los regalos
Buñuelo|el bunuelo;bunuelos|Comida|Si el aceite está muy caliente, quedo crudo por dentro|Llevo queso|Soy frito y redondo|Me comen mucho en diciembre en Colombia|Soy el compañero inseparable de la natilla
Natilla|la natilla|Comida|Me pueden poner coco o uvas pasas|Me revuelven en la olla un buen rato|Me espolvorean canela|Me cortan en porciones cuando cuajo|En diciembre voy junto al buñuelo
Arepa|la arepa|Comida|Me comen al desayuno o a cualquier hora|Puedo ser de chócolo|Soy redonda y plana|Me asan en la parrilla o el budare|Estoy hecha de maíz
Cepillo de dientes|el cepillo de dientes|Objeto|Deberían cambiarme cada pocos meses|Tengo mango y cerdas|Vivo en el baño|Trabajo con crema|Limpio tu boca
Bicicleta|la bicicleta;bici;cicla|Objeto|Los domingos en Bogotá tengo vías solo para mí|Tengo cadena y manubrio|No uso gasolina|Tengo dos ruedas|Me mueves pedaleando
Libro|el libro|Objeto|Tengo lomo pero no soy animal|Vivo en estantes|Tengo muchas hojas|Tengo portada y capítulos|Me abres para leer
Vela|la vela;velita;la velita|Objeto|Antes era indispensable en las casas|Estoy hecha de cera o parafina|Tengo una mecha|Me apagan soplando en los cumpleaños|El 7 de diciembre me prenden por todas partes
Semáforo|el semaforo|Objeto|No hablo pero todos me obedecen, o deberían|Vivo en las esquinas|Tengo tres luces|Una de mis luces es amarilla|Con rojo te detienes y con verde sigues
Molinillo|el molinillo|Objeto|Suelo ser de madera|Doy vueltas entre dos manos|Vivo en la cocina|Trabajo dentro de la chocolatera|Hago espuma en el chocolate
Balón de fútbol|balon;el balon;balon de futbol|Objeto|Puedo estar hecho de varios pedazos cosidos|Estoy lleno de aire|Soy redondo|Me patean|Si entro al arco, gritan gol
Antonio Nariño|narino|Personaje histórico|Estuve preso varias veces por mis ideas|Publiqué un periódico llamado La Bagatela|Me llaman el Precursor de la Independencia|Traduje los Derechos del Hombre|Un departamento del sur lleva mi apellido
Francisco de Paula Santander|santander|Personaje histórico|Nací en la Villa del Rosario de Cúcuta|Estudié derecho en Santafé|Fui vicepresidente de la Gran Colombia|Me llaman El Hombre de las Leyes|Un departamento cuya capital es Bucaramanga lleva mi apellido
Napoleón Bonaparte|napoleon|Personaje histórico|Nací en la isla de Córcega|Me coroné emperador|Perdí en Waterloo|Morí en la isla de Santa Elena|Me pintan con la mano dentro del chaleco
Julio César|cesar|Personaje histórico|Crucé un río llamado Rubicón|Fui general de un gran imperio antiguo|Un mes del año lleva mi nombre|Dicen que dije "veni, vidi, vici"|Me apuñalaron en el Senado de Roma
Mahatma Gandhi|gandhi|Personaje histórico|Estudié derecho en Londres|Vestía ropa muy sencilla tejida a mano|Hice una larga marcha por la sal|Defendí la no violencia|Luché por la independencia de la India
Marie Curie|curie;madame curie|Personaje histórico|Nací en Varsovia|Trabajé en París con mi esposo|Descubrí el polonio|Gané dos premios Nobel|Soy la científica famosa por la radioactividad
Isaac Newton|newton|Personaje histórico|Nací en Inglaterra|Estudié la luz con un prisma|Escribí sobre las leyes del movimiento|Expliqué la gravedad|Dicen que una manzana me dio la idea
Galileo Galilei|galileo|Personaje histórico|Nací en Pisa|Observé las lunas de Júpiter|Mejoré un instrumento para mirar el cielo|Me juzgaron por mis ideas|Defendí que la Tierra gira alrededor del Sol
William Shakespeare|shakespeare|Personaje histórico|Nací en Inglaterra en el siglo XVI|Tenía una compañía de teatro|Escribí sobre un príncipe de Dinamarca|Escribí Hamlet|Escribí Romeo y Julieta
Frida Kahlo|frida;kahlo|Personaje histórico|Sufrí un grave accidente de bus cuando era joven|Me casé con un muralista|Pinté muchos autorretratos|Soy una pintora mexicana|Me reconocen por mis flores en el pelo y mis cejas unidas
Madre Teresa de Calcuta|madre teresa;teresa de calcuta|Personaje histórico|Nací en los Balcanes|Fundé una congregación de religiosas|Me vestía de blanco con bordes azules|Ayudé a los más pobres en la India|Gané el Nobel de la Paz y me declararon santa
Walt Disney|disney|Personaje histórico|Nací en Chicago|Empecé dibujando historietas|Di voz a un ratón|Creé parques de diversiones|Soy el papá de Mickey Mouse
Neil Armstrong|armstrong|Personaje histórico|Fui piloto de pruebas|Nací en Estados Unidos|Viajé en el Apolo 11|Dije una frase sobre un pequeño paso|Fui el primer hombre en la Luna
Charles Chaplin|chaplin;charlot|Cine|Nací en Londres|Me hice famoso cuando el cine no tenía sonido|Usaba un bastón|Tenía un bigotico pequeño|Me llamaban Charlot
Cantinflas|mario moreno|Cine|Empecé actuando en carpas populares|Actué en La vuelta al mundo en 80 días|Hablaba mucho sin decir nada|Usaba un bigotico en las esquinas de la boca|Soy el cómico mexicano más famoso
Don Ramón|ramon;don ramon|Televisión|Uso un sombrerito y camiseta ajustada|Siempre debo meses de renta|Vivo en una vecindad|Tengo una hija llamada la Chilindrina|Le doy coscorrones al Chavo
La Chilindrina|chilindrina|Televisión|Me interpretó María Antonieta de las Nieves|Uso gafas y tengo pecas|Llevo colitas en el pelo|Lloro muy fuerte|Soy la hija de Don Ramón
Kiko|quico|Televisión|Uso un traje de marinerito|Tengo los cachetes inflados|Mi mamá me consiente|Digo "cállate, cállate, que me desesperas"|Soy el vecino del Chavo, el de la pelota cuadrada
El Chavo del 8|el chavo;chavo|Televisión|Me creó Chespirito|Uso gorra con orejeras|Me gustan las tortas de jamón|Me meto en un barril|Vivo en una vecindad y digo "fue sin querer queriendo"
El Chapulín Colorado|chapulin;chapulin colorado|Televisión|Uso un chipote chillón|Tengo antenitas de vinil|Me visto de rojo|Digo "síganme los buenos"|Soy el héroe que dice "no contaban con mi astucia"
Mickey Mouse|mickey;el raton mickey|Dibujos animados|Uno de mis primeros cortos es en un barco de vapor|Uso guantes blancos|Mi novia usa moño|Tengo orejas redondas|Soy el ratón más famoso de Disney
Pato Donald|pato donald|Dibujos animados|Tengo tres sobrinos|Me cuesta que me entiendan cuando hablo|Me enojo muy fácil|Uso camisa de marinero|Soy un pato blanco de Disney
Bugs Bunny|bugs;el conejo de la suerte|Dibujos animados|Vivo en una madriguera|Me persigue un cazador calvo|Soy gris con orejas largas|Como zanahorias|Pregunto "¿qué hay de nuevo, viejo?"
Piolín|piolin;tweety|Dibujos animados|Vivo en una jaula|Tengo la cabeza grande|Soy amarillo|Me persigue un gato llamado Silvestre|Digo que me pareció ver un lindo gatito
La Pantera Rosa|pantera rosa|Dibujos animados|Casi nunca hablo|Camino con mucha elegancia|Tengo una música muy famosa|Soy un felino|Soy de color rosado
Superman|super man;clark kent|Superhéroe|Me criaron en una granja|Trabajo en un periódico|Me debilita un mineral verde|Tengo una S en el pecho|Vuelo con capa roja y vengo de Kriptón
Batman|el hombre murcielago;bruce wayne|Superhéroe|No tengo superpoderes|Perdí a mis padres de niño|Mi mayordomo se llama Alfred|Vivo en Ciudad Gótica|Mi señal es un murciélago
Spider-Man|spiderman;el hombre arana;peter parker|Superhéroe|Vivo con mi tía May|Trabajo tomando fotos|Me picó un bicho especial|Trepo paredes|Lanzo telarañas
La Mujer Maravilla|mujer maravilla;wonder woman|Superhéroe|Vengo de una isla de amazonas|Tengo brazaletes que desvían balas|Uso una tiara|Tengo un lazo de la verdad|Mi nombre dice que soy una mujer que causa asombro
El Hombre Increíble|hulk;el increible hulk|Superhéroe|Soy científico la mayor parte del tiempo|Rompo mi ropa|Me transformo cuando me enojo|Soy enorme y muy fuerte|Soy verde y me llaman Hulk
Cenicienta|la cenicienta|Cuento|Vivo con una madrastra|Limpio toda la casa|Me ayuda un hada madrina|Debo volver antes de medianoche|Perdí un zapatito de cristal
Blancanieves|blanca nieves|Cuento|Mi madrastra le habla a un espejo|Vivo en el bosque un tiempo|Tengo siete amigos pequeños|Mordí una manzana envenenada|Mi nombre habla de lo blanca que soy
Caperucita Roja|caperucita|Cuento|Salí a hacer un mandado|Llevaba una canasta|Hablé con un desconocido en el bosque|Mi abuela estaba enferma|El lobo me engañó y visto de rojo
Pinocho|pinocchio|Cuento|Me hizo un carpintero llamado Geppetto|Tengo un grillo que me aconseja|Quiero ser un niño de verdad|Soy de madera|Me crece la nariz cuando miento
El Lobo Feroz|lobo feroz;el lobo|Cuento|Tengo muy buen olfato|Soplé y soplé|Me disfracé de abuela|Tengo dientes grandes|Persigo a Caperucita
Peter Pan|peter pan|Cuento|Vivo lejos de los adultos|Perdí mi sombra|Mi amiga es un hada diminuta|Vivo en Nunca Jamás|Soy el niño que no quiere crecer
Aladino|aladdin|Cuento|Vivía en las calles|Me gusta una princesa|Tengo un mono amigo|Vuelo en una alfombra|Froté una lámpara y salió un genio
La Sirenita|sirenita;ariel|Cuento|Colecciono cosas del mundo de arriba|Mi papá es el rey del mar|Cambié mi voz por piernas|Tengo un amigo cangrejo|Tengo cola de pez
El Renacuajo Paseador|rin rin renacuajo;renacuajo;rin rin|Cuento colombiano|Me inventó un poeta bogotano del siglo XIX|Salí de casa sin hacer caso|Visité a doña Ratona|Mi autor es Rafael Pombo|Soy el hijo de la rana
Simón el Bobito|simon el bobito|Cuento colombiano|Vivo en los versos de un poeta bogotano|Quise comprar pasteles sin plata|Intenté pescar en un balde|Mi autor es Rafael Pombo|Me llamo Simón y me dicen bobo
La Patasola|patasola|Leyenda colombiana|Aparezco en selvas y montes|Asusto a los cazadores|Me puedo ver como una mujer muy bonita|Camino saltando|Solo tengo una pierna
La Madremonte|madremonte|Leyenda colombiana|Castigo a quienes dañan los bosques|Vivo en la selva|Voy cubierta de hojas y musgo|Desoriento a los que se meten al monte|Mi nombre me hace la mamá de la naturaleza
El Sombrerón|sombreron|Leyenda colombiana|Aparezco de noche en Antioquia|Ando con perros negros|Monto un caballo negro|Persigo a los trasnochadores|Me llaman así por el enorme sombrero que uso
El Hombre Caimán|hombre caiman|Leyenda colombiana|Mi historia viene de Plato, Magdalena|Usé un brebaje para espiar a las bañistas|El remedio me salió a medias|Vivo en el río|Soy mitad persona y mitad caimán
Drácula|dracula;conde dracula|Personaje de terror|Me creó Bram Stoker|Vivo en un castillo en Transilvania|No me reflejo en los espejos|No me gusta el ajo|Soy el vampiro más famoso
Sherlock Holmes|sherlock;holmes|Literatura|Toco el violín|Vivo en la calle Baker|Mi compañero es médico|Uso una lupa|Soy el detective que dice "elemental"
Don Quijote|quijote;don quijote de la mancha|Literatura|Leí demasiados libros de caballería|Mi caballo es muy flaco|Me acompaña Sancho Panza|Peleé contra molinos de viento|Soy el caballero de La Mancha
Juan Valdez|valdez|Publicidad|Nací en una campaña para vender un producto en el exterior|Me acompaña Conchita|Uso poncho y sombrero|Vivo entre montañas cafeteras|Represento el café de Colombia
El Niño Dios|nino dios;nino jesus|Personaje navideño|En muchas casas me ponen en un lugar vacío hasta la última noche|Me traen regalos desde lejos tres sabios|Mi cuna es un establo|Mis padres son María y José|En Colombia muchos niños me piden los regalos
El Grinch|grinch|Personaje navideño|Vivo en una montaña|Tengo un perro llamado Max|Mi corazón era muy pequeño|Soy peludo y verde|Quise robarme la Navidad
Rodolfo el Reno|rodolfo;reno rodolfo;rudolph|Personaje navideño|Al principio se burlaban de mí|Ayudo en una noche con neblina|Tengo cuernos|Tiro de un trineo|Mi nariz es roja y brilla
El Muñeco de Nieve|muneco de nieve|Personaje navideño|Duro muy poco cuando hace calor|Me hacen con bolas|Me ponen bufanda|Mi nariz suele ser una zanahoria|Estoy hecho de nieve
El Pesebre|pesebre;nacimiento;belen|Navidad|Me arman a comienzos de diciembre|Tengo musgo de mentira o papel|Tengo pastores y ovejas|A mi alrededor se reza la novena|Represento el nacimiento de Jesús
La Pandereta|pandereta|Objeto|Me usan mucho en diciembre|Tengo sonajas metálicas|Soy redonda|Me golpean con la mano|Acompaño los villancicos
La Chiva|chiva|Transporte colombiano|Me decoran con muchos colores|Llevo carga en el techo|Recorro veredas|En las ciudades me usan para rumbear|Soy el bus típico abierto por los lados
La Mochila Arhuaca|mochila arhuaca|Artesanía colombiana|Me tejen en la Sierra Nevada de Santa Marta|Suelo ser de colores naturales|Me tejen a mano|Se cuelga del hombro|Sirvo para cargar cosas
El Sombrero Vueltiao|sombrero vueltiao;vueltiao|Artesanía colombiana|Me hacen con caña flecha|Mi cuna es Tuchín, en Córdoba|Entre más vueltas, más fino|Soy blanco y negro|Me usan en la Costa sobre la cabeza
El Acordeón|acordeon|Instrumento|Me inventaron en Europa|Tengo botones o teclas|Me abro y me cierro con un fuelle|Me cargan sobre el pecho|Soy el alma del vallenato
La Marimba de Chonta|marimba;marimba de chonta|Instrumento|Soy patrimonio del Pacífico|Me hacen con madera de una palma|Tengo tubos de guadua|Me golpean con bolillos|Me llaman el piano de la selva
El Tiple|tiple|Instrumento|Soy típico de la región andina|Acompaño bambucos|Me parezco a una guitarra más pequeña|Tengo doce cuerdas|Mi nombre suena parecido a triple
La Cumbia|cumbia|Música colombiana|Nací en la Costa Caribe|Mezclo raíces indígenas, africanas y españolas|Me bailan con velas en la mano|La mujer usa pollera|Empiezo por Cum y soy un ritmo
La Guayaba|guayaba|Comida|Tengo muchas semillas|Soy rosada por dentro|Me comen en jugo|Con mi pulpa hacen un dulce en Vélez|Sirvo para el bocadillo
El Aguacate|aguacate|Comida|Tengo una pepa grande|Si me meten en papel maduro antes|Soy verde por fuera|Con mi pulpa hacen guacamole|Acompaño el ajiaco y la bandeja paisa
El Café|cafe;tinto|Bebida|Mi planta da flores blancas|Mis frutos son rojos cuando maduran|Me tuestan y me muelen|Me toman en la mañana|En Colombia me llaman tinto
La Panela|panela|Comida|Salgo de un trapiche|Me hacen en moldes|Soy café y dura|Vengo de la caña de azúcar|Endulzo el agua caliente
El Tamal|tamal|Comida|Me preparan en grandes tandas|Me amarran con pita|Me cocinan envuelto en hojas|Llevo masa con carnes|Me comen con chocolate
La Empanada|empanada|Comida|Me venden en la puerta de las iglesias|Me doblan por la mitad|Me fríen|Tengo relleno de carne y papa|Me comen con ají
El Sancocho|sancocho|Comida|Me cocinan en olla grande|Llevo yuca y plátano|Soy infaltable en el paseo|A veces me hacen en leña|Soy la sopa de las reuniones familiares
La Sandía|sandia;patilla|Comida|Peso bastante|Tengo cáscara verde con rayas|Soy casi toda agua|Tengo pepas negras|Por dentro soy roja y muy refrescante
El León|leon|Animal|Puedo dormir casi todo el día|Las hembras de mi especie cazan en grupo|Vivo en la sabana|Los machos tenemos melena|Me dicen el rey de los animales
El Cocodrilo|cocodrilo|Animal|Mis parientes existen desde tiempos de los dinosaurios|Pongo huevos|Tomo el sol con la boca abierta|Vivo en ríos|Tengo una boca enorme llena de dientes
La Cebra|cebra|Animal|Duermo a ratos de pie|Vivo en manadas en África|Me parezco a un caballo|Cada una tiene un dibujo único|Tengo rayas blancas y negras
El Mono|mono;mico|Animal|Vivo en grupos|Me gusta acicalar a los demás|Me cuelgo de las ramas|Me encantan las bananas|Hago muecas y chillo
El Gato|gato;minino|Animal|Duermo muchas horas al día|Mis bigotes me ayudan a medir espacios|Ronroneo|Cazo ratones|Digo miau
El Perro|perro;canino|Animal|Mi olfato es extraordinario|Jadeo para refrescarme|Muevo la cola|Me dicen el mejor amigo del hombre|Digo guau
El Gallo|gallo|Animal|Tengo espolones|Vivo en el campo|Tengo cresta roja|Mi pareja pone huevos|Canto al amanecer
El Cerdo|cerdo;marrano;puerco|Animal|Me revuelco en barro para refrescarme|Soy muy inteligente|Tengo el hocico redondo|Mi cola es enroscada|Hago oinc oinc
La Vaca|vaca|Animal|Tengo un estómago con varios compartimientos|Rumio la comida|Vivo en potreros|Doy leche|Digo mu
El Chigüiro|chiguiro;capibara|Animal|Vivo en grupos cerca del agua|Abundo en los Llanos|Soy muy tranquilo|Soy un roedor|Soy el roedor más grande del mundo
La Iguana|iguana|Animal|Puedo perder la cola y me vuelve a crecer|Me gusta el sol|Como hojas|Tengo una papada y cresta|Soy un lagarto grande y verde
El Tucán|tucan|Animal|Duermo metiendo la cabeza entre las plumas|Vivo en bosques tropicales|Como frutas|Tengo colores vivos|Mi pico es enorme y colorido
El Loro|loro;cotorra|Animal|Puedo vivir muchos años|Me gusta la fruta|Tengo plumas verdes en muchos casos|Tengo pico curvo|Repito lo que dicen
El Caracol|caracol|Animal|Tengo una lengua con miles de dientecitos|Dejo un rastro brillante|Me gusta la humedad|Llevo mi concha|Soy lentísimo y tengo cuernitos
La Ballena|ballena|Animal|Algunas de mi familia cantan|Viajo miles de kilómetros|Respiro aire|Lanzo un chorro por arriba|Soy el animal gigante del mar
El Tiburón|tiburon|Animal|Mi esqueleto es de cartílago|Cambio de dientes toda la vida|Huelo muy bien bajo el agua|Mi aleta asusta|Soy el pez de las películas de miedo en la playa
La Hormiga|hormiga|Animal|Puedo cargar muchas veces mi peso|Me comunico con olores|Vivo en colonias con una reina|Soy diminuta|Camino en fila y me gusta el azúcar
El Zancudo|zancudo;mosquito|Animal|Solo las hembras de mi especie pican|Pongo huevos en agua quieta|Zumbo en la oreja|Salgo cuando quieren dormir|Dejo ronchas
El Burro|burro;asno|Animal|Soy pariente del caballo|Cargo mucho peso|Tengo fama de terco|Tengo orejas largas|Digo ji ja
El Televisor|televisor;television;tele|Objeto|Antes era una caja muy pesada|Tengo control remoto|La familia se reúne frente a mí|Muestro novelas y partidos|Tengo pantalla
El Teléfono Celular|celular;telefono celular;movil|Objeto|Los primeros éramos grandes como ladrillos|Necesito cargarme|Vivo en los bolsillos|Tengo cámara|Sirvo para llamar y chatear
La Olla a Presión|olla a presion;olla pitadora;pitadora|Objeto|Cocino más rápido|Tengo un empaque de caucho|Vivo en la cocina|Ablando los fríjoles|Pito muy duro
El Control Remoto|control remoto;control|Objeto|Funciono con pilas|Me pierdo entre los cojines|Tengo muchos botones|Cambio de canal|Todos se pelean por mí
La Máquina de Coser|maquina de coser|Objeto|Hay versiones con pedal|Uso carretes|Tengo una aguja que sube y baja|Las abuelas me usaban para arreglar ropa|Uno telas con puntadas
La Hamaca|hamaca|Objeto|Soy muy usada en la Costa|Me cuelgan de dos puntos|Me mezo|Sirvo para la siesta|Soy una cama de tela colgada
La Piñata|pinata|Fiesta|Estoy colgada|Me golpean con un palo|Los niños cierran los ojos para pegarme|Me rompen en los cumpleaños|Boto dulces y juguetes
El Globo|globo|Fiesta|A veces tengo helio|Me amarran con un hilo|Me soplan para crecer|Adorno las fiestas|Si me pinchan exploto
La Cometa|cometa|Juego|Me hacen con varillas y papel o plástico|Tengo una cola|Necesito viento|Me sujetan con pita|En agosto lleno los cielos
El Trompo|trompo|Juego|Me enrollan una pita|Tengo punta de metal|Me lanzan al suelo|Doy vueltas|Soy el juguete de madera que baila
El Parqués|parques|Juego de mesa|Vengo de un juego de la India|Se juega con dados|Tengo cárcel y cielo|Cada quien tiene cuatro fichas|Si sacas pares sales de la cárcel
El Dominó|domino|Juego de mesa|Mis piezas tienen puntos|Somos veintiocho|Se arman hileras|Existe el doble seis|El que se queda sin fichas gana
La Lotería|loteria|Juego|Me venden en billetes por fracciones|Tengo sorteos|Muchos sueñan conmigo|Depende de la suerte|Si ganas el mayor te vuelves millonario
El Sol|sol|Naturaleza|Soy una estrella|Mi luz tarda unos ocho minutos en llegarte|Salgo por el oriente|Doy calor|No se me debe mirar directamente
La Luna|luna|Naturaleza|Muevo las mareas|Tengo cráteres|Cambio de forma cada noche|Me han visitado astronautas|Soy el satélite de la Tierra
El Arco Iris|arco iris;arcoiris|Naturaleza|Aparezco con sol y agua|Nunca se puede llegar a mi final|Tengo forma curva|Salgo después de llover|Tengo siete colores
El Volcán|volcan|Naturaleza|Puedo dormir siglos|Tengo un cráter|Colombia tiene uno llamado Galeras|Suelto ceniza|Boto lava`;

const quien_mayores = `Joe Arroyo|el joe|Música colombiana|Nací en Cartagena|Canté con la orquesta Fruko y sus Tesos|Hice famosa la canción "La rebelión"|Canté salsa y ritmos del Caribe|Me decían El Joe
Celia Cruz|celia|Música|Nací en La Habana|Canté con la Sonora Matancera|Usaba pelucas y vestidos muy coloridos|Gritaba ¡Azúcar!|Me llamaban la reina de la salsa
Lucho Herrera|herrera;el jardinerito|Deporte colombiano|Nací en Fusagasugá|Me decían El Jardinerito|Fui rey de la montaña en Europa|Gané la Vuelta a España en 1987|Soy un ciclista y me dicen Lucho
Tejo|el tejo;turmeque|Juego colombiano|Vengo de un juego muy antiguo llamado turmequé|Me juegan en canchas con greda|Se lanza un disco de metal|Cuando aciertas suena un estallido|Soy el deporte nacional de las mechas
Lucho Bermúdez|bermudez|Música colombiana|Nací en Carmen de Bolívar|Tocaba el clarinete|Dirigí grandes orquestas de baile|Compuse "Salsipuedes"|Llevé el porro y la cumbia a los salones elegantes
Rafael Escalona|escalona|Música colombiana|Nací en Patillal, Cesar|Contaba historias en mis canciones|Fui amigo de García Márquez|Soñé con hacer una casa en el aire|Carlos Vives me interpretó en televisión
Diomedes Díaz|diomedes|Música colombiana|Nací en La Guajira|Grabé con varios acordeoneros|Mandaba saludos en mis discos|Fui ídolo del vallenato|Me decían El Cacique de La Junta
Julio Jaramillo|jaramillo|Música|Nací en Guayaquil|Grabé muchísimos discos|Cantaba boleros y pasillos|Me recuerdan por "Nuestro juramento"|Me llamaban el Ruiseñor de América
Pedro Infante|infante|Cine y música|Nací en Mazatlán|Fui carpintero de joven|Morí en un accidente aéreo|Protagonicé "Nosotros los pobres"|Soy un ídolo del cine de oro mexicano que cantaba rancheras
Vicente Fernández|vicente fernandez;chente|Música|Nací en Jalisco|Cantaba con traje de charro|Tenía un bigote y un sombrero grande|Canté "Volver, volver"|Me decían Chente
Julio Iglesias|iglesias|Música|Jugué de arquero en el Real Madrid juvenil|Un accidente me alejó del fútbol|Canto baladas románticas|Soy español y muy bronceado|Mi hijo Enrique también canta
Elvis Presley|elvis;presley|Música|Nací en Misisipi|Actué en muchas películas|Movía mucho las caderas|Vivía en Graceland|Me llaman el Rey del rock and roll
Kid Pambelé|pambele;antonio cervantes|Deporte colombiano|Nací en San Basilio de Palenque|De niño lustraba zapatos|Fui campeón mundial en los años setenta|Peleaba con guantes|Me decían Kid y soy boxeador
Manuela Sáenz|manuela saenz;manuelita|Personaje histórico|Nací en Quito|Defendí la causa independentista|Ayudé a un líder a escapar por una ventana|Me llamaron la Libertadora del Libertador|Fui el gran amor de Bolívar
Juan Pablo II|juan pablo segundo|Personaje histórico|Nací en Polonia|Hablaba muchos idiomas|Visité Colombia en 1986|Viajé por todo el mundo|Fui Papa y luego santo
La Plancha de Carbón|plancha de carbon;plancha|Objeto antiguo|Pesaba mucho|Era de hierro|Me abrían por arriba|Me calentaban con brasas|Alisaba la ropa de la abuela
La Máquina de Escribir|maquina de escribir|Objeto antiguo|Usaba cinta entintada|Hacía mucho ruido|Sonaba una campanita|Tenía teclas|Conmigo se escribían cartas antes del computador
El Tocadiscos|tocadiscos;radiola|Objeto antiguo|Tengo una aguja delicada|Giro a distintas velocidades|Algunos me llaman radiola|Toco discos negros|Sueno con acetatos en las fiestas de diciembre
El Telegrama|telegrama|Objeto antiguo|Se cobraba por palabra|Me escribían sin adornos|Llevaba noticias urgentes|Me entregaba un mensajero|Soy pariente del telégrafo
La Radio|radio;radio antiguo|Objeto|Muchas familias me escuchaban juntas|Tengo perillas|Transmitía radionovelas|No tengo imagen|Sintonizan emisoras conmigo`;
const quien_medios = `El Pibe Valderrama|valderrama;carlos valderrama;el pibe;pibe|Fútbol colombiano|Nací en Santa Marta|Fui capitán de la Selección|Usaba el número 10|Tengo el pelo rubio y muy crespo|Me dicen El Pibe
René Higuita|higuita|Fútbol colombiano|Nací en Medellín|También hacía goles de tiro libre|Me salía mucho de mi área|Hice la jugada del escorpión|Fui un arquero apodado El Loco
Carlos Vives|vives|Música colombiana|Nací en Santa Marta|También fui actor de televisión|Interpreté a Escalona en una serie|Mezclé el vallenato con pop y rock|Canto "La tierra del olvido"
Gabriel García Márquez|garcia marquez;gabo|Literatura colombiana|Nací en Aracataca|Trabajé como periodista|Me gustaban las mariposas amarillas en mis historias|Gané el Premio Nobel|Escribí "Cien años de soledad" y me decían Gabo
Falcao García|falcao;radamel falcao|Fútbol colombiano|Nací en Santa Marta|Jugué en Argentina desde muy joven|Brillé en el Atlético de Madrid|Soy goleador histórico de la Selección|Me dicen El Tigre
Faustino Asprilla|asprilla;el tino|Fútbol colombiano|Nací en Tuluá|Jugué en Italia e Inglaterra|Celebraba con volteretas|Hice goles en el 5 a 0|Me dicen El Tino
Nairo Quintana|nairo;quintana|Deporte colombiano|Crecí en Boyacá|Ganaba subiendo montañas|Gané el Giro de Italia en 2014|Gané la Vuelta a España|Soy ciclista y me llamo Nairo
María Isabel Urrutia|urrutia|Deporte colombiano|Nací en el Valle del Cauca|Primero lancé bala y disco|Fui campeona en Sídney 2000|Levantaba pesas|Fui el primer oro olímpico de Colombia
Juan Pablo Montoya|montoya|Deporte colombiano|Nací en Bogotá|Gané las 500 millas de Indianápolis|Manejé para Williams y McLaren|Soy piloto de carreras|Corrí en Fórmula 1
Sofía Vergara|vergara|Televisión|Nací en Barranquilla|Empecé como modelo|Trabajé en una comedia estadounidense|Hice de Gloria en Modern Family|Soy la barranquillera famosa de Hollywood
Margarita Rosa de Francisco|margarita rosa|Televisión colombiana|Nací en Cali|Fui reina y presentadora|Presenté El Desafío|Fui Gaviota|Protagonicé Café, con aroma de mujer
Betty la Fea|betty;beatriz pinzon;betty la fea|Televisión colombiana|Mi papá se llama Hermes|Estudié economía|Trabajo en una empresa de moda|Uso frenillos y gafas|Soy la secretaria más famosa de Ecomoda
Chespirito|roberto gomez bolanos;gomez bolanos|Televisión|Estudié ingeniería|Escribía guiones|Mi apodo viene de Shakespeare|Actué de héroe vestido de rojo|Creé El Chavo del 8
Michael Jackson|jackson|Música|Empecé a cantar con mis hermanos|Usaba un guante blanco|Hice el paso lunar|Mi video de zombis es famosísimo|Me llaman el Rey del pop
Celine Dion|celine;dion|Música|Nací en Quebec|Canto en francés y en inglés|Gané Eurovisión representando a Suiza|Tengo una voz muy potente|Canté la canción de Titanic
Juan Gabriel|juanga;juan gabriel|Música|Crecí en Ciudad Juárez|Compuse cientos de canciones|Mis shows eran muy largos|Canté "Querida"|Me llamaban el Divo de Juárez
Gloria Estefan|estefan|Música|Nací en Cuba|Viví en Miami|Canté con Miami Sound Machine|Tengo un disco llamado Mi Tierra|Me llamo Gloria
Fanny Mikey|fanny mickey;mikey|Cultura colombiana|Nací en Argentina|Fui actriz|Fundé el Teatro Nacional|Impulsé el Festival Iberoamericano de Teatro|Me recordaban por mi pelo rojo y rizado
Fernando Botero|botero|Arte colombiano|Nací en Medellín|Doné muchas obras a museos|También hice esculturas|Pinté muchas frutas y personas voluminosas|Mis figuras son gordas
Mario Bros|mario;super mario|Videojuego|Aparecí rescatando a una dama de un gorila|Soy plomero|Tengo un hermano vestido de verde|Salto sobre tortugas|Uso gorra roja y bigote
Indiana Jones|indiana;indy|Cine|Soy profesor universitario|Le temo a las serpientes|Busqué el Arca perdida|Uso látigo|Uso sombrero de explorador
ET el extraterrestre|et;e t|Cine|Me gustan los dulces|Me escondo en un armario de juguetes|Mi dedo brilla|Volé en bicicleta con un niño|Quiero llamar a mi casa
Rocky Balboa|rocky|Cine|Entrené corriendo por Filadelfia|Golpeaba carne colgada|Subí unas escaleras famosas|Grité el nombre de Adrian|Soy el boxeador de Stallone`;
const quien_jovenes = `Shakira|shaki|Música colombiana|Nací en Barranquilla|Escribí canciones desde niña|Canté en un Mundial de fútbol|Mis caderas son famosas|Canto "Waka Waka"
James Rodríguez|james|Fútbol colombiano|Nací en Cúcuta|He jugado en Europa|Fui goleador de un Mundial|Metí un golazo de media volea contra Uruguay|Me llamo Ja... y me apellido Rodríguez
Mariana Pajón|pajon|Deporte colombiano|Nací en Medellín|Empecé a competir siendo muy niña|He ganado medallas de oro olímpicas|Corro con casco por pistas con saltos|Soy la reina del BMX
Karol G|karol g;la bichota|Música colombiana|Nací en Medellín|Canté en coros desde niña|Me pinté el pelo de colores|Canté "Provenza"|Me dicen La Bichota
Maluma|juan luis londono|Música colombiana|Nací en Medellín|Jugué fútbol de joven|Canté "Felices los 4"|Canté "Hawái"|Me apodan Pretty Boy
J Balvin|j balvin;balvin|Música colombiana|Nací en Medellín|Canté "Mi gente"|Me pinto el pelo de colores|Hago reguetón|Soy el paisa de la canción "Ay vamos"
Juanes|juan esteban aristizabal|Música colombiana|Nací en Medellín|Toqué en Ekhymosis|He ganado muchos Grammy Latinos|Canto "La camisa negra"|Mi nombre artístico junta Juan con parte de mi segundo nombre
Linda Caicedo|linda caicedo|Fútbol colombiano|Nací en el Valle del Cauca|Debuté muy joven en el América de Cali|He jugado en el Real Madrid|Hice un golazo a Alemania en un Mundial|Soy la joven estrella de la Selección femenina
Egan Bernal|egan|Deporte colombiano|Crecí en Zipaquirá|Empecé en ciclomontañismo|Gané el Tour de Francia|Gané el Giro de Italia|Fui el primer colombiano en vestir de amarillo al final en París
Luis Díaz|lucho diaz;luis diaz|Fútbol colombiano|Nací en Barrancas, La Guajira|Tengo orígenes wayúu|Jugué en el Junior|Jugué en el Porto y en el Liverpool|Me dicen Lucho y juego de extremo
Lionel Messi|messi|Fútbol|Nací en Rosario|Me fui a España de niño|He ganado muchos Balones de Oro|Gané el Mundial de 2022|Soy el argentino que jugó con el 10 en Barcelona
Cristiano Ronaldo|ronaldo;cr7|Fútbol|Nací en una isla portuguesa|Jugué en Manchester|Brillé en el Real Madrid|Celebro gritando ¡Siuu!|Me conocen como CR7
Harry Potter|harry|Cine y libros|Viví bajo una escalera|Hablo con serpientes|Vuelo en escoba jugando quidditch|Estudio en Hogwarts|Tengo una cicatriz de rayo
Shrek|ogro shrek|Cine|Me gusta estar solo|Me casé con una princesa|Mi mejor amigo es un burro|Vivo en un pantano|Soy un ogro verde
Elsa|reina elsa|Cine|Me educaron para esconder mis manos|Tengo una hermana pelirroja|Construí un castillo|Lanzo hielo|Soy la reina de Frozen
Olaf|muneco olaf|Cine|Sueño con el verano|Doy abrazos calientes|Se me puede caer la cabeza|Tengo nariz de zanahoria|Soy el muñeco de nieve de Frozen
Mirabel Madrigal|mirabel|Cine|Mi casa es mágica|Vivo en las montañas de Colombia|No recibí un don|Uso gafas verdes|Soy la protagonista de Encanto
Buzz Lightyear|lightyear|Cine|Al principio no sabía que era un juguete|Tengo alas que se despliegan|Vengo en una caja espacial|Digo "al infinito y más allá"|Soy el astronauta de Toy Story
Woody|vaquero woody|Cine|Mi dueño se llamaba Andy|Tengo una cuerda en la espalda|Uso sombrero|Tengo una estrella de alguacil|Soy el vaquero de Toy Story
Bob Esponja|bob esponja;sponge bob|Dibujos animados|Tengo un caracol de mascota|Cocino hamburguesas|Vivo en una piña|Soy amarillo y cuadrado|Vivo bajo el mar
Pikachu|pikachu|Videojuego y anime|No me gusta meterme en la pokébola|Mi entrenador se llama Ash|Tengo mejillas rojas|Lanzo rayos|Soy amarillo y digo mi nombre
Gokú|goku;son goku|Anime|De niño tenía cola|Como muchísimo|Lanzo un Kamehameha|Me vuelvo rubio cuando me transformo|Soy el protagonista de Dragon Ball
Peppa Pig|peppa;peppa cerdita|Dibujos animados|Tengo un hermanito llamado George|Mi papá usa gafas|Soy rosada|Me encanta saltar en charcos de barro|Soy una cerdita de televisión infantil`;

const trivGen = (txt, gen) => txt.split('\n').map(l => { const p = l.split('|'); p.gen = gen; return p; });
const quienGen = (txt, gen) => txt.split('\n').map(l => { const p = l.split('|'); return { r: p[0], alias: p[1].split(';'), cat: p[2], pistas: p.slice(3), gen }; });

module.exports = {
  palabras: [...faciles.map(w => ({ w, d: 'facil' })), ...medias.map(w => ({ w, d: 'medio' }))],
  acciones: acciones.map(w => ({ w, d: 'facil' })),
  frases,
  trivia: [...trivGen(trivia_base, 'todos'), ...trivGen(trivia_todos, 'todos'), ...trivGen(trivia_mayores, 'mayores'), ...trivGen(trivia_medios, 'medios'), ...trivGen(trivia_jovenes, 'jovenes')],
  quien: [...quienGen(quien_base, 'todos'), ...quienGen(quien_mayores, 'mayores'), ...quienGen(quien_medios, 'medios'), ...quienGen(quien_jovenes, 'jovenes')],
};
