# LAMA Road Copilot — Ride Test v0.1

Prueba controlada para la rodada **Neiva → Villavicencio, jueves 13 de agosto de 2026**.

## Qué funciona en esta versión
- PWA instalable cuando se sirve por HTTPS o localhost.
- Apertura de la ruta en Google Maps y Waze.
- Briefing estructurado de prueba.
- Checklist persistente en el celular.
- Búsqueda contextual de gasolineras, restaurantes, talleres/montallantas, hospitales, hospedaje y turismo.
- Accesos a INVÍAS y ANI.
- Nota local de novedad vial, integrada al briefing.
- SOS experimental con geolocalización y Web Share.
- Retroalimentación de la rodada.
- Caché PWA para abrir la interfaz aun con conectividad limitada.

## Qué queda preparado para v0.2
- Google Routes API / cálculo de ruta estructurado.
- Google Places Search Along Route.
- Weather API por puntos y hora estimada de paso.
- Motor de reglas con niveles de prioridad.
- Briefing de IA alimentado solo con datos verificados.
- Estado vial automatizado desde fuentes oficiales cuando exista un mecanismo técnico confiable.

## Cómo probar localmente
Un Service Worker no funciona abriendo `index.html` con doble clic. Sirve la carpeta en localhost, por ejemplo:

```bash
python -m http.server 8080
```

Luego abre `http://localhost:8080`.

## Cómo compartir por enlace
Publicar la carpeta estática en un hosting HTTPS como GitHub Pages. La misma URL funciona en Android, iPhone y PC. En Android/Chrome aparecerá la opción de instalar la PWA cuando se cumplan los criterios del navegador.

## QR
Después de publicar, el QR debe codificar exactamente la URL pública. No se incluyó un QR falso con una URL temporal para evitar distribuir un enlace incorrecto.

## Seguridad
El SOS es una ayuda experimental y depende de permisos, GPS, conectividad y funciones del dispositivo. No sustituye los canales oficiales de emergencia ni garantiza detección o entrega de mensajes.
