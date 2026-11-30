# Integración y multijugador

## Archivos y conexiones

| Lugar | Responsabilidad |
| --- | --- |
| BP `entities/*.json` | ID de entidad, propiedades sincronizadas, física desactivada y ciclo de vida |
| BP `scripts/*.js` | Catálogo, comandos, estado guardado y anclas por espectador |
| RP `entity/*.json` | Mismo ID, alias de geometría/textura/material, animaciones y render controller |
| RP `models/entity/*.geo.json` | Caras interiores, UV y límites de render |
| RP `render_controllers/*.json` | Visibilidad, textura, material y animación UV |
| RP `animations/*.json` | Seguimiento de cámara y movimiento continuo |
| RP `textures/` y `materials/` | Recursos realmente referenciados |

Preserva los UUID de packs existentes. Un pack nuevo necesita UUID propios, módulos y dependencia BP/RP correctos; una carpeta de pack no debe incluir manifiestos de otros packs anidados. No copies IDs de ejemplos o de otro addon.

## Entidad decorativa

Usa colisión cero, gravedad y empuje desactivados y sin IA de navegación. Incluye una familia propia para retirar solo las entidades de este sistema. Para cielos personales, define una propiedad booleana sincronizada como `example:visible`, con valor inicial `false`, y enlázala a `part_visibility` del render controller.

Si la dependencia admite `Player.setPropertyOverrideForEntity`, activa esa propiedad únicamente en el cliente del propietario. Limpia overrides al eliminar o sustituir el cielo. Esto controla visibilidad; no significa que la entidad deje de replicarse a los otros clientes. Sin esa capacidad, adopta una arquitectura global compartida explícita o una alternativa validada; no simules aislamiento por proximidad.

Verifica los tipos literales de las propiedades. En formatos que lo exijan, una propiedad `float` debe escribirse como `1.0`, no `1`; algunos serializadores convierten ambos a `1`. La propiedad debe cargar correctamente antes de que un script intente asignarla.

## Seguimiento fluido

Separación recomendada:

```text
entidad de red cercana al jugador
└── sky_anchor: traslación hacia la cámara, sin escala
    └── sky: escala del cielo y rotación artística
```

El servidor solo reancla al superar un umbral o cambiar dimensión. El cliente corrige cada fotograma el desplazamiento entre ancla y cámara. En una implementación con la convención de geometría incluida se usaron:

```text
D = min(query.distance_from_camera, margen_en_bloques) * 16
pitch = query.rotation_to_camera(0)
yaw   = query.rotation_to_camera(1)

sky_anchor.position = [
 -math.sin(yaw) * math.cos(pitch) * D,
 -math.sin(pitch) * D,
 -math.cos(yaw) * math.cos(pitch) * D
]
```

Son expresiones Molang: sus funciones trigonométricas trabajan en grados. Usa variables calculadas en `pre_animation`, guarda el resultado y aplícalo en la animación del hueso. Estas fórmulas dependen de los ejes del modelo: comprueba desplazamientos ±X, ±Y, ±Z y primera/tercera persona. La rotación artística debe quedar independiente de la orientación de la mirada.

Un umbral de reanclaje de 24 bloques y una corrección limitada a 48 fueron valores de partida de un proyecto, no límites universales. Considera velocidad máxima y retraso del presupuesto: teletransportes y cámaras cinematográficas pueden excederlos. No crees una segunda cúpula visible durante una sustitución.

## Carga y limpieza

- Presupuesta globalmente spawns, reanclajes, cambios de propiedades y heartbeats. Reparte por turnos para no dejar siempre al final a los mismos jugadores.
- Envía propiedades solo cuando cambien; anima textura, rotación y deformación en cliente. No envíes un fotograma por tick desde JavaScript.
- Prefiere registros de entidades propias en memoria. Reserva búsquedas por familia para recuperación, reinicio y limpieza, no una consulta mundial por jugador en cada tick.
- Maneja salida, muerte/reaparición, cambio de dimensión, cambio de cielo, apagado y reinicio. Incluye caducidad de anclas abandonadas si procede. Su plazo debe superar la peor demora de la cola de heartbeats.
- Reintenta errores transitorios con espera limitada y avisos moderados. No ocultes fallos de creación de entidad, propiedades o texturas tras `catch {}` permanente.
- Simula 100 o más espectadores, tanto agrupados como separados, y cuenta operaciones por tick. Mide además clientes reales: esconder 99 modelos no equivale a eliminar su coste de red.

## Comandos y distancia

Contrato posible, adaptable a los comandos existentes:

```text
/sky <tipo> on
/sky <tipo> off
/sky <tipo> distancia <chunks>
/sky <tipo> restablecer
```

Registra el comando con namespace, por ejemplo `example:sky`, y documenta el nombre completo cuando el alias corto no esté disponible o tenga conflicto. Verifica registro en startup, permisos y ejecución diferida de mutaciones según la versión de Script API.

Define si `on` afecta a todos o al emisor, persiste por tipo la distancia y valida enteros/rango. Apagar un tipo inactivo no debe apagar otro activo. Cambiar distancia actualiza las entidades existentes sin respawnear todo el sistema.

La distancia es una escala geométrica calculada respecto al tamaño base. No escribe la configuración gráfica del cliente. No prometas un cielo configurado a 20 chunks para un cliente con 12 sin comprobarlo. Si se necesita fog, que sea una opción explícita y con limpieza de su propia capa; no elimines capas ajenas.
