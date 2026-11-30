# Golden-Oddjobs · frontend

SPA de **Golden-Oddjobs**, un marketplace donde un solicitante publica la app que necesita, un desarrollador la construye y el pago desbloquea la descarga. Hay un panel por rol: Solicitante, Desarrollador y Admin.

> Documentación del sistema completo (contexto, requerimientos, historias de usuario, flujos y C4 nivel 2) en [`ms-goldenoddjobs-bff/docs`](https://github.com/golden-oddjobs/ms-goldenoddjobs-bff/tree/main/docs).
>
> Proyecto del ramo **Desarrollo Cloud Native I (DSY1107)**, Duoc UC.

**Stack:** React 18, Vite 5, Tailwind 3, React Router 6, Axios, `react-oidc-context` / `oidc-client-ts` (login) y `amazon-cognito-identity-js` (registro) · **Corre en:** Vercel.

## Qué puede hacer cada rol

| Panel | Funciones |
|---|---|
| `/solicitante` | Publicar solicitudes y ver su estado. **Pagar y desbloquear** las entregadas, **descargar** las pagadas y ver **Mis compras** |
| `/desarrollador` | Ver solicitudes disponibles, **aceptar** encargos y marcarlos como **entregados** |
| `/admin` | Ver todas las solicitudes, **generar informes** por correo y revisar la **Auditoría** (filtros por día, usuario y tipo, con "Cargar más") |

## C3: componentes

```mermaid
flowchart TB
    U["👤 Usuario"] --> APP

    subgraph SPA["frontend-golden-oddjobs · React 18 + Vite"]
        APP["App.jsx<br/><i>[Router]</i><br/>rutas por rol"]
        subgraph AUTH["src/auth"]
            OIDC["oidcConfig.js<br/><i>Hosted UI + PKCE</i>"]
            PR["ProtectedRoute.jsx<br/><i>exige grupo → /no-autorizado</i>"]
            RO["roles.js · cognitoPool.js · cognitoLogout.js"]
        end
        subgraph PAGES["src/pages"]
            LG["Login · Register · ConfirmRegistration · Callback · Unauthorized"]
            DR["DashboardRequester<br/><i>crear, pagar, descargar, mis compras</i>"]
            DD["DashboardDeveloper<br/><i>disponibles, aceptar, entregar</i>"]
            DA["DashboardAdmin<br/><i>todas, informes, auditoría</i>"]
        end
        subgraph COMP["src/components"]
            PD["PaymentDialog<br/><i>POST /api/pagos</i>"]
            AP["AuditPanel<br/><i>GET /api/audit</i>"]
            RP["ReportsPanel<br/><i>/api/informes</i>"]
            SB["StatusBadge · DashboardLayout"]
        end
        HK["hooks/useFollowUps<br/><i>refrescos a 3, 8 y 15 s</i>"]
        LIB["lib/requests.js<br/><i>mapeo API → UI, estados, formato CLP</i>"]
        API["api/apiClient.js<br/><i>Axios + Bearer desde sessionStorage</i>"]
    end

    APP --> PR --> PAGES
    APP --> LG
    LG --> OIDC
    LG --> RO
    DR --> PD
    DA --> AP
    DA --> RP
    PAGES --> SB
    PAGES --> HK
    PAGES --> LIB
    PD & AP & RP & PAGES --> API
    OIDC --> COG["Amazon Cognito"]
    RO --> COG
    API --> GW["API Gateway<br/>(único backend)"]
```

## Decisiones

- **Solo API Gateway.** `apiClient` apunta a `VITE_API_BASE_URL`. El front no conoce IPs de EC2 ni nombres de Lambdas.
- **Token por petición.** El interceptor lee el access token desde `sessionStorage` en cada request. Así se evitan los `401` que aparecían al recargar, cuando los componentes pedían datos antes de que la sesión se adjuntara.
- **Sin polling constante.** Después de crear, aceptar, entregar, pagar o pedir un informe, `useFollowUps` refresca a los 3, 8 y 15 s. Además hay un botón "Actualizar".
- **El backend manda.** Ocultar un botón es solo una comodidad: cada endpoint vuelve a validar el rol y el estado.
- **Un solo mapeo de nombres.** La API usa campos en español (`titulo`, `estado`) y `lib/requests.js` los traduce una única vez.

## Variables de entorno

Copia `.env.example` a `.env`:

| Variable | Ejemplo |
|---|---|
| `VITE_API_BASE_URL` | `https://<api-id>.execute-api.us-east-1.amazonaws.com` |
| `VITE_COGNITO_AUTHORITY` | `https://cognito-idp.us-east-1.amazonaws.com/<user-pool-id>` |
| `VITE_COGNITO_CLIENT_ID` | ID del app client (SPA, sin secreto) |
| `VITE_COGNITO_DOMAIN`, `VITE_COGNITO_REDIRECT_URI`, `VITE_COGNITO_USER_POOL_ID` | Según `.env.example` |
| `VITE_USUARIOS_SERVICE_URL` | La **misma URL del API Gateway**. La usa el registro para `POST /api/auth/asignar-grupo` |

En Vercel se configuran las mismas variables en **Settings → Environment Variables**. Ninguna es secreta: el app client de Cognito es público y usa PKCE.

## Correr y desplegar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
```

- Vercel despliega cada push a `main`. `vercel.json` reescribe todas las rutas a `index.html` para que funcionen las rutas del SPA.
- `.github/workflows/ci.yml` verifica que el build compile.

## Tarjetas de prueba

| Tarjeta | Resultado |
|---|---|
| `4242 4242 4242 4242` | Aprobada |
| `4000 0000 0000 0002` | Rechazada |
