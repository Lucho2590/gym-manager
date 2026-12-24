# gym-manager

App web de gestión para gimnasios: clientes, planes, pagos, vencimientos y control de acceso por molino con DNI.

**Stack:** React + Vite + TypeScript, Tailwind, Firebase (Auth con Google + Firestore + Hosting + Functions).

## Qué hace

- **Clientes**: nombre y apellido, DNI (único), teléfono, email, plan y notas. Baja lógica (no se pierde el historial).
- **Planes**: pase libre, X veces por semana, familiar (paga el titular, vence todo el grupo) y convenio con empresa. Cada plan define su precio y cómo vence la cuota.
- **Pagos**: fecha, monto, medio de pago y nota. Al registrar un pago se calcula el monto sugerido y el nuevo vencimiento (los dos se pueden editar). Totales por medio de pago y exportación a CSV.
- **Vencimientos y avisos**: el inicio muestra las cuotas vencidas y las que vencen pronto, con un botón para mandar un recordatorio por WhatsApp. El menú muestra cuántas cuotas hay vencidas.
- **Multisucursal**: cada cliente está habilitado en una o varias sucursales. Desde **Sucursales y molinos** se abre el kiosco de cada una (`/acceso/<id-de-sucursal>`).
- **Staff**: el equipo entra con su cuenta de Google. Se suma por invitación (ver abajo). Roles predefinidos **Dueño**, **Profe** y **Recepción**, y se pueden crear roles personalizados. Por ahora todos los roles ven y usan toda la app.
- **Molino (kiosco)**: el cliente tipea su DNI (teclado numérico USB o en pantalla) y se le muestra si puede pasar en *esa* sucursal. Cada intento de un cliente queda registrado en **Accesos** con su sucursal. Los DNI que no son de ningún cliente no se guardan. `/acceso` sin sucursal muestra un selector.

### Reglas de vencimiento (por plan)

| Regla | Cómo funciona |
|---|---|
| **Mismo día del mes siguiente** | Vence el mismo día del mes que viene. Si renueva a tiempo, se suma un mes al vencimiento actual; si paga tarde, se cuenta un mes desde la fecha de pago. |
| **Mes calendario** | Cada cuota cubre un mes y se paga del 1 al día límite (por defecto el 10). Si se da de alta a mitad de mes: *sin prorrateo*, *mitad si empieza después del 15* o *proporcional a los días*. |

Ejemplo de mes calendario con "mitad": alta el 18/12 → paga 50% y vence el 10/01. Paga enero el 05/01 → vence el 10/02.

En **Configuración** se definen los días de aviso ("por vencer"), los días de gracia (el molino deja pasar aunque la cuota haya vencido) y los medios de pago.

La lógica está en `src/lib/vencimientos.ts` y `src/lib/acceso.ts`, con tests.

## Puesta en marcha

```bash
pnpm install
cp .env.example .env.local   # completar con la config web de Firebase
pnpm dev
```

### Firebase (una sola vez)

1. **Firestore**: crear la base (modo producción).
2. **Authentication → Sign-in method**: habilitar **Google** (y opcionalmente Email/Password). En **Settings → User actions** dejar habilitado *Enable create (sign-up)*: cualquiera puede crear una cuenta, pero sin invitación no ve nada.
3. **Authentication → Settings → Authorized domains**: agregar el dominio donde se publica la app.
4. Deploy de reglas e índices:
   ```bash
   pnpm deploy:rules
   ```
5. Dar acceso al primer dueño (después invita al resto desde la app). Tiene que haber entrado una vez con Google, o estar creado en Authentication. Con la clave de servicio en `secrets/fitnessmdp-firebase-adminsdk.json` (Consola → Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada; **nunca se commitea**):
   ```bash
   pnpm admin:add dueno@gmail.com            # rol Dueño por defecto; también: profe, recepcion
   pnpm admin:list
   pnpm admin:remove alguien@gmail.com       # desactiva el acceso
   ```
   El script también crea los roles predefinidos si faltan. La primera vez que entra, la app le pide DNI, teléfono y fecha de nacimiento.

