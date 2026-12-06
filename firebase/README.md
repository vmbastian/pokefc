# Firebase de Poké FC

Poké FC usa el proyecto **pokefc-37e0d** para las cuentas y el ranking de la Copa del día. El plan gratuito (Spark) alcanza de sobra.

## Qué está activado

- **Authentication** con Google. X y Discord entran con tokens propios que entrega el Worker de Cloudflare (`worker/auth.js`).
- **Dominios autorizados** `pokefc.com`, `www.pokefc.com` y `localhost` para probar.
- **Firestore** en `nam5`, con las reglas de `firestore.rules` de esta carpeta.
- **App web** cuya configuración está en `js/firebase-config.js`.

## Cambiar las reglas

En la consola entra a Firestore Database y luego a Reglas. Reemplaza todo por el contenido de `firestore.rules` y publica.

## Limpieza automática (TTL)

Las salas de duelo, los torneos LIVE y la cola llevan un campo `expira` y Firestore los borra solos cuando vence (normalmente dentro de las 24 horas siguientes). El TTL no borra subcolecciones, por eso los equipos y la clave de cada torneo tienen su propio `expira`.

| Grupo de colecciones | Vence | Se renueva con |
|---|---|---|
| `cola` | 10 minutos | el latido de quien espera |
| `salas` | 24 horas | cada revancha |
| `torneos` | 24 horas | el latido del anfitrión en la sala |
| `equipos` | 3 días | no se renueva |
| `privado` | 3 días | no se renueva |

Para activarlo, en la consola entra a Firestore Database y luego a Time-to-live (TTL). Crea una política por cada grupo de la tabla, con el campo `expira`. Los documentos creados antes de este cambio no tienen `expira` y hay que borrarlos a mano una vez.

## Partir desde cero

1. Crea un proyecto en https://console.firebase.google.com (Analytics no hace falta).
2. Activa Google en Authentication y agrega los dominios autorizados.
3. Crea Firestore en modo producción, pega las reglas y crea las políticas TTL.
4. Agrega una app web y copia su `firebaseConfig` en `js/firebase-config.js`.
5. Genera una cuenta de servicio y guárdala como secreto `FIREBASE_SA` en el Worker, para que X y Discord funcionen.
