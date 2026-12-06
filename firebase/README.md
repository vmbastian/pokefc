# Firebase de Poké FC

Poké FC usa el proyecto **pokefc-37e0d** para las cuentas y el ranking de la Copa del día. El plan gratuito (Spark) alcanza de sobra.

## Qué está activado

- **Authentication** con Google. X y Discord entran con tokens propios que entrega el Worker de Cloudflare (`worker/auth.js`).
- **Dominios autorizados** `pokefc.com`, `www.pokefc.com` y `localhost` para probar.
- **Firestore** en `nam5`, con las reglas de `firestore.rules` de esta carpeta.
- **App web** cuya configuración está en `js/firebase-config.js`.

## Cambiar las reglas

En la consola entra a Firestore Database y luego a Reglas. Reemplaza todo por el contenido de `firestore.rules` y publica.

## Limpieza de salas, torneos y cola

Las salas de duelo, los torneos LIVE y la cola llevan un campo `expira`.

| Colección | Vence | Se renueva con |
|---|---|---|
| `cola` | 10 minutos | el latido de quien espera |
| `salas` | 24 horas | cada revancha |
| `torneos` | 24 horas | el latido del anfitrión en la sala |
| `torneos/*/equipos` y `privado` | 3 días, o cuando vence su torneo | no se renueva |

El TTL de Firestore pide facturación activa y el proyecto está en el plan gratis, así que la limpieza la hacen los jugadores. Una vez por sesión, al abrir la cola o la lista de salas del Torneo LIVE, el juego borra hasta 10 documentos vencidos de cada tipo (`barrer()` en `js/nube.js`). Las reglas solo dejan borrar lo vencido. Los documentos antiguos sin `expira` cuentan como vencidos si se crearon hace más de 2 días (la cola, si no tiene latido hace una hora).

Si algún día el proyecto pasa al plan Blaze, se pueden crear políticas TTL con el campo `expira` en Firestore, Time-to-live (TTL), para `cola`, `salas`, `torneos`, `equipos` y `privado`. El barrido puede quedarse igual.

## Partir desde cero

1. Crea un proyecto en https://console.firebase.google.com (Analytics no hace falta).
2. Activa Google en Authentication y agrega los dominios autorizados.
3. Crea Firestore en modo producción y pega las reglas.
4. Agrega una app web y copia su `firebaseConfig` en `js/firebase-config.js`.
5. Genera una cuenta de servicio y guárdala como secreto `FIREBASE_SA` en el Worker, para que X y Discord funcionen.
