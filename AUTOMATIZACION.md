# Procedimiento diario (lo ejecuta la tarea programada) — FORMATO v7 (desde el 18/12)

Objetivo: llegar a 20.000 vistas por video. El formato cartoon 3D (`engine3d/`, Partes 10 a 34) rindió ~370 vistas de promedio contra ~1.350 del formato dibujado de palitos (Partes 1 a 9), así que **se vuelve al estilo dibujado 2D** (`engine/beanie.py`, modo `v7`), mejorado con lo que funciona en las cuentas grandes del nicho (historias interactivas de zombis/terror con palitos donde los comentarios deciden): gancho en el primer segundo, dilema simple de sí/no, videos cortos y muchas "Parte 1". `engine3d/` queda archivado (no usar).

## Reglas del formato (obligatorias)
- **Duración: 25–35 s** (unas 70–90 palabras en 7–9 frases). Nada de relleno.
- **Cuadro 0 = gancho.** Sin portada. La primera frase es el dilema o la amenaza, en presente y segunda persona, de máximo 16 palabras, y termina con un giro o una pregunta ("Tres días sin luz en toda la ciudad. Y a las tres de la mañana… suena tu timbre."). `gancho_texto` = 2–4 palabras grandes que se ven desde el primer cuadro ("SUENA TU TIMBRE").
- **Giro temprano (segundos 3–6):** un dato que da vuelta lo anterior y obliga a seguir mirando ("Pero sin electricidad… los timbres no funcionan.").
- **Partes 2 en adelante:** la frase 2 resume en una línea lo anterior + lo que se eligió ("Decidiste no abrir. Pero la voz sigue ahí."), para que entienda alguien que llega nuevo. No usar la pantalla de "resultados".
- **Final:** escena `choice` con un dilema binario y claro (A = acción arriesgada, B = acción segura), con el cartel "COMENTA A O B". La pregunta final es corta ("¿Le abres la puerta?").
- **Series de 4 partes** (máximo 5). Las Parte 1 son las que más alcance tienen en el nicho: al terminar una serie, arrancar otra con un gancho nuevo. Planificar las 4 partes al crear la Parte 1 (anotarlo en ESTADO.md).
- **Historias originales** (no copiar argumentos, personajes ni escenas de otras cuentas). Temas que funcionan: alguien golpea/llama a la puerta, apagón, zombis, algo imita voces, encierro, encuentro en la noche, "no abras a nadie".
- **Personajes y escenarios** del motor 2D: `you` (vincha roja, mochila), `lucia`, `vecina`, `scientist`, `soldier`, `marta`, `zombie`, `zdoc`; escenas `door`, `door_bang`, `peephole` (con `peep_who`), `dark`, `window_night`, `window_day`, `tv`, `radio`, `kitchen`, `bath`, `stairs`, `street`, `street_side`, `signal`, `map`, `card`, `rooftop`, `hospital`, `heli`, `snow_walk`, `lab_*`, `choice`. Si hace falta un escenario o personaje nuevo, agregarlo en `engine/beanie.py` (funciones `bg`, `dynamic`, `figure`) con el mismo estilo de dibujo, y revisarlo con `p7` antes de renderizar.
- **Coherencia:** lo que dice la voz se ve en la escena; nadie atraviesa nada; los objetos que se sostienen van en la mano; el HUD (`hud: {"dia": N}`) coincide con la historia.
- **Voz:** Piper (narrador `es_MX-claude-high`, la que eligió el dueño); un personaje que habla usa `"voz": "otra"`. Sale de `engine3d/py/voice.py`, así que hay que correr `bash engine3d/setup.sh` (instala Piper) aunque no se use el motor 3D.

## Frecuencia
- **Plan gratis de Metricool (20 publicaciones por mes): 1 parte por día a las 12:00.**
- Si el dueño pasa Metricool a un plan pago (sin límite), **2 partes por día: 12:00 y 19:00** (ESTADO.md dice cuál rige). En ese caso, cada ejecución hace las 2 partes.

## 1. Preparar
- `git pull`; `bash engine/setup.sh` y `bash engine3d/setup.sh` (voz Piper).
- Leer `historia/ESTADO.md` y la carpeta de la última parte (`historia/<serie>/parteN/ep.json`).

