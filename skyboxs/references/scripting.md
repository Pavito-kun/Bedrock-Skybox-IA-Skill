# Cómo crear el script completo del skybox

Lee este documento al construir o ampliar el sistema ejecutable del Behavior Pack. El resultado que debe producir la IA es código JavaScript completo adaptado a la versión del proyecto, no una explicación de lo que alguien tendría que programar después.

## 1. Conectar el módulo al pack

Inspecciona `manifest.json` y el archivo señalado por el módulo `script`. Si ya existe `scripts/main.js`, conserva sus importaciones y añade el módulo de cielos una sola vez, por ejemplo:

```js
import './customsky.js';
```

En un pack nuevo, crea el módulo de script con `type: "script"`, `language: "javascript"`, UUID único y `entry: "scripts/main.js"`. Declara la dependencia de `@minecraft/server` con una versión compatible comprobada y conecta BP/RP según el proyecto. No actualices una dependencia existente solo para poder copiar una API reciente.

Escribe los imports reales que utilice el módulo. Para un sistema con comandos personalizados suelen intervenir `world`, `system`, `CommandPermissionLevel`, `CustomCommandParamType` y `CustomCommandStatus`; comprueba sus nombres y disponibilidad. No dependas de `getVfxPlayers`, utilidades de música ni otros helpers de un addon ajeno: implementa la selección de espectadores o importa un helper que realmente exista en el proyecto.

## 2. Definir el catálogo y los contratos compartidos

Crea una única tabla de tipos que alimente comandos y controlador. Cada entrada identifica como mínimo:

- ID público del cielo y `entityId` de su entidad BP/RP.
- Distancia predeterminada, límites permitidos y distancia base de su geometría.
- Dimensiones admitidas y, si procede, duración o fase de su animación.

Centraliza también el nombre de la familia de entidades, propiedad de visibilidad, propiedad de distancia, eventos de heartbeat y claves de persistencia. Todos deben corresponder a JSON presentes en la entrega.

Define el alcance antes de programar: un tipo global con una entidad visual por espectador es distinto de una selección personal por jugador. La visibilidad por propietario sigue siendo necesaria en ambos casos si cada jugador tiene su propia cúpula.

## 3. Implementar persistencia y operaciones públicas

Implementa funciones completas equivalentes a las siguientes; los nombres son orientativos:

| Función | Contrato |
| --- | --- |
| `readSkyState()` | Lee y valida selección y distancias; devuelve valores predeterminados para datos ausentes |
| `writeSkyState(next)` | Persiste mediante propiedades dinámicas o scoreboard compatibles; informa errores |
| `setSkyState(type, enabled)` | Valida el tipo, guarda el cambio y solicita reconciliación de espectadores |
| `getSkyDistance(type)` | Devuelve un entero válido guardado o el valor predeterminado del tipo |
| `setSkyDistance(type, chunks)` | Valida rango y persiste; no respawnea entidades solo por cambiar escala |
| `resetSkyDistance(type)` | Recupera el valor predeterminado del tipo |

Guarda configuración, no referencias JavaScript a `Entity` o `Player`. Valida datos de versiones anteriores y contempla tipos eliminados del catálogo. Si almacenas un objeto JSON, captura errores de parseo y usa una versión de esquema cuando haya migraciones.

Apagar un tipo que no está activo no debe apagar el cielo actual. Si la escritura falla, no anuncies éxito ni dejes memoria y persistencia deliberadamente desincronizadas.

## 4. Registrar e implementar los comandos

