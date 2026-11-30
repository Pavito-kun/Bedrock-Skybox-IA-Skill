# Proyección, UV y geometría

## Fuente continua

Un panorama equirectangular completo representa longitud 0–360° y latitud −90–90°, normalmente en relación 2:1 por fotograma. Una captura rectangular de un paisaje no es automáticamente un panorama esférico. Evita terreno, edificios y un sol duplicado si solo necesitas cielo.

Para cada píxel de cada cara, calcula su vector de visión `d`, normalízalo y muestrea una misma función de cielo `C(d, tiempo)`:

```text
longitude = atan2(d.z, d.x)
u = wrap(longitude / (2*pi), 0, 1)
v = 0.5 - asin(clamp(d.y, -1, 1)) / pi
```

Con interpolación bilineal, envuelve horizontalmente los índices y limita verticalmente. Diseña el panorama con continuidad izquierda/derecha y polos que no formen estrellas radiales o tapones. Si se usa ruido procedural, evaluarlo en 3D sobre `d` evita una costura longitudinal artificial.

## Convención incluida

`scripts/skybox.mjs` define seis planos interiores y una función `faceDirection(face,u,v)` con la misma convención de proyección. Orden de caras en una celda 3×2:

```text
0: Z−   1: X+   2: Z+
3: X−   4: Y−   5: Y+
```

Son ejes de la proyección auxiliar, no etiquetas garantizadas de los puntos cardinales en Bedrock. Su conversión de coordenadas al modelo refleja X e invierte las rotaciones X/Y. No mezcles esta función con un cubemap OpenGL, Unity o un exportador distinto sin una prueba de orientación.

Cada cara usa un cubo de profundidad cero con solo UV `south` y rotaciones documentadas en el script. Las unidades de modelo son 1/16 de bloque. Primero prueba una textura con número de cara, flecha hacia arriba y líneas que crucen bordes; luego cambia al arte final.

## Padding y filtrado

La geometría del helper reserva dos píxeles de borde por cara. Usa exactamente la transformación indicada por su reporte:

```text
u = (pixelX - 2) / (tile - 5)
v = (pixelY - 2) / (tile - 5)
```

También evalúa los píxeles fuera de 0–1: son continuidad direccional más allá de la cara, no un borde negro. Las UV empiezan en `2.5` y recorren `tile-5` unidades. La convención incluye centros de texel; cambiarla exige cambiar conjuntamente el reproyector y la geometría.

Revisa halos en las uniones a distintas resoluciones y niveles de filtrado. El padding ayuda, pero no garantiza que un atlas resista cualquier mipmap. No uses desenfoque intenso para esconder una costura; corrige orientación, muestreo, padding o iluminación por cara.

## Radio y descarte

Para un cubo centrado de semiextensión `R`, la esquina está a `sqrt(3)*R`. Como estimación conservadora de diseño:

```text
sqrt(3) * R * escala + margen_de_cámara < chunks_objetivo * 16
```

Ejemplo de partida: `R=80`, escala 1 y margen 24 dan unos 162.6 bloques, dentro de los 192 de 12 chunks. Esto no representa el algoritmo exacto del motor: quedan límites de tracking de entidades, fog, culling y diferencias entre dispositivos. Comprueba el resultado en juego.

`visible_bounds_width/height/offset` describen la caja para descarte, no agrandan el cielo. Deben contener geometría, escala máxima, rotación y desplazamiento permitido. Una caja pequeña hace desaparecer el cielo; una desmesurada reduce la eficacia del descarte.

El helper usa una caja esféricamente conservadora para permitir rotación. Su `maxScale` debe cubrir la mayor escala que deje configurar el comando. Si la cámara se separa más del margen declarado, reancla o documenta el límite; no escondas el fallo aumentando indefinidamente el radio.