## 2. Elegir qué ganó la votación anterior
Mirar los comentarios en Metricool si hay datos. Si no hay votos suficientes, usar la regla de predicción: lo más lógico para sobrevivir gana con 60–75%; un dilema parejo, 51–58%. No inventar cifras en la voz salvo que haya votos reales: decir "Decidiste…".

## 3. Escribir y renderizar
- Crear `historia/<serie>/parteN+1/ep.json` con `serie`, `parte`, `titulo`, `gancho_texto` y `beats` (cada beat: `scene`, `say`, cast, `hud`, `sfx`, `zoom`, etc.; copiar el estilo de `historia/apagon/parte1/ep.json`). `sfx` disponibles: boom, hit, groan, siren, rotor, static, water, heart, power, bell (con `bells`: [segundos]); golpes con `knocks`.
- Vista previa de cuadros: `cd engine && python3 -I beanie.py p7 ../historia/<serie>/parteN+1/ep.json <beat> <t> /tmp/x.png` (revisar el cuadro 0 del beat 0, uno del medio y el `choice`).
- Render (~1–2 min): `cd engine && python3 -I beanie.py v7 ../historia/<serie>/parteN+1/ep.json ../historia/<serie>/parteN+1/out.mp4`. Verificar duración 25–35 s y mirar 6 cuadros del video.

## 4. Subir y programar
- Copiar `historia/<serie>/parteN/out.mp4` a `videos/<serie>-parteN.mp4`, commit y push a `main`. Esperar al menos 3 minutos para que GitHub Pages lo publique. Si Metricool responde que la URL "is not publicly accessible", esperar 2 minutos más y reintentar (hasta 3 veces).
- URL pública: `https://sobrevivesai.github.io/sobrevivirias-media/videos/<serie>-parteN.mp4`
- Metricool `createScheduledPost`, blogId `8008179`:
  - Horario: ver "Frecuencia" arriba (12:00 y, si el plan lo permite, 19:00), timezone America/Argentina/Buenos_Aires. Si ya pasó la hora, programar 10 minutos después de ahora.
  - `providers: [{"network":"instagram"}]` (+ youtube y tiktok si están conectados, ver abajo), `instagramData: {"type":"REEL","showReelOnFeed":true,"isAiGenerated":true}`, `videoCoverMilliseconds: 400` (cuadro del gancho), `autoPublish: true`.
  - `firstCommentText`: "¿A o B? 👇 La mayoría decide la Parte N+1" (comentario fijado para que la gente vote).
  - Texto: 1ª línea = la PREGUNTA del gancho con PALABRAS CLAVE EN MAYÚSCULA (ej. "Suena tu TIMBRE en pleno APAGÓN… ¿le ABRES? 🚪"), luego ` <SERIE> · Parte N`; una línea de contexto; `👇 Comenta A o B. La mayoría decide la Parte N+1.`; 4–5 hashtags: #historiasinteractivas #tudecides #terror #animacion #<serie>.
- **TikTok:** si `getBrandSettings` muestra TikTok conectado, agregar `{"network":"tiktok"}` con `tiktokData: {"privacyOption":"PUBLIC_TO_EVERYONE","title":"<misma pregunta del gancho>","isAigc":true}`.
- **YouTube Shorts:** antes de programar, llamar a `getBrandSettings`. Si `networksData` incluye YouTube, agregar `{"network":"youtube"}` a `providers` en la misma publicación, con `youtubeData`: `{"title": "<la pregunta del gancho, hasta 80 caracteres, PALABRAS CLAVE EN MAYÚSCULA> #shorts", "type": "short", "privacy": "public", "madeForKids": false, "isAiGeneratedContent": false, "category": "FILM_ANIMATION", "tags": ["zombies", "supervivencia", "historias interactivas", "tú decides", "<serie>"]}`. Si YouTube no está conectado, publicar solo en Instagram.
- **Límite del plan gratis de Metricool: 20 publicaciones por mes.** Antes de programar, contar con `getScheduledPosts` (y el registro de ESTADO.md) cuántas van en el mes. Si se llegó al límite, NO programar: dejar el video listo en `videos/`, anotarlo en ESTADO.md como "pendiente de publicar" y avisar al dueño. No reintentar en bucle ante errores.

## 5. Cerrar
- Actualizar `historia/ESTADO.md`: última parte, resumen de lo que pasó, elección pendiente, hilos abiertos y registro de publicaciones. Commit y push.
- Enviar un resumen corto al dueño: qué parte se programó, a qué hora, quién ganó cada votación y cualquier problema.
