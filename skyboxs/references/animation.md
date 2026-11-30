# Animación, aspecto y memoria

## Nubes y profundidad

Combina una distribución amplia de masas, detalles intermedios y pequeñas variaciones en los bordes. Usa contraste y oclusión pintada para sugerir volumen, conservando áreas claras. Aumentar resolución de una fuente borrosa solo hace más pesado el desenfoque.

Para capas visuales, empieza componiéndolas en una textura. Añade geometría transparente adicional solo cuando el paralaje lo justifique y después de medir overdraw. El cielo sigue siendo una superficie distante: profundidad aparente no implica nubes volumétricas físicas.

## Bucle y fluidez

- Define duración y frecuencia de cambio de fotogramas por separado. `N/FPS` es la duración del bucle. Más FPS con el mismo N también acelera el ciclo.
- Un atlas de 24 imágenes por segundo cambia 24 veces aunque el cliente dibuje a 60 FPS. No lo describas como interpolación de imágenes. Rotación/traslación Molang continua puede suavizar el conjunto; blending real requiere material o capas compatibles y tiene coste.
- Para cerrar el bucle, calcula fases periódicas `sin(2*pi*t/T)` y `cos(2*pi*t/T)` o un campo de ruido periódico. Evita un reinicio visible del desplazamiento.
- El reloj de vida de cada entidad puede iniciar fases distintas entre jugadores. Si el evento requiere sincronización, define un origen de fase común y una forma de sincronizarlo compatible con las propiedades disponibles.

## Viento, ondas y movimiento vertical

Deforma la dirección normalizada antes de proyectar las seis caras. Para viento, usa un campo de desplazamiento suave tangente a la esfera; aplica la misma función a todos los bordes y vuelve a normalizar. Desplazar UV de cada cara de forma independiente abre las costuras.

Para una onda desde un ojo o foco de dirección unitaria `c`:

```text
theta = acos(clamp(dot(d,c), -1, 1))
wave = envelope(theta,time) * sin(frequency*theta - speed*time)
```

Modula con ella luz y/o desplaza el muestreo en una dirección tangente. Evita normalizar vectores nulos en el centro y la antípoda. La envolvente debe desaparecer suavemente antes de reiniciar una onda. Usa radianes en JavaScript; adapta las unidades si trasladas la fórmula a Molang.

Para un océano ascendente, anima estructuras del campo vertical y no solo el giro del cubo: corrientes, caústicas y haces pintados desde arriba. Verifica el signo en cámara. Sincroniza las seis caras y revisa el cenit para que no aparezca un remolino no solicitado.

## Atlas de fotogramas

Si cada fotograma es un cubemap 3×2 de caras `tile×tile`, N fotogramas distribuidos en C columnas y R filas necesitan:

```text
R = ceil(N/C)
width  = 3 * tile * C
height = 2 * tile * R
RGBA8_decodificado = width * height * 4
frame = floor(tiempo * fps) % N
offset = [(frame % C)/C, floor(frame/C)/R]
scale = [1/C, 1/R]
```

Rellena las celdas sobrantes y evita seleccionarlas. Configura la geometría con dimensiones de UN fotograma y aplica escala/offset UV del atlas completo en el render controller correspondiente. Verifica que el material concreto permite esa animación UV.

### Contrato entre generador, geometría y controlador

No confundas **cara**, **fotograma** y **atlas**. Una cara es una de las seis vistas; un fotograma contiene las seis vistas del mismo instante; el atlas contiene varios fotogramas completos. Para el esquema de esta skill, primero monta cada cubemap 3×2 y después distribuye esos cubemaps en C×R celdas. No agrupes todos los tiempos de una cara antes de la siguiente usando el mismo controlador: esa disposición requiere otras UV.

Guarda junto a las fuentes un descriptor con `tile`, orden/orientación de caras, padding, `frames`, `columns`, `rows`, `fps`, dimensiones del atlas y dimensiones de un fotograma. Generador y controlador deben derivar sus valores del mismo descriptor. No conserves columnas, filas o número de frames del cielo anterior al cambiar de textura.

La relación que debe cumplir el muestreo es:

```text
frameWidth  = 3 * tile
frameHeight = 2 * tile
frameU = geometryPixelU / frameWidth
frameV = geometryPixelV / frameHeight
column = frame % C
row = floor(frame / C)
atlasU = (frameU + column) / C
atlasV = (frameV + row) / R
```

`geometryPixelU/V` ya seleccionan la cara y su padding dentro del cubemap. En esta convención, `texture_width/height` de la geometría corresponden a un fotograma, no al atlas entero. La escala del atlas se aplica una sola vez: normalizar previamente por el atlas y luego volver a dividir por C/R seleccionaría una región incorrecta.