En el evento de registro admitido por la versión, registra enums y el comando con namespace. Reutiliza el contrato del proyecto o el descrito en [runtime.md](runtime.md#comandos-y-distancia). Implementa cada rama, incluidos argumentos inválidos y consultas de distancia.

En callbacks de contexto restringido, valida los argumentos y programa las mutaciones con `system.run` cuando corresponda. Captura el ID del emisor antes de diferir y recupera al jugador si sigue conectado. Permite comandos desde consola si el alcance es global; no presupongas que todo origen contiene un jugador.

Devuelve el estado requerido por la API. Si el trabajo queda programado, distingue «solicitud aceptada» de «operación completada»; confirma el resultado después de guardar. Considera feedback privado para mundos que ocultan la salida normal de comandos. No envíes mensajes globales por cada actualización de seguimiento.

## 5. Crear el registro de espectadores

Usa un `Map` indexado por ID de jugador. Un registro puede contener:

```text
playerId, entity, dimensionId, skyType, lastAnchor,
appliedChunks, nextHeartbeatTick, retryAfterTick, failureCount
```

Implementa `ensureSkyForPlayer`, `updateSkyForPlayer` y `removeSkyForPlayer` o funciones equivalentes. La creación debe completar esta secuencia:

1. Comprobar selección activa, dimensión, elegibilidad y presupuesto disponible.
2. Retirar el ancla anterior si es inválida o pertenece a otro tipo/dimensión.
3. Crear la entidad del catálogo cerca del jugador, inicialmente oculta.
4. Aplicar distancia/escala y habilitar su visibilidad únicamente para el propietario mediante una API compatible.
5. Guardar ancla, tipo y próximos vencimientos solo cuando la preparación haya tenido éxito.

Si falla una propiedad u override tras crear la entidad, retírala y programa un reintento limitado. No dejes una entidad huérfana por cada intento. Consulta la validez de entidad con la sintaxis de la versión usada; no asumas si `isValid` es propiedad o método.

## 6. Escribir el bucle de reconciliación

Implementa un único intervalo de mantenimiento. En cada pasada:

1. Obtén jugadores conectados y selecciona espectadores elegibles.
2. Retira registros de desconectados y marca cambios de selección o dimensión.
3. Recorre candidatos con un cursor circular persistente para repartir trabajo.
4. Procesa altas, reanclajes, actualizaciones de propiedades y heartbeats con contadores globales independientes.
5. Si falta presupuesto, conserva el trabajo para la siguiente pasada; no reinicies siempre por el primer jugador.

Calcula la distancia al ancla con distancia al cuadrado. Reancla al superar el umbral o ante cambio de dimensión, manteniendo la rotación del ancla coherente con la animación de cámara. El movimiento fino y las UV pertenecen al RP; no teletransportes todas las entidades cada tick para fingir fluidez.

Ante saltos grandes, prioriza al espectador afectado o esconde temporalmente un cielo que ya no lo envuelve, según el contrato visual. No renderices desde un ancla obsoleta indefinidamente. Actualiza propiedades solo cuando el valor efectivo cambie.

El presupuesto también debe contemplar apagados y cambios masivos. Usa colas si retirar o sustituir todas las entidades en una sola llamada puede causar picos. La limpieza inicial por familia debe filtrarse al namespace y familia del sistema.

## 7. Completar recuperación y limpieza

Escribe las suscripciones y caminos de recuperación, no solo sus nombres:

- Al entrar o reaparecer: invalidar el registro anterior y reconciliar con la configuración guardada.
- Al salir: retirar entidad y referencias sin necesitar un objeto `Player` todavía válido.
- Al cambiar dimensión: retirar el ancla anterior antes de crear otra; puede detectarse mediante evento disponible o comparando dimensión en el bucle.
- Al apagar/cambiar tipo: retirar overrides propios y entidades antiguas de forma idempotente.
- Al reiniciar scripts: recuperar el estado persistido y limpiar las anclas antiguas cargadas de la familia propia antes de recrear.
- Para anclas descargadas o abandonadas: combinar comportamiento transitorio/caducidad compatible con heartbeat; no afirmar que una consulta de entidades cargadas elimina también las descargadas.

La limpieza debe tolerar entidades ya eliminadas. Diferencia esos casos esperados de errores de configuración, que sí necesitan un aviso útil. Limita la frecuencia de logs y reintentos. Calcula el plazo del heartbeat según población, frecuencia del intervalo y presupuesto, dejando margen.

## 8. Conectar la parte cliente completa

El JavaScript no sustituye los recursos. Entrega también:

- Propiedades BP sincronizadas que coincidan con las asignaciones del script.
- Eventos BP de mantenimiento/eliminación realmente definidos si el script los dispara.
- `part_visibility` enlazada a la propiedad de visibilidad.
- `pre_animation` y animación de cámara con padre sin escala y hueso hijo escalado.
- Escala `distanciaSolicitada / distanciaBase` coherente con el modelo.
- Render controller, material y textura referenciados y compatibles.

Evita importar el mismo módulo desde varios puntos de entrada que provoquen registros o intervalos duplicados. Comprueba que un reinicio no duplica el registro de comandos del sistema.

## 9. Verificar que la entrega está completa

Antes de dar el sistema por terminado:

- Comprueba sintaxis y tipos contra la dependencia exacta; resuelve todas las importaciones locales.
- Prueba activación, apagado, tipo desconocido, distancia fuera de rango, persistencia y reinicio.
- Prueba que `off` de un tipo inactivo no afecta a otro, y que cambiar distancia no crea otra entidad.
- Simula fallos durante creación/override, desconexión antes del callback diferido, cambio de dimensión y caducidad.
- Prueba reparto de presupuestos con muchos jugadores y limpieza sin anclas duplicadas.
- Verifica dentro de Minecraft cuando esté disponible; documenta por separado lo simulado y lo observado.

Entrega los archivos completos escritos en el proyecto, o su contenido completo con rutas relativas si no tienes acceso a archivos. No dejes `TODO`, elipsis, funciones vacías, imports inexistentes ni «aquí va tu lógica» en código necesario para funcionar. Las explicaciones acompañan al código, no lo sustituyen.