Solo el staff activo (`staff/{uid}` con `activo: true`) puede leer o escribir datos. Lo exigen las reglas de Firestore, no solo la interfaz.

### Invitaciones al equipo

En **Staff → Invitar** se carga el email de Google de la persona y su rol. La app genera un link único (vence en 7 días):

1. La persona abre el link y entra con Google, con **esa** cuenta (si entra con otra, la app le avisa).
2. Completa lo que Google no trae: DNI, teléfono y fecha de nacimiento.
3. Queda dentro del equipo con el rol asignado.

Desde Staff se puede cambiar el rol de cada persona, desactivarla, y reenviar, copiar o cancelar invitaciones pendientes. Al último Dueño activo no se lo puede desactivar ni cambiar de rol.

Para que el link apunte a la URL pública, definí `VITE_APP_URL` en `.env.local` (si no, usa la URL donde está abierta la app).

#### Envío automático del mail

La Cloud Function `enviarInvitacion` (`functions/`) manda el mail cuando se crea o se reenvía una invitación, y en la lista se ve si salió. Necesita el plan **Blaze** y una cuenta SMTP (con Gmail, una [contraseña de aplicación](https://myaccount.google.com/apppasswords)):

```bash
firebase functions:secrets:set SMTP_USER   # ej. tucuenta@gmail.com
firebase functions:secrets:set SMTP_PASS
firebase deploy --only functions
```

Para otro proveedor, definí `SMTP_HOST` y `SMTP_PORT` al hacer el deploy. Mientras el envío no esté activo, la invitación queda como "Envío pendiente" y el link se puede copiar o abrir en tu mail.

### Deploy

```bash
pnpm deploy   # build + Firebase Hosting
```

## El molino

Por ahora el molino es **simulado** (`src/lib/molino.ts`): emite un pitido al permitir o rechazar. Para conectar el hardware hay que implementar la interfaz `Molino` y devolverla en `crearMolino()`. Hay dos caminos:

- **Relé USB / Arduino**: con Web Serial (Chrome), mandando un pulso al relé que libera el molino.
- **Controladora con red** (por ejemplo ZKTeco) o un **bridge local**: con `fetch` a la IP de la controladora.

El kiosco no cambia. Solo llama a `molino.abrir()` cuando el acceso está permitido.

**Uso recomendado:** una PC o mini-PC al lado del molino con Chrome en modo kiosco (`chrome --kiosk https://<tu-dominio>/acceso/<id-de-sucursal>`), con la sesión de recepción iniciada y un teclado numérico USB. El teclado funciona como un teclado común: dígitos, Enter para confirmar, Backspace para borrar y Esc para limpiar.

## Scripts

| Comando | |
|---|---|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm test` | Tests de reglas de negocio (Vitest) |
| `pnpm build` | Build de producción |
| `pnpm lint` | oxlint |
| `pnpm deploy:rules` | Deploy de reglas e índices de Firestore |
| `pnpm deploy` | Build + deploy a Firebase Hosting |
| `pnpm admin:add/remove/list` | Gestión del staff desde la terminal (con la clave de servicio) |

## Modelo de datos (Firestore)

| Colección | Contenido |
|---|---|
| `staff/{uid}` | Equipo: datos personales, `rolId`, `activo`, `perfilCompleto` |
| `roles` | Roles (los predefinidos tienen `sistema: true` y no se borran) |
| `invitaciones/{token}` | Invitaciones al equipo. El ID es el secreto del link |
| `config/general` | Nombre del gimnasio, días de aviso y de gracia, medios de pago |
| `sucursales` | Sucursales (cada una con su molino) |
| `planes` | Planes y su regla de vencimiento |
| `clientes` | Datos del cliente, plan, `sucursalIds`, `titularId` (grupo familiar), `fechaVencimiento` |
| `dnis/{dni}` | Índice DNI → cliente (DNI único y búsqueda rápida en el molino) |
| `pagos` | Pagos (no se editan ni borran) |
| `accesos` | Intentos de ingreso por el molino (no se editan ni borran) |
