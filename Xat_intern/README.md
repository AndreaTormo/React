# Conecta — chat interno en tiempo real

Aplicación de mensajería privada 1 a 1 para equipos, con React/Vite en el cliente y Node.js/Express, Socket.IO y MongoDB en el servidor.

## Requisitos

- Node.js 20 o superior y npm.
- MongoDB local 6+ o una base de datos en MongoDB Atlas.
- Dos terminales para ejecutar cliente y servidor.

## Estructura del proyecto

```text
Xat_intern/
├── README.md
├── frontend/
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── styles.css
│       ├── components/
│       │   ├── AdminRoute.jsx
│       │   ├── MessageInput.jsx
│       │   ├── MessageList.jsx
│       │   ├── Navbar.jsx
│       │   ├── NotFound.jsx
│       │   ├── ProtectedRoute.jsx
│       │   └── Users.jsx
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── hooks/
│       │   └── useAuth.js
│       ├── pages/
│       │   ├── Admin.jsx
│       │   ├── Chat.jsx
│       │   ├── Login.jsx
│       │   ├── NotFound.jsx
│       │   └── Register.jsx
│       ├── reducers/
│       │   └── chatReducer.js
│       ├── services/
│       │   ├── api.js
│       │   └── socket.js
│       └── utils/
│           └── date.js
└── backend/
    ├── .env.example
    ├── .gitignore
    ├── package-lock.json
    ├── package.json
    └── src/
        ├── app.js
        ├── index.js
        ├── seed.js
        ├── config/
        │   └── db.js
        ├── controllers/
        │   ├── adminController.js
        │   ├── authController.js
        │   ├── messageController.js
        │   └── userController.js
        ├── middleware/
        │   ├── auth.js
        │   ├── errorHandler.js
        │   └── isAdmin.js
        ├── models/
        │   ├── Message.js
        │   └── User.js
        ├── routes/
        │   ├── adminRoutes.js
        │   ├── authRoutes.js
        │   ├── messageRoutes.js
        │   └── userRoutes.js
        ├── sockets/
        │   └── chatSocket.js
        └── utils/
            ├── asyncHandler.js
            └── jwt.js
```

## Instalación

Desde la carpeta `Xat_intern`, instala las dependencias de ambos proyectos en terminales separadas:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

En otra terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

Edita las variables de `backend/.env` y `frontend/.env` si utilizas direcciones distintas de las locales. Los archivos `.env` son locales y están ignorados por Git.

### Variables del servidor

| Variable | Descripción | Valor local |
|---|---|---|
| `PORT` | Puerto HTTP y Socket.IO | `4000` |
| `MONGO_URI` | URI de conexión a MongoDB | `mongodb://127.0.0.1:27017/xat_intern` |
| `JWT_SECRET` | Secreto privado para firmar tokens (mínimo 32 caracteres) | Generar un valor aleatorio |
| `JWT_EXPIRES_IN` | Vigencia del JWT | `7d` |
| `CLIENT_URL` | Origen permitido por CORS (se admiten varios separados por coma) | `http://localhost:5173` |

`JWT_SECRET` no puede quedar vacío ni usar el valor de ejemplo. Puedes generar un secreto con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y copiar el resultado a `backend/.env`.

Si abres el frontend desde una dirección distinta, añade a `CLIENT_URL` el origen exacto que muestra el navegador (protocolo, host y puerto). Por ejemplo:

```env
CLIENT_URL=http://localhost:5173,http://172.28.64.1:5173
```

No uses `*`: autoriza solo los orígenes que necesites. Si la IP cambia, actualiza el valor y reinicia el backend para que cargue la configuración nueva.

El mensaje «No se pudo conectar con el servidor» también puede aparecer si el backend no está escuchando, no solo por CORS. Comprueba `http://localhost:4000/api/health` y confirma que responde `{"status":"ok"}`. El backend espera a que MongoDB conecte antes de escuchar; si la comprobación falla, revisa los mensajes de arranque y que MongoDB y `JWT_SECRET` estén configurados.

### Variables del cliente

| Variable | Descripción | Valor local |
|---|---|---|
| `VITE_API_URL` | URL base de la API REST (Vite la reenvía al backend) | `/api` |

Vite también reenvía Socket.IO al backend. El navegador usa el mismo origen para API y socket; así la cookie de sesión funciona aunque abras Vite desde una IP local.

## Iniciar MongoDB

### MongoDB local

Instala MongoDB Community Server y arranca el servicio de MongoDB desde sus servicios del sistema o con el comando correspondiente a tu instalación. Verifica que escucha en `127.0.0.1:27017`. La base `xat_intern` y sus colecciones se crean al ejecutar el seed o al registrar el primer usuario.

### MongoDB Atlas

