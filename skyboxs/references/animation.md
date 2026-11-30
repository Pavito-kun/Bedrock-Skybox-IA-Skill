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

No confíes en el tamaño comprimido. Por ejemplo, 96 fotogramas con caras de 256 y una cuadrícula 8×12 producen 6144×6144: 144 MiB RGBA8 antes de mipmaps. Puede ser poco en disco y excesivo en GPU. Los mipmaps completos añaden aproximadamente un tercio; el consumo real depende del motor y formato interno.

Reduce primero resolución por cara, fotogramas o capas duplicadas. Separa fondo estático detallado y elementos animados cuando el ahorro compense el coste de otra capa. No produzcas automáticamente 96 fotogramas para un cielo casi inmóvil. Comprueba el máximo de dimensión de textura de los dispositivos objetivo.

## PNG, TGA y materiales

Inspecciona el material real. Algunos flujos basados en `entity_emissive` usan alfa para emisión; ese canal no debe interpretarse automáticamente como transparencia convencional. La combinación exacta se debe probar con el material y modo gráfico elegidos.

Si el recurso necesita RGB válido con alfa cero y el importador descarta ese RGB en PNG, un TGA compatible puede conservarlo. Eso no convierte TGA en requisito de todos los cielos. Comprueba TGA RLE en los clientes objetivo antes de usarlo como optimización. No conviertas alfa ni sustituyas el material sin revisar su semántica.

Mantén un único archivo activo por ruta lógica de textura. Guarda el PNG de preview fuera del RP si el juego consume TGA. Antes de borrar cualquier variante, busca consumidores en entidades, materiales, controladores, UI y generadores. La limpieza debe limitarse a archivos identificados como prescindibles.

Reporta por separado bytes de fuentes, RP, archivo exportado y estimación decodificada. Un límite de 30 MB debe aclarar qué se mide; procura cumplir la descarga solicitada sin trasladar un problema grande a la VRAM.
