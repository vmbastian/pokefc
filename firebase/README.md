# Firebase de Poké FC

Poké FC usa el proyecto **pokefc-37e0d** para las cuentas y el ranking de la Copa del día. El plan gratuito (Spark) alcanza de sobra.

## Qué está activado

- **Authentication** con Google. X y Discord entran con tokens propios que entrega el Worker de Cloudflare (`worker/auth.js`).
- **Dominios autorizados** `pokefc.com`, `www.pokefc.com` y `localhost` para probar.
- **Firestore** en `nam5`, con las reglas de `firestore.rules` de esta carpeta.
- **App web** cuya configuración está en `docs/js/firebase-config.js`.

## Cambiar las reglas

En la consola entra a Firestore Database y luego a Reglas. Reemplaza todo por el contenido de `firestore.rules` y publica.

## Partir desde cero

1. Crea un proyecto en https://console.firebase.google.com (Analytics no hace falta).
2. Activa Google en Authentication y agrega los dominios autorizados.
3. Crea Firestore en modo producción y pega las reglas.
4. Agrega una app web y copia su `firebaseConfig` en `docs/js/firebase-config.js`.
5. Genera una cuenta de servicio y guárdala como secreto `FIREBASE_SA` en el Worker, para que X y Discord funcionen.
