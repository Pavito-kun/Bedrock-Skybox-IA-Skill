# Validación y diagnóstico

## Comprobaciones reproducibles

1. Parsear JSON y comprobar identificadores únicos, parejas BP/RP, dependencias, propiedades y todas las referencias locales de geometría, textura, material, animación y render controller.
2. Probar orientación con caras numeradas y flechas; revisar las doce aristas, ocho esquinas, cenit y nadir. Un render externo ayuda con UV; no prueba el material de Bedrock.
3. Comparar bordes adyacentes mediante sus vectores de visión, también durante la deformación. Revisar transición último/primer fotograma y conservar detalle en la compresión.
4. Ejecutar las pruebas matemáticas incluidas: `node scripts/skybox.mjs self-test`. Son pruebas de geometría, proyección y presupuesto, no de Minecraft.
5. Revisar un atlas pequeño, luego medir el definitivo: dimensiones, número de fotogramas, bytes de disco/exportación y estimación RGBA8. No distribuir fuentes ni previews en el RP.
6. En Minecraft, activar/apagar/cambiar cielo, reiniciar, cambiar dimensión, moverse, volar, teletransportarse y usar primera/tercera persona. Revisar Content Log con los IDs propios.
7. Comprobar el render mínimo solicitado (por ejemplo 12 chunks) y un render superior. Comprobar gráficos normales y otros modos solo si forman parte del objetivo. No usar fog para ocultar un problema de radio o culling.
8. Con dos clientes, verificar aislamiento de modelos y transición sin superposición. Una simulación de cien jugadores no demuestra FPS ni tráfico real a esa escala.
9. Para cielos animados, comprobar un ciclo completo y cambios de fila del atlas con fotogramas numerados. Las seis caras deben mostrar el mismo instante. Rechazar mosaicos accidentales, paneles repetidos, bandas estiradas y saltos espaciales; seguir el [diagnóstico de atlas](animation.md#diagnosticar-un-cielo-que-se-ve-como-un-mosaico). Una captura estática correcta no demuestra continuidad temporal.

## Fallos frecuentes

| Síntoma | Comprobación prioritaria |
| --- | --- |
| No aparece | Carga BP/RP, ID, material, caras interiores, propiedad visible, tracking y caja de culling |
| Solo se ve con mucho render | Distancia de esquinas, escala, fog, posición del ancla y visibilidad de entidad |
| Esquinas oscuras | Iluminación por cara/material, orientación y continuidad de muestreo |
| Líneas entre caras | UV, medio texel, padding y filtrado; luego continuidad de la fuente |
| Mosaico de cuadros de nubes distintos | Atlas entero visible, celda temporal incorrecta, escala UV duplicada, material sin transform UV o regiones repetidas |
| Se rompe al cambiar de fila del atlas | C/R/N, orden de empaquetado y cálculo entero de fila/columna |
| Se mueve a saltos | Seguimiento ligado a teleport de servidor; comprobar corrección cliente y umbral |
| Se mueve al escalar | Traslación de cámara heredando escala o pivot incorrecto |
| Caras se separan al animar | Deformación UV distinta por cara, relojes o fotogramas diferentes |
| Nubes estiradas arriba | Polos equirectangulares o textura repetida por segmentos |
| Otros ven varias cúpulas | Visibilidad por propietario, limpieza y cambio de tipo |
| Descarga o RAM excesiva | Fuentes empaquetadas, duplicados PNG/TGA, tamaño de atlas y capas |
| Se pierde tras reconectar | Estado persistido, creación al entrar, referencias inválidas y expiración |

## Entrega honesta

Usa etiquetas claras: `validado estáticamente`, `preview externo` y `probado en Minecraft <versión/modo>`. Si falta acceso al juego, entrega pasos de prueba pendientes. No marques como completo un objetivo de rendimiento solo porque se limita el número de operaciones.

## Fuentes

Consultadas al preparar la skill el 2026-11-30. Revisa la versión concreta del proyecto antes de copiar contratos:

- [Definición de entidad cliente, Microsoft](https://github.com/MicrosoftDocs/minecraft-creator/blob/main/creator/Reference/Content/EntityReference/Examples/ClientEntityDocumentation/ClientEntityDocumentationIntroduction.md): materiales, texturas, geometría y conexiones de render.
- [Funciones Molang, Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions): consultas de cámara y contexto de ejecución.
- [Player, Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/player?view=minecraft-bedrock-stable): overrides de propiedades por espectador y su limpieza.
- [Historial de Script API, Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/changelog): comprobar disponibilidad por versión.

Los valores de radio, separación de huesos, proyección, presupuestos y observaciones sobre atlas proceden de experiencia de implementación con Events VFX y razonamiento geométrico. Son puntos de partida, no garantías oficiales. La skill no incluye las texturas, música, capturas ni otros recursos artísticos del addon original.