1. Crea un clúster en MongoDB Atlas y un usuario de base de datos.
2. Autoriza la IP desde la que ejecutarás la aplicación.
3. Copia la URI de conexión del clúster.
4. Ponla en `MONGO_URI` en `backend/.env`, reemplazando usuario, contraseña y nombre de base. Codifica los caracteres especiales de la contraseña en formato URL.

## Seed de demostración

Con MongoDB disponible y `backend/.env` configurado:

Antes de ejecutar el seed, configura `SEED_ADMIN_PASSWORD`, `SEED_ANA_PASSWORD` y `SEED_LUIS_PASSWORD` en `backend/.env`, cada una con una contraseña distinta de 12 a 72 caracteres.

```powershell
cd backend
npm run seed
```

El seed crea o actualiza estas cuentas de demostración:

| Rol | Email |
|---|---|
| Administrador | `admin@empresa.test` |
| Usuario | `ana@empresa.test` |
| Usuario | `luis@empresa.test` |

No hay contraseñas predeterminadas y el seed nunca las imprime; se guardan como hashes bcrypt. El seed actualiza las contraseñas de estas cuentas en cada ejecución. No compartas ni subas `backend/.env`.

## Arrancar servidor y cliente

Terminal 1:

```powershell
cd backend
npm run dev
```

El servidor escucha en `http://localhost:4000`. Para ejecutarlo sin modo desarrollo utiliza `npm start`.

Terminal 2:

```powershell
cd frontend
npm run dev
```

Abre la URL que muestra Vite, normalmente `http://localhost:5173`. Vite reenvía `/api` y `/socket.io` al backend; en producción, configura el proxy inverso para servir esas rutas bajo el mismo origen HTTPS del frontend. El cliente también dispone de `npm start` y puede compilarse con `npm run build`.

Después de cambiar a la cookie HttpOnly, reinicia ambos servidores y vuelve a iniciar sesión; las sesiones JWT antiguas guardadas en `localStorage` ya no se aceptan.

## Contratos de la API

Las rutas protegidas usan la cookie de sesión `chat_session`, `HttpOnly` y `SameSite=Lax`. En producción también lleva `Secure` y la aplicación debe servirse por HTTPS. El JWT no se devuelve en el JSON ni se guarda en `localStorage`; el navegador lo envía automáticamente. Las escrituras desde un origen no autorizado se rechazan.

La API incorpora cabeceras de seguridad HTTP y limita cada IP a 5 solicitudes por cada 15 minutos, por separado en las rutas de login y registro. Al superar el límite, responde con HTTP `429`.

Las contraseñas no se guardan en cookies: ya se almacenan en MongoDB como hashes bcrypt con salt. La cookie contiene únicamente la sesión firmada.

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| `POST` | `/api/auth/register` | Público | Registrar `{ name, email, password }`, crear la cookie de sesión y devolver `{ user }` |
| `POST` | `/api/auth/login` | Público | Iniciar sesión, crear la cookie de sesión y devolver `{ user }` |
| `POST` | `/api/auth/logout` | Público | Borrar la cookie de sesión |
| `GET` | `/api/auth/me` | Autenticado | Validar la sesión y devolver el usuario actual |
| `GET` | `/api/users` | Autenticado | Listar usuarios menos el usuario actual, sin contraseña |
| `GET` | `/api/messages/:userId` | Autenticado | Historial cronológico de conversación |
| `PATCH` | `/api/messages/read/:userId` | Autenticado | Marcar como leídos los mensajes recibidos de esa persona |
| `POST` | `/api/messages/:userId/image` | Autenticado | Enviar una imagen privada, opcionalmente con texto |
| `GET` | `/api/messages/:messageId/image` | Participante | Leer una imagen de la conversación |
| `GET` | `/api/messages/unread/count` | Autenticado | Conteo de no leídos agrupado por remitente |
| `GET` | `/api/admin/stats` | Admin | Totales de usuarios, mensajes y usuarios conectados |
| `GET` | `/api/admin/users` | Admin | Usuarios, rol, fechas y conteo de mensajes |
| `DELETE` | `/api/admin/users/:id` | Admin | Eliminar usuario y sus mensajes (no permite autoeliminación) |

Los errores usan códigos HTTP adecuados: 400 para datos inválidos, 401 para sesión no válida, 403 para permisos insuficientes, 404 para recursos inexistentes, 409 para email duplicado, 413 para imágenes demasiado grandes, 415 para formatos no admitidos y 500 para errores internos.

Las imágenes admitidas son PNG, JPEG, GIF y WebP, con un máximo de 5 MB. Se valida el tipo por la firma del archivo además del MIME declarado; los datos binarios quedan en MongoDB y solo los participantes de la conversación pueden descargarlos.

## Eventos Socket.IO

El handshake valida la cookie de sesión `HttpOnly` y cada usuario se une a la sala privada `user:<id>`. Las pestañas del mismo usuario entran en la misma sala.