Ejemplo: caras de 128, 48 fotogramas y 8 columnas dan un fotograma de 384×256 y un atlas de 3072×1536, con 6 filas. En el fotograma 9, la celda es columna 1, fila 1: offset `(1/8,1/6)` y escala `(1/8,1/6)`. Las seis caras deben seleccionar esa misma celda.

Comprueba en el material de destino que el transform UV se aplica realmente. Declarar `uv_anim` sin una ruta de material compatible puede dejar visible la hoja completa. Si usas otro diseño de atlas o dimensiones de geometría, deriva su transformación completa y pruébala; no mezcles dos convenciones.

### Diagnosticar un cielo que se ve como un mosaico

Un cielo con parches rectangulares de nubes diferentes, techo estirado, bandas o discontinuidades grandes entre paneles es un resultado defectuoso salvo que el usuario pida explícitamente un collage. Una captura demuestra el defecto visual, pero no distingue por sí sola entre atlas mal seleccionado, proyección incorrecta, UV repetidas, material incompatible o geometría superpuesta. Inspecciona esos archivos antes de afirmar la causa.

Diagnostica en este orden, dejando los recursos de prueba fuera del RP de entrega:

1. **Desactiva el movimiento y usa un cubemap de un solo fotograma**, sin escala de atlas. Si persisten los cortes, arregla la fuente, orientación de caras, UV o geometría. No compenses una proyección incorrecta con más FPS.
2. **Prueba la selección del atlas con índices visibles.** Crea pocos fotogramas de diagnóstico: cada uno con un color dominante distinto y el mismo número en sus seis caras. Congela la selección en el primero, en el último y a ambos lados de un cambio de fila. Nunca deben verse números de distintos fotogramas simultáneamente.
3. **Verifica el controlador y material activos.** Revisa la ruta real de textura y sus dimensiones, el alias del material, los valores C/R/N y el orden de transformaciones. Confirma que no se dibuja el atlas completo ni se está leyendo una textura antigua con el layout nuevo.
4. **Vuelve al arte con un frame congelado.** Comprueba las doce aristas, las esquinas y los polos. No asignes el panorama entero a cada cara ni la misma región UV a todos los segmentos de una esfera.
5. **Reactiva la selección temporal.** Todas las caras comparten frame y fase. Comprueba un ciclo completo y el salto de una fila del atlas a otra; un offset fraccional que atraviesa celdas mezcla imágenes, no interpola fotogramas.
6. **Reactiva deformaciones por separado.** Viento, ondas y flujo se calculan sobre una dirección continua antes de reproyectar. No añadas un desplazamiento UV libre sobre el atlas empaquetado: termina entrando en otra cara o fotograma. Para una deriva simple, considera rotar suavemente el modelo completo, con sus caras unidas, si ese movimiento cumple el encargo.

No disimules estos defectos con fog, blur, más subdivisiones o textura más grande. Conserva la animación solicitada al corregirlos: el frame estático es una herramienta de diagnóstico, no el reemplazo final de un cielo animado.

No confíes en el tamaño comprimido. Por ejemplo, 96 fotogramas con caras de 256 y una cuadrícula 8×12 producen 6144×6144: 144 MiB RGBA8 antes de mipmaps. Puede ser poco en disco y excesivo en GPU. Los mipmaps completos añaden aproximadamente un tercio; el consumo real depende del motor y formato interno.

Reduce primero resolución por cara, fotogramas o capas duplicadas. Separa fondo estático detallado y elementos animados cuando el ahorro compense el coste de otra capa. No produzcas automáticamente 96 fotogramas para un cielo casi inmóvil. Comprueba el máximo de dimensión de textura de los dispositivos objetivo.

## PNG, TGA y materiales

Inspecciona el material real. Algunos flujos basados en `entity_emissive` usan alfa para emisión; ese canal no debe interpretarse automáticamente como transparencia convencional. La combinación exacta se debe probar con el material y modo gráfico elegidos.

Si el recurso necesita RGB válido con alfa cero y el importador descarta ese RGB en PNG, un TGA compatible puede conservarlo. Eso no convierte TGA en requisito de todos los cielos. Comprueba TGA RLE en los clientes objetivo antes de usarlo como optimización. No conviertas alfa ni sustituyas el material sin revisar su semántica.

Mantén un único archivo activo por ruta lógica de textura. Guarda el PNG de preview fuera del RP si el juego consume TGA. Antes de borrar cualquier variante, busca consumidores en entidades, materiales, controladores, UI y generadores. La limpieza debe limitarse a archivos identificados como prescindibles.

Reporta por separado bytes de fuentes, RP, archivo exportado y estimación decodificada. Un límite de 30 MB debe aclarar qué se mide; procura cumplir la descarga solicitada sin trasladar un problema grande a la VRAM.
