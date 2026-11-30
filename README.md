# SkillsIA

Skills en Markdown para asistentes de IA. Cada carpeta contiene un `SKILL.md` que sirve como punto de entrada y recursos auxiliares cuando son necesarios.

## Skyboxes de Minecraft Bedrock

[Leer la skill skyboxs](skyboxs/SKILL.md).

Cubre cielos envolventes, cubemaps sin costuras, animación, seguimiento de cámara, comandos, multijugador y optimización del Resource Pack. Incluye una [guía para que la IA escriba el script completo del Behavior Pack](skyboxs/references/scripting.md), con conexión al manifiesto, persistencia, entidades, seguimiento y limpieza; además de un generador pequeño de geometría y un calculador de memoria. No contiene un pack instalable ni texturas finales.

### Uso con cualquier asistente

En un agente con soporte de skills, copia la carpeta `skyboxs` completa a su directorio de skills conforme a las instrucciones de ese agente. Para cualquier otro asistente, adjunta la carpeta o proporciona sus archivos y pide:

> Lee `skyboxs/SKILL.md` y las referencias que necesites. Crea un cielo personalizado para mi addon de Minecraft Bedrock. Usa el proyecto y las restricciones que te doy a continuación.

Ejemplo de encargo:

> Quiero un cielo oceánico azul, con corrientes ascendentes suaves y sin cortes, activable con `/sky oceano on`. Debe funcionar en gráficos normales con render de 12 chunks. Reutiliza el sistema del addon y mantén las fuentes y previews fuera del Resource Pack.

El asistente necesita acceso al proyecto para modificarlo. La lectura de una skill no le concede herramientas ni permisos adicionales. No requiere Codex, servicios de pago ni herramientas específicas de modelado.

### Herramienta opcional

Requiere Node.js 18 o posterior, sin instalar paquetes. Ejecutar desde `skyboxs`:

```sh
node scripts/skybox.mjs self-test
node scripts/skybox.mjs budget --tile 128 --frames 48 --columns 8
node scripts/skybox.mjs geometry --out ./sky.geo.json --id geometry.example.sky --radius 80 --tile 128 --max-scale 1 --camera-margin 48
```

El comando de geometría no sobrescribe archivos existentes. Genera únicamente el modelo: aún hay que crear textura, material, entidades, controladores y scripts. El presupuesto estima RGBA8, no FPS ni consumo real del motor.

### Publicación

Esta carpeta está preparada como contenido de repositorio; no se publicó automáticamente. No incluye imágenes pesadas, dependencias instaladas ni rutas privadas. Antes de publicarla, el propietario puede añadir la licencia que prefiera. No se presupone permiso para redistribuir recursos de Minecraft ni arte de terceros.