| Evento | Dirección | Payload y comportamiento |
|---|---|---|
| `private_message` | Cliente → servidor | `{ receiverId, content }`; valida, persiste y responde con ACK `{ ok, message }` |
| `new_message` | Servidor → emisor y receptor | Documento guardado con `sender`, `receiver`, `content`, datos de imagen opcionales, `read`, `readAt`, `createdAt` |
| `online_users` | Servidor → todos | Array de IDs conectados; se actualiza al conectar/desconectar sockets |
| `typing` | Cliente → servidor → receptor | Cliente envía `{ toUserId }`; receptor recibe `{ fromUserId }` |
| `stop_typing` | Cliente → servidor → receptor | Mismo formato de `typing` |
| `messages_read` | Servidor → participantes de la conversación | `{ userId, messageIds, readAt }`; avisa al emisor y sincroniza pestañas del lector |
| `socket_error` | Servidor → cliente emisor | `{ message }` cuando no se pudo procesar un evento sin ACK |

## Guía de pruebas manuales

1. Arranca MongoDB, ejecuta `npm run seed` en `backend` e inicia backend y frontend.
2. Abre dos navegadores o perfiles aislados. Inicia sesión en uno como `ana@empresa.test` y en otro como `luis@empresa.test`.
3. Comprueba que cada uno aparece online en la lista del otro. Cierra uno de los navegadores y verifica que cambia a desconectado.
4. Selecciona la otra cuenta, envía mensajes en ambas direcciones y comprueba la recepción instantánea, la alineación de las burbujas y la hora.
5. Adjunta una imagen PNG, JPEG, GIF o WebP de hasta 5 MB; comprueba que aparece en ambos navegadores y tras recargar. Verifica que un archivo no-imagen y una imagen mayor de 5 MB se rechazan.
6. Escribe sin enviar y verifica que aparece «está escribiendo...» en el otro navegador.
7. Cambia a otra conversación o cierra la sesión del destinatario, envía un mensaje desde el otro usuario y comprueba el contador de no leídos. Abre la conversación: el contador debe quedar a cero y el emisor verá ✓✓.
8. Recarga ambas páginas. La sesión debe restaurarse con `/api/auth/me` y el historial de mensajes debe mantenerse.
9. Abre la misma cuenta en dos pestañas; verifica que ambas reciben mensajes y que la presencia permanece online hasta cerrar la última.
10. Inicia sesión como `admin@empresa.test`, entra en «Administración», verifica las tarjetas y métricas de usuarios. Elimina una cuenta de prueba y confirma que desaparecen también sus mensajes. Comprueba que la propia cuenta admin no ofrece eliminarse.
11. Cierra sesión y comprueba que vuelves a `/login`; intenta abrir `/` y `/admin` sin sesión para verificar la protección. Usa un usuario normal para comprobar que `/admin` no permite acceso.
12. Prueba credenciales incorrectas, email ya registrado, servidor detenido y socket desconectado: cada caso debe mostrar un error visible.

## Lista de comprobación final

- [x] Proyectos separados en `frontend/` y `backend/`, con scripts `dev` y `start`.
- [x] Registro e inicio de sesión; contraseña hasheada con bcrypt y JWT devuelto.
- [x] Sesión JWT en cookie HttpOnly; sin token legible por el cliente ni contraseña en cookies.
- [x] Rutas protegidas, redirecciones de login/registro y ruta 404.
- [x] Lista de usuarios, búsqueda y presencia online actualizada en tiempo real.
- [x] Conversaciones privadas por sala de usuario y mensajes dirigidos solo a emisor/receptor.
- [x] Historial cronológico persistente en MongoDB e indicador de múltiples pestañas.
- [x] Cierre de sesión que borra la cookie HttpOnly, desconecta Socket.IO y vuelve al login.
- [x] Contexto de autenticación, `useAuth`, hooks requeridos y reducer del chat con las acciones solicitadas.
- [x] Componentes Login, Register, Chat, MessageList, MessageInput, Users, ProtectedRoute, AdminRoute, AuthContext, Navbar y NotFound.
- [x] Modelos User y Message, índice por emisor/receptor/fecha, API, middleware JWT/admin y handshake autenticado.
- [x] Eventos documentados: `private_message`, `new_message`, `online_users`, `typing`, `stop_typing` y `messages_read`.
- [x] Validación de datos, errores centralizados y códigos HTTP; rechazo de mensajes vacíos o superiores a 2000 caracteres.
- [x] Seed con administrador y dos cuentas de prueba; `.env.example` y `.gitignore` para cada proyecto.
- [x] Lecturas en tiempo real, checks ✓/✓✓ y conteo de no leídos por usuario.
- [x] Dashboard admin con totales, usuarios, roles, actividad, fecha y eliminación confirmada.
- [x] Interfaz adaptable, estados de carga/error, separadores diarios y navegación móvil.
