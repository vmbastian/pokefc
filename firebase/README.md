# Firebase de Poké FC

Poké FC usa el proyecto **pokefc-37e0d** para las cuentas y el ranking de la Copa del día. El plan gratuito (Spark) alcanza de sobra.

## Qué está activado

- **Authentication** con Google. X y Discord entran con tokens propios que entrega el Worker de Cloudflare (`worker/auth.js`).
- **Dominios autorizados** `pokefc.com`, `www.pokefc.com` y `localhost` para probar.
- **Firestore** en `nam5`, con las reglas de `firestore.rules` de esta carpeta.
- **App web** cuya configuración está en `docs/js/firebase-config.js`.

## Cambiar las reglas

En la consola entra a Firestore Database y luego a Reglas. Reemplaza todo por el contenido de `firestore.rules` y publica.

## Limpieza de salas, torneos y cola

Las salas de duelo, los torneos LIVE y la cola llevan un campo `expira`.

| Colección | Vence | Se renueva con |
|---|---|---|
| `cola` y `colaRanked` | 10 minutos | el latido de quien espera |
| `salas` | 2 horas | cada equipo subido y cada revancha |
| `torneos` en espera | 30 minutos | el latido del anfitrión |
| `torneos` jugando | 3 horas desde que empieza | no se renueva |
| `torneos` terminados | 20 minutos después de la tabla final | no se renueva |
| `torneos` cerrados por el anfitrión | al tiro | no se renueva |
| `torneos/*/equipos` y `privado` | se borran con su torneo | no se renueva |

El TTL de Firestore pide facturación activa y el proyecto está en el plan gratis, así que la limpieza la hace el Worker de Cloudflare (`limpiarVencidos` en `worker/auth.js`). Con el activador cron `*/10 * * * *` corre cada 10 minutos y, con la cuenta de servicio `FIREBASE_SA`, borra lo vencido junto con los equipos y la clave de cada torneo. Los documentos antiguos sin `expira` cuentan como vencidos si se crearon hace más de 6 horas (la cola, si no tiene latido hace una hora). Las reglas no cambian.

Si algún día el proyecto pasa al plan Blaze, se pueden crear políticas TTL con el campo `expira` para `cola`, `salas`, `torneos`, `equipos` y `privado`, y quitar el cron.

## Partir desde cero

1. Crea un proyecto en https://console.firebase.google.com (Analytics no hace falta).
2. Activa Google en Authentication y agrega los dominios autorizados.
3. Crea Firestore en modo producción y pega las reglas.
4. Agrega una app web y copia su `firebaseConfig` en `docs/js/firebase-config.js`.
5. Genera una cuenta de servicio y guárdala como secreto `FIREBASE_SA` en el Worker, para que X y Discord funcionen.

## Estadísticas de balance

`estadisticas/{AAAA-MM-DD}_{0..3}` junta por día cuántas veces se ofrece y se elige cada Pokémon en el draft, sus partidos y goles, y en el arco sus partidos, atajadas y goles recibidos. Cada navegador junta lo suyo y cada 3 partidos (o 15 minutos) lo manda al Worker (`POST https://auth.pokefc.com/estadisticas`). El Worker bota los datos imposibles, limita a 30 envíos por IP por hora y suma con `increment` en uno de 4 documentos al azar. Las reglas no dejan escribir desde el navegador. No vence. Se ve en pokefc.com/stats.
