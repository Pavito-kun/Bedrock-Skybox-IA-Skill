---
name: skyboxs
description: Crea, anima, integra y optimiza skyboxes personalizados para Minecraft Bedrock, incluido el script completo del Behavior Pack con comandos, persistencia, seguimiento y limpieza. Úsala también para corregir costuras, tirones, visibilidad o peso de esos cielos.
---

# Skyboxes personalizados para Minecraft Bedrock

Construye un cielo envolvente que se vea continuo desde dentro, conserve la estética solicitada y tenga un coste razonable en descarga, memoria y multijugador. Esta skill es texto portable: cualquier asistente que pueda leer archivos puede seguirla; las herramientas concretas dependen de su entorno. No es una skill de shaders Java ni un addon instalable.

## Antes de construir

- Identifica el Behavior Pack (BP), Resource Pack (RP), instrucciones del proyecto, namespace, manifiestos, versión de Bedrock y dependencia de `@minecraft/server`. Modifica únicamente el addon solicitado.
- Reutiliza el sistema de cielos del proyecto cuando exista. Conserva sus identificadores, comandos, preferencias por jugador y migraciones. No reemplaces un sistema funcional para imponer esta plantilla.
- Obtén del contexto el estilo, movimiento, modo gráfico, dispositivos objetivo, render mínimo, alcance global/personal y presupuesto de descarga. Pregunta solo por decisiones que bloqueen el diseño; declara las demás suposiciones.
- Verifica las APIs contra los tipos de la dependencia instalada y las [fuentes oficiales](references/validation.md#fuentes). Una documentación web reciente no garantiza que una API exista en la versión del pack.

## Elegir la implementación

Para gráficos normales, una entidad decorativa con seis caras vistas desde dentro y un cubemap continuo es una base útil. El BP mantiene el ancla; el RP dibuja y anima. Un modelo esférico también sirve si tiene UV continuas y la cantidad de polígonos lo justifica. Una esfera segmentada con la misma textura repetida en cada panel produce cortes evidentes.

Este método decora el fondo. No promete iluminación global, reflejos físicos, sombras del terreno, detección automática de audio ni acceso a shaders arbitrarios. Si esos efectos son necesarios, explica qué parte se simula y qué requiere otra capacidad gráfica. No añadas fog para ocultar costuras ni cambies la hora/clima salvo que formen parte de lo pedido.

## Flujo de trabajo

1. **Prototipo estático:** genera una sola imagen panorámica o un campo direccional continuo. Conviértelo a las seis caras con una convención explícita. Lee [proyección y geometría](references/projection.md) antes de crear las UV. La herramienta [skybox.mjs](scripts/skybox.mjs) produce geometría y calcula presupuestos sin dependencias externas.
2. **Integración y script completo:** une BP, cliente, geometría, textura, material y render controller. Lee [integración y multijugador](references/runtime.md) y [cómo escribir el script completo](references/scripting.md). Implementa el JavaScript ejecutable, su entrada en el manifiesto y todas sus dependencias locales; no entregues solo geometría, pseudocódigo ni funciones pendientes. Comprueba que el cielo se ve desde dentro, no tapa el terreno cercano y responde a encender/apagar antes de multiplicar fotogramas.
3. **Arte y movimiento:** trabaja las nubes con masas grandes, detalle medio y bordes finos; conserva zonas de descanso visual. Para movimiento, deforma la dirección o el campo original y luego proyecta todas las caras en el mismo instante. Lee [animación y memoria](references/animation.md), especialmente el contrato de atlas y el diagnóstico de mosaicos. Un cielo animado debe conservar la continuidad espacial durante todo el ciclo; mostrar cuadros de distintas imágenes no cuenta como animación correcta.
4. **Cámara y alcance:** centra visualmente el cielo en la cámara mediante animación cliente; conserva cerca el ancla de red con trabajo limitado. Calcula el punto más lejano, no solo el centro de cada cara. Un parámetro de escala en chunks no cambia el render configurado por el jugador.
5. **Validación y entrega:** comprueba referencias, costuras espaciales y temporales, presupuestos, aislamiento entre jugadores y limpieza. Sigue la [matriz de comprobación](references/validation.md). Separa pruebas estáticas, previews externos y comprobación real en Minecraft.

## Restricciones que evitan regresiones

- Usa una fuente visual continua para las seis caras; no pidas seis ilustraciones independientes esperando que sus bordes coincidan.
- En cielos animados, muestra un único instante coherente en todas las caras. No proyectes la hoja completa de fotogramas sobre el modelo, no repitas cada fotograma por panel ni deslices las UV a través de caras/fotogramas vecinos. Si aparecen parches rectangulares, bandas estiradas o cambios bruscos en las esquinas, corrige proyección y selección del atlas antes de dar el cielo por terminado; consulta [el diagnóstico específico](references/animation.md#diagnosticar-un-cielo-que-se-ve-como-un-mosaico).
- Mantén el desplazamiento de cámara en un padre sin escala y el tamaño del cielo en un hijo. Verifica signos y ejes con vistas etiquetadas.
- Oculta por defecto las entidades de cielos personales y habilita su render solo para el propietario cuando la versión soporte esa función. Una entidad por jugador sin aislamiento produce cielos superpuestos.
- Mantén en el RP únicamente recursos necesarios en ejecución. Fuentes, atlas intermedios, previews, renders, herramientas y reportes van fuera de los packs.
- Conserva un formato de textura de ejecución por recurso salvo que dos variantes tengan consumidores distintos comprobados. No elimines PNG/TGA por extensión sin revisar referencias y material.
- No prometas compatibilidad con 12 chunks, fluidez a 100 jugadores o un límite de MB solo por una fórmula. Reporta lo medido y lo pendiente.

## Entrega esperada

Cuando el encargo sea crear un sistema de skyboxes, entrega también el script completo del BP, conectado al punto de entrada real del addon, junto con los JSON que consume. Incluye registro de comandos, catálogo de cielos, estado persistente, entidades por espectador, visibilidad, escala, seguimiento, recuperación y limpieza. Si ya existe ese sistema, intégralo y entrega únicamente los cambios necesarios. Una solicitud limitada al arte o la textura no requiere reescribir los scripts.

Indica archivos modificados, comandos disponibles, aspecto y movimiento, tamaño empaquetado y estimación de memoria de texturas. Incluye la versión objetivo y el alcance de las pruebas. Si no puedes ejecutar herramientas, entrega los archivos y pasos reproducibles, sin afirmar que se instalaron o probaron.
