# DARKNESS LIVE — Plataforma Profissional de Streaming

Plataforma completa para gerenciamento de transmissões ao vivo com painel desktop, controle remoto mobile, overlays transparentes para OBS Studio, receptor de webhooks LivePix.gg, moderação de chat, leitura por voz (TTS), fila musical e suporte a compilação nativa para Android (Capacitor) e Windows (Electron).

## Estrutura Principal

- `server.ts` — Servidor HTTP Express + WebSocket (`/ws`), APIs de sessão, pareamento mobile, fila pública e receptor oficial de webhooks LivePix.gg (`/api/webhooks/livepix/:channelId`).
- `src/context/StudioContext.tsx` — Sincronização em tempo real entre Firebase Auth/Firestore e WebSocket.
- `src/pages/LandingPage.tsx` — Site oficial da plataforma (`/`).
- `src/pages/DashboardPage.tsx` — Painel completo de transmissão (`/dashboard`).
- `src/pages/MobileRemotePage.tsx` — Interface mobile de controle remoto (`/mobile`).
- `src/pages/OverlayPage.tsx` — Fontes de navegador para OBS (`/overlay/alerts`, `/overlay/chat`, `/overlay/donations`, `/overlay/music`, `/overlay/goal`, `/overlay/events`).
- `src/pages/DownloadsPage.tsx` — Página oficial de downloads (`/downloads`).
- `desktop/` — Projeto Electron para gerar o instalador Windows (`.exe`).
- `capacitor.config.ts` & `scripts/build-android.sh` — Configuração Capacitor para gerar o APK Android.

## Como Executar Localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Inicie o servidor completo (Frontend + Backend + WebSocket na porta 3000):
   ```bash
   npm run dev
   ```

## Integrações Externas (Configuração no `.env`)

- **LivePix.gg**: Copie a URL de webhook exibida na aba **Alertas & LivePix** do painel e configure `LIVEPIX_WEBHOOK_SECRET` (ou utilize a chave gerada para o canal) no header `X-LivePix-Secret`. Opcionalmente defina `LIVEPIX_CLIENT_ID` e `LIVEPIX_CLIENT_SECRET`.
- **Spotify (DARKNESS MUSIC)**: Defina `SPOTIFY_CLIENT_ID` e `SPOTIFY_CLIENT_SECRET` no `.env` para autorização OAuth oficial.
- **Twitch / YouTube Chat**: Defina `TWITCH_CLIENT_ID` e `YOUTUBE_API_KEY` no `.env`.
- **Firebase Auth (E-mail/Senha)**: O login com Google funciona imediatamente. Para habilitar cadastro e recuperação de senha por e-mail/senha, ative o provedor **Email/Password** em *Firebase Console -> Authentication -> Sign-in method*.

## Compilação dos Aplicativos Nativos

- **Windows (.exe)**: Execute `powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1` em um computador Windows.
- **Android (.apk)**: Execute `bash scripts/build-android.sh` em um ambiente com Android SDK instalado.
- Após a compilação, os arquivos em `public/releases/` ficam automaticamente disponíveis na página `/downloads`.
